#include "timeline.h"
#include <fcntl.h>
#include <sys/stat.h>
#include <unistd.h>
#include "FLAC/stream_decoder.h"
#include "FLAC/stream_encoder.h"
#include "lame.h"
#include "vorbis/vorbisenc.h"
#include "vorbis/vorbisfile.h"
namespace safi {
namespace {
struct File {
    FILE* f;
    explicit File(FILE* x) : f(x) {
        if (!f) throw std::runtime_error("cannot open file");
    }
    ~File() {
        if (f) fclose(f);
    }
    void put(const void* p, size_t n) {
        if (n && fwrite(p, 1, n, f) != n) throw std::runtime_error("no space left on device");
    }
    void close() {
        int r = fclose(f);
        f = nullptr;
        if (r) throw std::runtime_error("no space left on device");
    }
};
template <class T>
T rd(const uint8_t* p) {
    T v;
    std::memcpy(&v, p, sizeof v);
    return v;
}

// ------------------------------------------------------------------ WAV
bool decodeWav(int fd, const std::string& out, int rate, int ch, const Progress& pr, std::string& info) {
    uint8_t h[40];
    if (pread64(fd, h, 12, 0) != 12) return false;
    bool rf = !std::memcmp(h, "RF64", 4);
    if ((!rf && std::memcmp(h, "RIFF", 4)) || std::memcmp(h + 8, "WAVE", 4)) return false;
    struct stat st{};
    fstat(fd, &st);
    int64_t p = 12, data = -1, size = 0, big = 0;
    int fmt = 0, c = 0, sr = 0, bits = 0, align = 0;
    while (p + 8 <= st.st_size && pread64(fd, h, 8, p) == 8) {
        uint32_t n = rd<uint32_t>(h + 4);
        char id[5] = {(char)h[0], (char)h[1], (char)h[2], (char)h[3], 0};
        if (!std::strcmp(id, "ds64")) {
            if (pread64(fd, h, 16, p + 8) == 16) big = rd<int64_t>(h + 8);
        } else if (!std::strcmp(id, "fmt ")) {
            std::memset(h, 0, sizeof h);
            if (pread64(fd, h, std::min<uint32_t>(n, 40), p + 8) < 16) return false;
            fmt = rd<uint16_t>(h);
            c = rd<uint16_t>(h + 2);
            sr = rd<int32_t>(h + 4);
            align = rd<uint16_t>(h + 12);
            bits = rd<uint16_t>(h + 14);
            if (fmt == 0xFFFE) fmt = rd<uint16_t>(h + 24);
        } else if (!std::strcmp(id, "data")) {
            data = p + 8;
            size = rf && n == 0xFFFFFFFFu ? big : n;
            if (size <= 0 || data + size > st.st_size) size = st.st_size - data;
            break;
        }
        p += 8 + (int64_t)n + (n & 1);
    }
    if (data < 0 || (fmt != 1 && fmt != 3) || c < 1 || c > 8 || sr < 1000 || sr > 384000 ||
        (bits != 8 && bits != 16 && bits != 24 && bits != 32 && bits != 64) || align != c * bits / 8 ||
        (fmt == 3 && bits < 32))
        return false;
    info = std::to_string(sr) + ";" + std::to_string(c) + ";" + std::to_string(bits);
    PcmWriter w(out, sr, c, bits <= 16 ? 16 : (fmt == 3 || bits == 32) ? 32 : 24, bits, rate, ch);
    const int64_t N = size / align;
    std::vector<uint8_t> raw(16384 * (size_t)align);
    Buf b(c);
    for (int64_t i = 0; i < N;) {
        size_t m = (size_t)std::min<int64_t>(16384, N - i);
        ssize_t g = pread64(fd, raw.data(), m * align, data + i * align);
        if (g <= 0) break;
        m = (size_t)g / align;
        if (!m) break;
        b.clear();
        b.resize(m);
        const int bp = bits / 8;
        for (int q = 0; q < c; q++)
            for (size_t k = 0; k < m; k++) {
                const uint8_t* s = raw.data() + k * align + q * bp;
                float v;
                if (fmt == 3)
                    v = bits == 32 ? rd<float>(s) : (float)rd<double>(s);
                else if (bp == 1)
                    v = (s[0] - 128) / 128.f;
                else if (bp == 2)
                    v = rd<int16_t>(s) / 32768.f;
                else if (bp == 3)
                    v = ((int32_t)((uint32_t)s[0] << 8 | (uint32_t)s[1] << 16 | (uint32_t)s[2] << 24) >> 8) / 8388608.f;
                else
                    v = (float)(rd<int32_t>(s) / 2147483648.0);
                b.ch[q][k] = std::isfinite(v) ? v : 0;
            }
        w.write(b);
        i += (int64_t)m;
        if (pr && !pr((float)i / N)) throw Cancelled();
    }
    if (w.finish() == 0) throw std::runtime_error("the file contains no audio");
    return true;
}

// ------------------------------------------------------------------ FLAC
struct FlacIn {
    int fd;
    int64_t pos = 0, size = 0;
    std::unique_ptr<PcmWriter> w;
    std::string out;
    int rate, ch;
    int64_t total = 0, done = 0;
    const Progress* pr;
    bool cancel = false;
    std::string err, info;
};
bool decodeFlac(int fd, const std::string& out, int rate, int ch, const Progress& pr, std::string& info) {
    char m[4];
    if (pread64(fd, m, 4, 0) != 4 || std::memcmp(m, "fLaC", 4)) return false;
    struct stat st{};
    fstat(fd, &st);
    FlacIn u;
    u.fd = fd;
    u.size = st.st_size;
    u.out = out;
    u.rate = rate;
    u.ch = ch;
    u.pr = &pr;
    FLAC__StreamDecoder* d = FLAC__stream_decoder_new();
    auto rdcb = [](const FLAC__StreamDecoder*, FLAC__byte b[], size_t* n, void* c) {
        auto& u = *(FlacIn*)c;
        ssize_t g = pread64(u.fd, b, *n, u.pos);
        if (g < 0) return FLAC__STREAM_DECODER_READ_STATUS_ABORT;
        *n = (size_t)g;
        u.pos += g;
        return g ? FLAC__STREAM_DECODER_READ_STATUS_CONTINUE : FLAC__STREAM_DECODER_READ_STATUS_END_OF_STREAM;
    };
    auto wrcb = [](const FLAC__StreamDecoder*, const FLAC__Frame* f, const FLAC__int32* const b[], void* c) {
        auto& u = *(FlacIn*)c;
        try {
            int bps = (int)f->header.bits_per_sample, cc = (int)f->header.channels;
            if (!u.w) {
                u.info = std::to_string(f->header.sample_rate) + ";" + std::to_string(cc) + ";" + std::to_string(bps);
                u.w = std::make_unique<PcmWriter>(u.out, (int)f->header.sample_rate, cc,
                                                  bps <= 16   ? 16
                                                  : bps <= 24 ? 24
                                                              : 32,
                                                  bps, u.rate, u.ch);
            }
            Buf x(cc, f->header.blocksize);
            float g = 1.f / (float)(1ull << (bps - 1));
            for (int q = 0; q < cc; q++)
                for (size_t i = 0; i < x.size(); i++) x.ch[q][i] = b[q][i] * g;
            u.w->write(x);
            u.done += (int64_t)x.size();
            if (*u.pr && !(*u.pr)(u.total ? (float)u.done / u.total : (float)u.pos / u.size)) {
                u.cancel = true;
                return FLAC__STREAM_DECODER_WRITE_STATUS_ABORT;
            }
        } catch (std::exception& e) {
            u.err = e.what();
            return FLAC__STREAM_DECODER_WRITE_STATUS_ABORT;
        }
        return FLAC__STREAM_DECODER_WRITE_STATUS_CONTINUE;
    };
    auto mt = [](const FLAC__StreamDecoder*, const FLAC__StreamMetadata* m, void* c) {
        if (m->type == FLAC__METADATA_TYPE_STREAMINFO) ((FlacIn*)c)->total = (int64_t)m->data.stream_info.total_samples;
    };
    auto er = [](const FLAC__StreamDecoder*, FLAC__StreamDecoderErrorStatus, void*) {};
    bool ok = FLAC__stream_decoder_init_stream(d, rdcb, nullptr, nullptr, nullptr, nullptr, wrcb, mt, er, &u) ==
                  FLAC__STREAM_DECODER_INIT_STATUS_OK &&
              FLAC__stream_decoder_process_until_end_of_stream(d);
    FLAC__stream_decoder_delete(d);
    if (u.cancel) throw Cancelled();
    if (!u.err.empty()) throw std::runtime_error(u.err);
    if (!ok || !u.w || u.w->finish() == 0) throw std::runtime_error("damaged FLAC file");
    info = u.info;
    return true;
}

// ------------------------------------------------------------------ Ogg Vorbis
struct OvIn {
    int fd;
    int64_t pos, size;
};
bool decodeVorbis(int fd, const std::string& out, int rate, int ch, const Progress& pr, std::string& info) {
    char m[4];
    if (pread64(fd, m, 4, 0) != 4 || std::memcmp(m, "OggS", 4)) return false;
    struct stat st{};
    fstat(fd, &st);
    OvIn u{fd, 0, st.st_size};
    OggVorbis_File vf;
    ov_callbacks cb;
    cb.read_func = [](void* p, size_t s, size_t n, void* c) -> size_t {
        auto& u = *(OvIn*)c;
        ssize_t g = pread64(u.fd, p, s * n, u.pos);
        if (g <= 0) return 0;
        u.pos += g;
        return (size_t)g / s;
    };
    cb.seek_func = [](void* c, ogg_int64_t o, int w) {
        auto& u = *(OvIn*)c;
        u.pos = w == SEEK_SET ? o : w == SEEK_CUR ? u.pos + o : u.size + o;
        return 0;
    };
    cb.tell_func = [](void* c) { return (long)((OvIn*)c)->pos; };
    cb.close_func = nullptr;
    if (ov_open_callbacks(&u, &vf, nullptr, 0, cb) < 0) return false;  // e.g. Opus: handled by the platform decoder
    struct Clr {
        OggVorbis_File* v;
        ~Clr() { ov_clear(v); }
    } clr{&vf};
    vorbis_info* vi = ov_info(&vf, -1);
    int sr = (int)vi->rate, c = vi->channels;
    int64_t tot = ov_pcm_total(&vf, -1), done = 0;
    if (c > 8) throw std::runtime_error("unsupported channel count");
    info = std::to_string(sr) + ";" + std::to_string(c) + ";0";
    PcmWriter w(out, sr, c, 24, 0, rate, ch);
    int bs;
    float** pcm;
    while (true) {
        long g = ov_read_float(&vf, &pcm, 4096, &bs);
        if (g == 0) break;
        if (g < 0) continue;
        vi = ov_info(&vf, -1);
        if (vi->channels != c || vi->rate != sr) break;
        Buf x(c, (size_t)g);
        for (int q = 0; q < c; q++) std::copy(pcm[q], pcm[q] + g, x.ch[q].begin());
        w.write(x);
        done += g;
        if (pr && !pr(tot > 0 ? (float)done / tot : 0)) throw Cancelled();
    }
    if (w.finish() == 0) throw std::runtime_error("the file contains no audio");
    return true;
}

// ------------------------------------------------------------------ encoders
int64_t encWav(ExportSource& s, const ExportOptions& o, const std::string& path, const Progress& pr) {
    File f(fopen(path.c_str(), "wb"));
    const int c = s.channels(), bp = o.bits / 8, al = c * bp, fl = o.bits == 32;
    int64_t bytes = s.total() * al;
    bool big = bytes > 0xFFFFFFFFll - 4096;
    std::vector<uint8_t> h;
    auto s4 = [&](const char* t) { h.insert(h.end(), t, t + 4); };
    auto le = [&](uint64_t v, int n) {
        for (int i = 0; i < n; i++) h.push_back((uint8_t)(v >> (8 * i)));
    };
    const int hs = 12 + 36 + 24 + (fl ? 12 : 0) + 8;  // RIFF + JUNK/ds64 + fmt + fact + data
    s4(big ? "RF64" : "RIFF");
    le(big ? 0xFFFFFFFFu : (uint64_t)(hs - 8 + bytes + (bytes & 1)), 4);
    s4("WAVE");
    s4(big ? "ds64" : "JUNK");
    le(28, 4);
    le(big ? (uint64_t)(hs - 8 + bytes) : 0, 8);
    le(big ? (uint64_t)bytes : 0, 8);
    le(big ? (uint64_t)s.total() : 0, 8);
    le(0, 4);
    s4("fmt ");
    le(16, 4);
    le(fl ? 3 : 1, 2);
    le(c, 2);
    le(s.sr(), 4);
    le((uint64_t)s.sr() * al, 4);
    le(al, 2);
    le(o.bits, 2);
    if (fl) {
        s4("fact");
        le(4, 4);
        le(std::min<int64_t>(s.total(), 0xFFFFFFFFll), 4);
    }
    s4("data");
    le(big ? 0xFFFFFFFFu : (uint64_t)bytes, 4);
    f.put(h.data(), h.size());
    Dither d;
    int64_t n = 0;
    Buf b(c);
    std::vector<uint8_t> raw;
    bool more = true;
    while (more) {
        b.clear();
        more = s.next(b);
        raw.resize(b.size() * al);
        uint8_t* p = raw.data();
        for (size_t i = 0; i < b.size(); i++)
            for (int q = 0; q < c; q++, p += bp) {
                float x = b.ch[q][i];
                if (fl)
                    std::memcpy(p, &x, 4);
                else if (bp == 2) {
                    int16_t v =
                        (int16_t)clampv<long>(std::lround(x * 32767.f + (x != 0 ? d.next() : 0)), -32768, 32767);
                    std::memcpy(p, &v, 2);
                } else {
                    long v = clampv<long>(std::lround((double)x * 8388607.0), -8388608, 8388607);
                    p[0] = v & 255;
                    p[1] = (v >> 8) & 255;
                    p[2] = (v >> 16) & 255;
                }
            }
        f.put(raw.data(), raw.size());
        n += (int64_t)b.size();
        if (pr && !pr(s.progress())) throw Cancelled();
    }
    if (n * al & 1) f.put("", 1);
    if (n != s.total()) throw std::runtime_error("internal length error");
    f.close();
    return n;
}
int64_t encFlac(ExportSource& s, const ExportOptions& o, const std::string& path, const Progress& pr) {
    const int c = s.channels(), bits = o.bits == 16 ? 16 : 24;
    FLAC__StreamEncoder* e = FLAC__stream_encoder_new();
    struct D {
        FLAC__StreamEncoder* e;
        ~D() { FLAC__stream_encoder_delete(e); }
    } del{e};
    FLAC__stream_encoder_set_channels(e, c);
    FLAC__stream_encoder_set_bits_per_sample(e, bits);
    FLAC__stream_encoder_set_sample_rate(e, s.sr());
    FLAC__stream_encoder_set_compression_level(e, 5);
    FLAC__stream_encoder_set_total_samples_estimate(e, (FLAC__uint64)s.total());
    if (FLAC__stream_encoder_init_file(e, path.c_str(), nullptr, nullptr) != FLAC__STREAM_ENCODER_INIT_STATUS_OK)
        throw std::runtime_error("FLAC does not support these settings");
    Dither d;
    int64_t n = 0;
    Buf b(c);
    std::vector<FLAC__int32> x;
    bool more = true;
    const double g = bits == 16 ? 32767 : 8388607;
    const long mx = bits == 16 ? 32767 : 8388607;
    while (more) {
        b.clear();
        more = s.next(b);
        x.resize(b.size() * c);
        for (size_t i = 0; i < b.size(); i++)
            for (int q = 0; q < c; q++) {
                float v = b.ch[q][i];
                x[i * c + q] =
                    (FLAC__int32)clampv<long>(std::lround(v * g + (bits == 16 && v != 0 ? d.next() : 0)), -mx - 1, mx);
            }
        if (b.size() && !FLAC__stream_encoder_process_interleaved(e, x.data(), (uint32_t)b.size()))
            throw std::runtime_error("no space left on device");
        n += (int64_t)b.size();
        if (pr && !pr(s.progress())) throw Cancelled();
    }
    if (!FLAC__stream_encoder_finish(e)) throw std::runtime_error("no space left on device");
    return n;
}
int64_t encMp3(ExportSource& s, const ExportOptions& o, const std::string& path, const Progress& pr) {
    File f(fopen(path.c_str(), "wb+"));
    const int c = s.channels();
    lame_t l = lame_init();
    struct D {
        lame_t l;
        ~D() { lame_close(l); }
    } del{l};
    lame_set_in_samplerate(l, s.sr());
    lame_set_out_samplerate(l, s.sr());
    lame_set_num_channels(l, c);
    lame_set_mode(l, c == 1 ? MONO : JOINT_STEREO);
    lame_set_brate(l, o.kbps);
    lame_set_VBR(l, vbr_off);
    lame_set_quality(l, 2);
    lame_set_bWriteVbrTag(l, 1);
    lame_set_num_samples(l, (unsigned long)std::min<int64_t>(s.total(), 0xFFFFFFFEll));
    if (lame_init_params(l) < 0) throw std::runtime_error("MP3 does not support these settings");
    int64_t n = 0;
    Buf b(c);
    std::vector<uint8_t> out;
    bool more = true;
    while (more) {
        b.clear();
        more = s.next(b);
        out.resize((size_t)(1.25 * b.size() + 7200));
        int g = lame_encode_buffer_ieee_float(l, b.ch[0].data(), b.ch[c - 1].data(), (int)b.size(), out.data(),
                                              (int)out.size());
        if (g < 0) throw std::runtime_error("MP3 encoder error");
        f.put(out.data(), (size_t)g);
        n += (int64_t)b.size();
        if (pr && !pr(s.progress())) throw Cancelled();
    }
    out.resize(7200);
    int g = lame_encode_flush(l, out.data(), 7200);
    f.put(out.data(), (size_t)std::max(g, 0));
    size_t t = lame_get_lametag_frame(l, out.data(), out.size());
    if (t > 0 && t <= out.size() && fseek(f.f, 0, SEEK_SET) == 0) f.put(out.data(), t);
    f.close();
    return n;
}
int64_t encVorbis(ExportSource& s, const ExportOptions& o, const std::string& path, const Progress& pr) {
    File f(fopen(path.c_str(), "wb"));
    const int c = s.channels();
    vorbis_info vi;
    vorbis_info_init(&vi);
    struct D {
        vorbis_info* v;
        ~D() { vorbis_info_clear(v); }
    } del{&vi};
    // Quality from the requested bitrate per channel at 44.1/48 kHz, managed as VBR.
    float per = o.kbps / (float)c / std::min(1.f, s.sr() / 44100.f),
          q = per <= 32    ? -0.1f
              : per <= 64  ? (per - 32) / 32 * 0.4f - 0.0f
              : per <= 128 ? 0.4f + (per - 64) / 64 * 0.4f
                           : std::min(1.f, 0.8f + (per - 128) / 122 * 0.2f);
    if (vorbis_encode_init_vbr(&vi, c, s.sr(), q))
        throw std::runtime_error("Ogg Vorbis does not support these settings");
    vorbis_comment vc;
    vorbis_comment_init(&vc);
    vorbis_comment_add_tag(&vc, "ENCODER", "SAFI AUDIO");
    vorbis_dsp_state vd;
    vorbis_analysis_init(&vd, &vi);
    vorbis_block vb;
    vorbis_block_init(&vd, &vb);
    ogg_stream_state os;
    ogg_stream_init(&os, 0x5AF1);
    struct D2 {
        ogg_stream_state* o;
        vorbis_block* b;
        vorbis_dsp_state* d;
        vorbis_comment* c;
        ~D2() {
            ogg_stream_clear(o);
            vorbis_block_clear(b);
            vorbis_dsp_clear(d);
            vorbis_comment_clear(c);
        }
    } del2{&os, &vb, &vd, &vc};
    ogg_packet a, k, z;
    ogg_page og;
    vorbis_analysis_headerout(&vd, &vc, &a, &k, &z);
    ogg_stream_packetin(&os, &a);
    ogg_stream_packetin(&os, &k);
    ogg_stream_packetin(&os, &z);
    auto page = [&] {
        f.put(og.header, (size_t)og.header_len);
        f.put(og.body, (size_t)og.body_len);
    };
    while (ogg_stream_flush(&os, &og)) page();
    int64_t n = 0;
    Buf b(c);
    bool more = true;
    auto drain = [&] {
        while (vorbis_analysis_blockout(&vd, &vb) == 1) {
            vorbis_analysis(&vb, nullptr);
            vorbis_bitrate_addblock(&vb);
            ogg_packet p;
            while (vorbis_bitrate_flushpacket(&vd, &p)) {
                ogg_stream_packetin(&os, &p);
                while (ogg_stream_pageout(&os, &og)) page();
            }
        }
    };
    while (more) {
        b.clear();
        more = s.next(b);
        for (size_t i = 0; i < b.size(); i += 2048) {
            int m = (int)std::min<size_t>(2048, b.size() - i);
            float** x = vorbis_analysis_buffer(&vd, m);
            for (int q2 = 0; q2 < c; q2++) std::copy(b.ch[q2].begin() + i, b.ch[q2].begin() + i + m, x[q2]);
            vorbis_analysis_wrote(&vd, m);
            drain();
        }
        n += (int64_t)b.size();
        if (pr && !pr(s.progress())) throw Cancelled();
    }
    vorbis_analysis_wrote(&vd, 0);
    drain();
    while (ogg_stream_flush(&os, &og)) page();
    f.close();
    return n;
}
}  // namespace
bool decodeNative(int fd, const std::string& out, int rate, int ch, const Progress& p, std::string& format,
                  std::string& info) {
    if (decodeWav(fd, out, rate, ch, p, info)) {
        format = "WAV";
        return true;
    }
    if (decodeFlac(fd, out, rate, ch, p, info)) {
        format = "FLAC";
        return true;
    }
    if (decodeVorbis(fd, out, rate, ch, p, info)) {
        format = "OGG";
        return true;
    }
    return decodeMp3(fd, out, rate, ch, p, format, info) || decodePackets(fd, out, rate, ch, p, format, info);
}
int64_t encodeFile(ExportSource& s, const ExportOptions& o, const std::string& path, const Progress& p) {
    try {
        if (o.format == "wav") return encWav(s, o, path, p);
        if (o.format == "flac") return encFlac(s, o, path, p);
        if (o.format == "mp3") return encMp3(s, o, path, p);
        if (o.format == "ogg") return encVorbis(s, o, path, p);
        throw std::runtime_error("unknown format");
    } catch (...) {
        unlink(path.c_str());
        throw;
    }
}
}  // namespace safi
