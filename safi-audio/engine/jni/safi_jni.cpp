// JNI bridge. Handles are opaque pointers owned by the Kotlin wrappers in com.safi.audio.engine.
#include <jni.h>
#include <mutex>
#include <unordered_map>
#include "timeline.h"

using namespace safi;

namespace {
std::mutex gModelLock;
std::shared_ptr<DfnModel> gModel;

std::mutex gFilesLock;
std::unordered_map<std::string, std::weak_ptr<PcmFile>> gFiles;

/** Recordings are immutable, so every timeline shares one open file (and its peak pyramid). */
std::shared_ptr<PcmFile> openShared(const std::string& path) {
    std::lock_guard<std::mutex> g(gFilesLock);
    if (auto f = gFiles[path].lock()) return f;
    auto f = std::make_shared<PcmFile>(path);
    gFiles[path] = f;
    return f;
}

std::string str(JNIEnv* e, jstring s) {
    if (!s) return {};
    const char* c = e->GetStringUTFChars(s, nullptr);
    std::string r(c ? c : "");
    if (c) e->ReleaseStringUTFChars(s, c);
    return r;
}

/** Forwards progress to Kotlin on the calling thread; a false return (or a pending exception) cancels the job. */
Progress progress(JNIEnv* e, jobject listener) {
    if (!listener) return {};
    jmethodID m = e->GetMethodID(e->GetObjectClass(listener), "onProgress", "(F)Z");
    return [=](float p) {
        bool go = e->CallBooleanMethod(listener, m, p);
        return go && !e->ExceptionCheck();
    };
}

template <class R, class F>
R guard(JNIEnv* e, R fallback, F&& f) {
    try {
        return f();
    } catch (Cancelled&) {
        if (!e->ExceptionCheck())
            e->ThrowNew(e->FindClass("java/util/concurrent/CancellationException"), "cancelled");
    } catch (std::bad_alloc&) {
        if (!e->ExceptionCheck()) e->ThrowNew(e->FindClass("java/io/IOException"), "out of memory");
    } catch (std::exception& x) {
        if (!e->ExceptionCheck()) e->ThrowNew(e->FindClass("java/io/IOException"), x.what());
    }
    return fallback;
}

struct Writer {
    std::unique_ptr<PcmWriter> w;
    int ch;
};
struct Export {
    std::unique_ptr<ExportSource> src;
    ExportOptions opt;
    Buf pending;
    size_t pos = 0;
    bool more = true;
    Dither dither;
};
using TimelineRef = std::shared_ptr<Timeline>;

struct Context {
    Analysis analysis;
    Vec profile;
    ChainContext cx;
    Context(const std::string& an, const std::string& prof, const Params& p) {
        if (!an.empty()) {
            analysis = Analysis::load(an);
            cx.analysis = &analysis;
        }
        if (!prof.empty()) {
            profile = Analysis::load(prof).noisePsd;
            cx.profile = &profile;
        }
        std::lock_guard<std::mutex> g(gModelLock);
        if (p.on("ai.on")) {
            if (!gModel) throw std::runtime_error("ai model not loaded");
            cx.dfn = gModel;
        }
    }
};
}  // namespace

#define FN(ret, name) extern "C" JNIEXPORT ret JNICALL Java_com_safi_audio_engine_Native_##name

FN(jstring, runtimeVersion)(JNIEnv* e, jobject) { return e->NewStringUTF(DfnModel::runtimeVersion().c_str()); }

FN(void, loadModel)(JNIEnv* e, jobject, jbyteArray a, jbyteArray b, jbyteArray c, jint threads) {
    guard(e, 0, [&] {
        std::vector<char> d[3];
        jbyteArray src[3] = {a, b, c};
        for (int i = 0; i < 3; i++) {
            d[i].resize((size_t)e->GetArrayLength(src[i]));
            e->GetByteArrayRegion(src[i], 0, (jsize)d[i].size(), (jbyte*)d[i].data());
        }
        auto m = std::make_shared<DfnModel>(d[0].data(), d[0].size(), d[1].data(), d[1].size(), d[2].data(),
                                            d[2].size(), threads);
        std::lock_guard<std::mutex> g(gModelLock);
        gModel = std::move(m);
        return 0;
    });
}
FN(void, unloadModel)(JNIEnv*, jobject) {
    std::lock_guard<std::mutex> g(gModelLock);
    gModel.reset();
}

FN(jstring, decodeFd)(JNIEnv* e, jobject, jint fd, jstring out, jint rate, jint ch, jobject l) {
    return guard(e, (jstring) nullptr, [&]() -> jstring {
        std::string format, info;
        if (!decodeNative(fd, str(e, out), rate, ch, progress(e, l), format, info)) return nullptr;
        return e->NewStringUTF((format + ";" + info).c_str());
    });
}

FN(jlong, writerOpen)
(JNIEnv* e, jobject, jstring path, jint srcRate, jint srcCh, jint bits, jint sourceBits, jint rate, jint ch) {
    return guard(e, (jlong)0, [&] {
        auto w = std::make_unique<Writer>();
        w->w = std::make_unique<PcmWriter>(str(e, path), srcRate, srcCh, bits, sourceBits, rate, ch);
        w->ch = srcCh;
        return (jlong)w.release();
    });
}
template <class Arr, class T, class G>
static void writeInterleaved(JNIEnv* e, jlong h, Arr a, jint frames, float scale, G get) {
    guard(e, 0, [&] {
        auto* w = (Writer*)h;
        std::vector<T> raw((size_t)frames * w->ch);
        get(raw);
        Buf b(w->ch, (size_t)frames);
        for (int c = 0; c < w->ch; c++)
            for (int i = 0; i < frames; i++) b.ch[c][i] = raw[(size_t)i * w->ch + c] * scale;
        w->w->write(b);
        return 0;
    });
    (void)a;
}
FN(void, writerShorts)(JNIEnv* e, jobject, jlong h, jshortArray a, jint frames) {
    writeInterleaved<jshortArray, int16_t>(e, h, a, frames, 1 / 32768.f, [&](std::vector<int16_t>& r) {
        e->GetShortArrayRegion(a, 0, (jsize)r.size(), r.data());
    });
}
FN(void, writerFloats)(JNIEnv* e, jobject, jlong h, jfloatArray a, jint frames) {
    writeInterleaved<jfloatArray, float>(
        e, h, a, frames, 1.f, [&](std::vector<float>& r) { e->GetFloatArrayRegion(a, 0, (jsize)r.size(), r.data()); });
}
FN(jlong, writerFinish)(JNIEnv* e, jobject, jlong h) {
    std::unique_ptr<Writer> w((Writer*)h);
    return guard(e, (jlong)0, [&] { return (jlong)w->w->finish(); });
}
FN(void, writerAbort)(JNIEnv*, jobject, jlong h) { delete (Writer*)h; }

FN(jlong, recoverStore)(JNIEnv* e, jobject, jstring in, jstring out) {
    return guard(e, (jlong)0, [&] { return (jlong)recoverStore(str(e, in), str(e, out)); });
}

FN(jlongArray, pcmInfo)(JNIEnv* e, jobject, jstring path) {
    return guard(e, (jlongArray) nullptr, [&] {
        auto f = openShared(str(e, path));
        jlong v[5] = {f->sr(), f->channels(), f->bits(), f->sourceBits(), f->frames()};
        jlongArray r = e->NewLongArray(5);
        e->SetLongArrayRegion(r, 0, 5, v);
        return r;
    });
}

FN(jstring, analyse)(JNIEnv* e, jobject, jstring pcm, jstring out, jobject l) {
    return guard(e, (jstring) nullptr, [&] {
        Analysis a = analyse(*openShared(str(e, pcm)), progress(e, l));
        a.save(str(e, out));
        return e->NewStringUTF(a.s.str().c_str());
    });
}
FN(void, captureProfile)(JNIEnv* e, jobject, jstring pcm, jlong from, jlong to, jstring out) {
    guard(e, 0, [&] {
        Analysis a;
        a.noisePsd = captureProfile(*openShared(str(e, pcm)), from, to);
        a.save(str(e, out));
        return 0;
    });
}
FN(jstring, autoSettings)(JNIEnv* e, jobject, jstring an, jboolean ai) {
    return guard(e, (jstring) nullptr,
                 [&] { return e->NewStringUTF(autoSettings(Analysis::load(str(e, an)), ai).str().c_str()); });
}
FN(jstring, render)
(JNIEnv* e, jobject, jstring in, jstring out, jstring tmp, jstring params, jstring an, jstring prof, jboolean guarded,
 jobject l) {
    return guard(e, (jstring) nullptr, [&] {
        Params p = Params::parse(str(e, params));
        Context c(str(e, an), str(e, prof), p);
        auto r = renderFile(*openShared(str(e, in)), str(e, out), str(e, tmp), p, c.cx, guarded, progress(e, l));
        return e->NewStringUTF(r.str().c_str());
    });
}
FN(jstring, preview)
(JNIEnv* e, jobject, jstring in, jlong from, jlong len, jstring out, jstring params, jstring an, jstring prof,
 jobject l) {
    return guard(e, (jstring) nullptr, [&] {
        Params p = Params::parse(str(e, params));
        Context c(str(e, an), str(e, prof), p);
        auto r = renderPreview(*openShared(str(e, in)), from, len, str(e, out), p, c.cx, progress(e, l));
        return e->NewStringUTF(r.str().c_str());
    });
}
FN(void, eqCurve)(JNIEnv* e, jobject, jstring params, jint sr, jfloatArray hz, jfloatArray db) {
    jsize n = e->GetArrayLength(hz);
    std::vector<float> f((size_t)n), d((size_t)n, 0.f);
    e->GetFloatArrayRegion(hz, 0, n, f.data());
    auto bank = eqFilters(Params::parse(str(e, params)), sr);
    for (jsize i = 0; i < n; i++)
        for (auto& b : bank) d[i] += (float)b.magDb(sr, f[i]);
    e->SetFloatArrayRegion(db, 0, n, d.data());
}

// Timelines are immutable once built: every edit creates a new one, so playback never sees a half-applied edit.
FN(jlong, timelineCreate)
(JNIEnv* e, jobject, jint sr, jint ch, jintArray ids, jobjectArray originals, jobjectArray processed, jlongArray clips,
 jfloatArray gains) {
    return guard(e, (jlong)0, [&] {
        auto t = std::make_shared<Timeline>(sr, ch);
        jsize n = e->GetArrayLength(ids);
        std::vector<jint> id((size_t)n);
        e->GetIntArrayRegion(ids, 0, n, id.data());
        for (jsize i = 0; i < n; i++) {
            auto o = (jstring)e->GetObjectArrayElement(originals, i);
            auto p = (jstring)e->GetObjectArrayElement(processed, i);
            t->setAsset(id[i], openShared(str(e, o)), p ? openShared(str(e, p)) : nullptr);
            e->DeleteLocalRef(o);
            if (p) e->DeleteLocalRef(p);
        }
        jsize m = e->GetArrayLength(gains);
        std::vector<jlong> c((size_t)m * 5);
        std::vector<jfloat> g((size_t)m);
        e->GetLongArrayRegion(clips, 0, m * 5, c.data());
        e->GetFloatArrayRegion(gains, 0, m, g.data());
        std::vector<Clip> v;
        for (jsize i = 0; i < m; i++)
            v.push_back({(int)c[i * 5], c[i * 5 + 1], c[i * 5 + 2], g[i], c[i * 5 + 3], c[i * 5 + 4]});
        t->setClips(v);
        return (jlong) new TimelineRef(std::move(t));
    });
}
FN(void, timelineFree)(JNIEnv*, jobject, jlong h) { delete (TimelineRef*)h; }
FN(jlong, timelineFrames)(JNIEnv*, jobject, jlong h) { return (*(TimelineRef*)h)->frames(); }
FN(void, timelineRead)(JNIEnv* e, jobject, jlong h, jlong pos, jfloatArray out, jint frames, jint variant) {
    auto& t = **(TimelineRef*)h;
    Buf b;
    t.read(pos, (size_t)frames, variant, b);
    const int ch = t.channels();
    std::vector<float> x((size_t)frames * ch);
    for (int c = 0; c < ch; c++)
        for (int i = 0; i < frames; i++) x[(size_t)i * ch + c] = b.ch[c][i];
    e->SetFloatArrayRegion(out, 0, (jsize)x.size(), x.data());
}
FN(void, timelinePeaks)
(JNIEnv* e, jobject, jlong h, jdouble start, jdouble perCol, jint cols, jint variant, jshortArray out) {
    std::vector<int16_t> v((size_t)cols * 2);
    (*(TimelineRef*)h)->peaks(start, perCol, cols, variant, v.data());
    e->SetShortArrayRegion(out, 0, cols * 2, v.data());
}
FN(jlongArray, timelineSilences)
(JNIEnv* e, jobject, jlong h, jlong from, jlong to, jfloat thr, jint minMs, jint keepMs, jint variant, jobject l) {
    return guard(e, (jlongArray) nullptr, [&] {
        auto v = (*(TimelineRef*)h)->silences(from, to, thr, minMs, keepMs, variant, progress(e, l));
        jlongArray r = e->NewLongArray((jsize)v.size());
        e->SetLongArrayRegion(r, 0, (jsize)v.size(), (const jlong*)v.data());
        return r;
    });
}

FN(jlong, exportOpen)
(JNIEnv* e, jobject, jlong tl, jstring fmt, jint sr, jint bits, jint kbps, jint ch, jboolean normalise, jfloat lufs,
 jfloat ceiling, jint variant, jlong from, jlong to, jobject l) {
    return guard(e, (jlong)0, [&] {
        auto x = std::make_unique<Export>();
        auto& o = x->opt;
        o.format = str(e, fmt);
        o.sr = sr;
        o.bits = bits;
        o.kbps = kbps;
        o.ch = ch;
        o.normalise = normalise;
        o.targetLufs = lufs;
        o.ceilingDb = ceiling;
        o.variant = variant;
        o.from = from;
        o.to = to;
        x->src = std::make_unique<ExportSource>(*(TimelineRef*)tl, o, progress(e, l));
        x->pending = Buf(x->src->channels());
        return (jlong)x.release();
    });
}
FN(void, exportEncode)(JNIEnv* e, jobject, jlong h, jstring path, jobject l) {
    guard(e, 0, [&] {
        auto* x = (Export*)h;
        encodeFile(*x->src, x->opt, str(e, path), progress(e, l));
        return 0;
    });
}
/** Interleaved 16-bit pull interface for platform encoders. Returns frames, or -1 at the end. */
FN(jint, exportRead)(JNIEnv* e, jobject, jlong h, jshortArray out, jint frames) {
    return guard(e, (jint)-1, [&]() -> jint {
        auto* x = (Export*)h;
        const int ch = x->src->channels();
        while (x->pending.size() - x->pos < (size_t)frames && x->more) {
            x->pending.dropFront(x->pos);
            x->pos = 0;
            x->more = x->src->next(x->pending);
        }
        size_t n = std::min<size_t>((size_t)frames, x->pending.size() - x->pos);
        if (!n) return -1;
        std::vector<int16_t> v(n * ch);
        for (size_t i = 0; i < n; i++)
            for (int c = 0; c < ch; c++) {
                float s = x->pending.ch[c][x->pos + i];
                v[i * ch + c] =
                    (int16_t)clampv<long>(std::lround(s * 32767.f + (s != 0 ? x->dither.next() : 0)), -32768, 32767);
            }
        x->pos += n;
        e->SetShortArrayRegion(out, 0, (jsize)v.size(), v.data());
        return (jint)n;
    });
}
FN(jfloat, exportProgress)(JNIEnv*, jobject, jlong h) { return ((Export*)h)->src->progress(); }
FN(void, exportFree)(JNIEnv*, jobject, jlong h) { delete (Export*)h; }
