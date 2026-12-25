#include <sys/stat.h>
#include <unistd.h>
#include "aacdecoder_lib.h"
#include "opus.h"
#include "pieces.h"
namespace safi {
namespace {
/** One coded frame: where it lies in the file (Ogg may split it over pages) and, for Opus, where it begins in time. */
struct Unit {
    int64_t off;
    uint32_t size;
    uint32_t more = 0;  // number of following entries that continue this one
};
struct Stream {
    bool opus = false;
    std::vector<Unit> u;
    std::vector<uint8_t> config;  // AudioSpecificConfig
    int channels = 0, preskip = 0, gainQ8 = 0;
    double from = 0, length = -1;  // audible part in seconds; length < 0: to the end
    int64_t smpb[3] = {0, 0, 0};   // iTunes gapless: delay, padding, length
    int64_t lastGranule = -1;
};
struct Reader {
    int fd;
    int64_t size;
    bool at(int64_t p, void* b, size_t n) const {
        if (p < 0 || p + (int64_t)n > size) return false;
        size_t got = 0;
        while (got < n) {
            ssize_t r = pread64(fd, (char*)b + got, n - got, p + (int64_t)got);
            if (r <= 0) return false;
            got += (size_t)r;
        }
        return true;
    }
    int64_t afterId3() const {
        int64_t p = 0;
        uint8_t h[10];
        while (at(p, h, 10) && !std::memcmp(h, "ID3", 3))
            p += 10 + ((h[6] & 127) << 21 | (h[7] & 127) << 14 | (h[8] & 127) << 7 | (h[9] & 127)) + (h[5] & 16 ? 10 : 0);
        return p;
    }
};

// ------------------------------------------------------------------ MP4, M4A, MOV, 3GP
struct Span {
    const uint8_t* p = nullptr;
    size_t n = 0;
    uint32_t u8(size_t i) const { return i < n ? p[i] : 0; }
    uint32_t u16(size_t i) const { return u8(i) << 8 | u8(i + 1); }
    uint32_t u32(size_t i) const { return u16(i) << 16 | u16(i + 2); }
    uint64_t u64(size_t i) const { return (uint64_t)u32(i) << 32 | u32(i + 4); }
    Span sub(size_t a, size_t len = SIZE_MAX) const { return a >= n ? Span{} : Span{p + a, std::min(len, n - a)}; }
    explicit operator bool() const { return p != nullptr; }
};
template <class F>
void boxes(Span s, F f) {
    for (size_t i = 0; i + 8 <= s.n;) {
        uint64_t len = s.u32(i), head = 8;
        if (len == 1) {
            len = s.u64(i + 8);
            head = 16;
        } else if (len == 0)
            len = s.n - i;
        if (len < head || len > s.n - i) return;
        if (!f((const char*)s.p + i + 4, s.sub(i + head, (size_t)(len - head)))) return;
        i += (size_t)len;
    }
}
Span find(Span s, const char* path) {
    for (; *path && s; path += path[4] ? 5 : 4) {
        Span hit;
        boxes(s, [&](const char* t, Span b) {
            if (std::memcmp(t, path, 4)) return true;
            hit = b;
            if (!b.p) hit.p = s.p;
            return false;
        });
        s = hit;
    }
    return s;
}
/** AudioSpecificConfig out of an elementary stream descriptor; empty for anything but AAC. */
std::vector<uint8_t> aacConfig(Span s) {
    size_t i = 4;
    auto tag = [&](uint32_t want, size_t& len) {
        if (s.u8(i++) != want) return false;
        len = 0;
        for (int k = 0; k < 4; k++) {
            uint32_t b = s.u8(i++);
            len = len << 7 | (b & 127);
            if (!(b & 128)) break;
        }
        return true;
    };
    size_t len;
    if (!tag(3, len)) return {};
    uint32_t fl = s.u8(i + 2);
    i += 3 + (fl & 128 ? 2 : 0) + (fl & 32 ? 2 : 0);
    if (fl & 64) i += 1 + s.u8(i);
    if (!tag(4, len)) return {};
    uint32_t type = s.u8(i);
    i += 13;
    if ((type != 0x40 && (type < 0x66 || type > 0x68)) || !tag(5, len) || len < 2 || len > 64 || i + len > s.n) return {};
    return std::vector<uint8_t>(s.p + i, s.p + i + len);
}
bool readMp4(const Reader& r, Stream& o) {
    uint8_t h[16];
    if (!r.at(0, h, 8) || (std::memcmp(h + 4, "ftyp", 4) && std::memcmp(h + 4, "moov", 4) && std::memcmp(h + 4, "mdat", 4) &&
                           std::memcmp(h + 4, "wide", 4) && std::memcmp(h + 4, "free", 4)))
        return false;
    std::vector<uint8_t> moov;
    for (int64_t p = 0; r.at(p, h, 8);) {
        Span s{h, 16};
        uint64_t len = s.u32(0), head = 8;
        if (len == 1) {
            if (!r.at(p + 8, h + 8, 8)) return false;
            len = s.u64(8);
            head = 16;
        } else if (len == 0)
            len = (uint64_t)(r.size - p);
        if (len < head || len > (uint64_t)(r.size - p)) return false;
        if (!std::memcmp(h + 4, "moof", 4)) return false;
        if (!std::memcmp(h + 4, "moov", 4)) {
            if (len > (200u << 20)) return false;
            moov.resize((size_t)(len - head));
            if (!r.at(p + (int64_t)head, moov.data(), moov.size())) return false;
            break;
        }
        p += (int64_t)len;
    }
    Span mv{moov.data(), moov.size()}, trak;
    if (moov.empty() || find(mv, "mvex")) return false;
    boxes(mv, [&](const char* t, Span b) {
        if (!std::memcmp(t, "trak", 4)) {
            Span hd = find(b, "mdia/hdlr");
            if (hd.n >= 12 && !std::memcmp(hd.p + 8, "soun", 4)) trak = b;
        }
        return !trak;
    });
    if (!trak) return false;
    Span stbl = find(trak, "mdia/minf/stbl"), md = find(trak, "mdia/mdhd"), mh = find(mv, "mvhd"), sd = find(stbl, "stsd");
    const double scale = md.u8(0) == 1 ? md.u32(20) : md.u32(12), movie = mh.u8(0) == 1 ? mh.u32(20) : mh.u32(12);
    if (!stbl || scale <= 0 || movie <= 0 || sd.u32(4) != 1) return false;
    Span e = sd.sub(8);
    const std::string kind((const char*)e.p + (e.n >= 8 ? 4 : 0), e.n >= 8 ? 4 : 0);
    const uint32_t ver = e.u16(16);
    Span in = e.sub(36 + (ver == 1 ? 16 : ver == 2 ? 36 : 0));
    o.channels = (int)e.u16(24);
    if (kind == "mp4a") {
        Span es = find(in, "esds");
        if (!es) es = find(in, "wave/esds");
        if (!es || (o.config = aacConfig(es)).empty()) return false;
    } else if (kind == "Opus") {
        Span d = find(in, "dOps");
        if (d.n < 11 || d.u8(10) != 0) return false;
        o.opus = true;
        o.channels = (int)d.u8(1);
        o.preskip = (int)d.u16(2);
        o.gainQ8 = (int16_t)d.u16(8);
    } else
        return false;

    Span sz = find(stbl, "stsz"), sc = find(stbl, "stsc"), co = find(stbl, "stco"), c8 = find(stbl, "co64");
    const uint32_t same = sz.u32(4), count = sz.u32(8), chunks = (co ? co : c8).u32(4), runs = sc.u32(4);
    if (!sz || !sc || (!co && !c8) || !count || !chunks || !runs || (!same && sz.n < 12 + (size_t)count * 4) ||
        (same && count > r.size) || (co ? co.n < 8 + (size_t)chunks * 4 : c8.n < 8 + (size_t)chunks * 8) ||
        sc.n < 8 + (size_t)runs * 12)
        return false;
    o.u.reserve(count);
    for (uint32_t c = 0, run = 0; c < chunks && o.u.size() < count; c++) {
        while (run + 1 < runs && sc.u32(8 + 12 * (run + 1)) <= c + 1) run++;
        int64_t p = co ? co.u32(8 + 4 * c) : (int64_t)c8.u64(8 + 8 * (size_t)c);
        for (uint32_t k = sc.u32(8 + 12 * run + 4); k && o.u.size() < count; k--) {
            uint32_t n = same ? same : sz.u32(12 + 4 * o.u.size());
            if (p < 0 || n > (uint32_t)(1 << 20)) return false;
            // A download that was cut short still yields what is there.
            if (p + n > r.size) return o.u.size() > 1;
            o.u.push_back({p, n});
            p += n;
        }
    }
    if (Span el = find(trak, "edts/elst")) {
        const bool big = el.u8(0) == 1;
        int real = 0;
        for (uint32_t i = 0; i < el.u32(4) && i < 64; i++) {
            Span x = el.sub(8 + i * (big ? 20 : 12));
            int64_t dur = big ? (int64_t)x.u64(0) : x.u32(0), at = big ? (int64_t)x.u64(8) : (int32_t)x.u32(4);
            if (at < 0) continue;
            if (real++) return false;
            o.from = at / scale;
            if (dur > 0) o.length = dur / movie;
        }
    }
    boxes(find(mv, "udta/meta").sub(4), [&](const char* t, Span b) {
        if (std::memcmp(t, "ilst", 4)) return true;
        boxes(b, [&](const char* t2, Span x) {
            Span nm = find(x, "name"), dt = find(x, "data");
            if (std::memcmp(t2, "----", 4) || nm.n != 12 || std::memcmp(nm.p + 4, "iTunSMPB", 8) || dt.n < 9) return true;
            std::string v((const char*)dt.p + 8, dt.n - 8);
            unsigned long long a = 0, q = 0, l = 0;
            if (std::sscanf(v.c_str(), " %*x %llx %llx %llx", &a, &q, &l) == 3 && a < 100000 && q < 100000) {
                o.smpb[0] = (int64_t)a;
                o.smpb[1] = (int64_t)q;
                o.smpb[2] = (int64_t)l;
            }
            return false;
        });
        return false;
    });
    return true;
}

// ------------------------------------------------------------------ ADTS (.aac)
bool readAdts(const Reader& r, Stream& o) {
    int64_t p = r.afterId3();
    std::vector<uint8_t> buf(1 << 20);
    int64_t base = 0;
    size_t have = 0;
    auto head = [&](int64_t q) -> const uint8_t* {
        if (q < base || q + 7 > base + (int64_t)have) {
            base = q;
            have = (size_t)clampv<int64_t>(r.size - q, 0, (int64_t)buf.size());
            if (have < 7 || !r.at(q, buf.data(), have)) return nullptr;
        }
        return buf.data() + (q - base);
    };
    uint32_t key = 0;
    int skipped = 0;
    while (const uint8_t* h = head(p)) {
        const uint32_t len = (h[3] & 3) << 11 | h[4] << 3 | h[5] >> 5, k = h[2] << 8 | (h[3] & 0xC0), hd = h[1] & 1 ? 7 : 9;
        const bool ok = h[0] == 0xFF && (h[1] & 0xF6) == 0xF0 && ((h[2] >> 2) & 15) < 13 && len > hd && (!key || (k & 0xFDC0) == (key & 0xFDC0));
        if (!ok) {
            // The first five frames must follow each other; later damage is searched through.
            if (o.u.size() < 5 || ++skipped > (1 << 20)) return o.u.size() >= 5;
            p++;
            continue;
        }
        if (h[6] & 3) return false;
        if (p + len > r.size) break;
        if (!key) {
            key = k;
            const int type = (h[2] >> 6) + 1, sf = (h[2] >> 2) & 15, c = (h[2] & 1) << 2 | h[3] >> 6;
            if (!c) return false;
            o.channels = c == 7 ? 8 : c;
            o.config = {(uint8_t)(type << 3 | sf >> 1), (uint8_t)((sf & 1) << 7 | c << 3)};
        }
        skipped = 0;
        o.u.push_back({p + hd, len - hd});
        p += len;
    }
    return o.u.size() >= 5;
}

// ------------------------------------------------------------------ Ogg Opus
bool readOgg(const Reader& r, Stream& o) {
    uint8_t h[27 + 255];
    int64_t p = 0;
    uint32_t serial = 0;
    int packet = 0;
    size_t begun = SIZE_MAX;  // index in o.u of a packet that goes on in the next page
    while (r.at(p, h, 27)) {
        if (std::memcmp(h, "OggS", 4) || !r.at(p + 27, h + 27, h[26])) break;
        uint32_t sn;
        std::memcpy(&sn, h + 14, 4);
        int64_t gran;
        std::memcpy(&gran, h + 6, 8);
        int64_t q = p + 27 + h[26];
        if (p == 0)
            serial = sn;
        else if (h[5] & 2)
            return false;  // several or chained streams
        size_t body = 0;
        for (int i = 0; i < h[26]; i++) body += h[27 + i];
        if (q + (int64_t)body > r.size) break;
        if (sn == serial) {
            if (!(h[5] & 1) && begun != SIZE_MAX) {  // the rest of that packet is lost
                o.u.resize(begun);
                begun = SIZE_MAX;
            }
            uint32_t len = 0;
            for (int i = 0; i < h[26]; i++) {
                len += h[27 + i];
                const bool end = h[27 + i] < 255;
                if (!end && i + 1 < h[26]) continue;
                if (begun != SIZE_MAX) {
                    o.u.push_back({q, len});
                    o.u[begun].more++;
                    if (end) begun = SIZE_MAX, packet++;
                } else {
                    if (packet == 0) {
                        uint8_t d[19];
                        if (!end || len < 19 || !r.at(q, d, 19) || std::memcmp(d, "OpusHead", 8) || d[18] != 0) return false;
                        o.opus = true;
                        o.channels = d[9];
                        o.preskip = d[10] | d[11] << 8;
                        o.gainQ8 = (int16_t)(d[16] | d[17] << 8);
                    }
                    o.u.push_back({q, len});
                    if (end)
                        packet++;
                    else
                        begun = o.u.size() - 1;
                }
                q += len;
                len = 0;
            }
            if (gran >= 0) o.lastGranule = gran;
        }
        p += 27 + h[26] + (int64_t)body;
    }
    if (begun != SIZE_MAX) o.u.resize(begun);
    // The two header packets; the tags may lie over many pages.
    for (int k = 0; k < 2 && !o.u.empty(); k++) o.u.erase(o.u.begin(), o.u.begin() + 1 + o.u[0].more);
    return o.opus && !o.u.empty();
}

/** Bytes of one frame. */
bool load(const Reader& r, const std::vector<Unit>& u, size_t i, std::vector<uint8_t>& b) {
    size_t n = 0;
    b.clear();
    for (size_t k = i; k <= i + u[i].more; k++) {
        b.resize(n + u[k].size);
        if (!r.at(u[k].off, b.data() + n, u[k].size)) return false;
        n += u[k].size;
    }
    return true;
}

// ------------------------------------------------------------------ AAC
struct Aac {
    HANDLE_AACDECODER h;
    std::vector<INT_PCM> pcm;
    int channels = 0, rate = 0, frame = 0, delay = 0;
    explicit Aac(std::vector<uint8_t> cfg) : h(aacDecoder_Open(TT_MP4_RAW, 1)), pcm(8 * 2048 * 2) {
        if (!h) throw std::bad_alloc();
        UCHAR* c = cfg.data();
        UINT n = (UINT)cfg.size();
        // The recording as it was made: no loudness normalisation, no added limiter.
        aacDecoder_SetParam(h, AAC_PCM_LIMITER_ENABLE, 0);
        // Hiding damage by interpolation would hold everything back by a frame.
        aacDecoder_SetParam(h, AAC_CONCEAL_METHOD, 1);
        aacDecoder_SetParam(h, AAC_DRC_REFERENCE_LEVEL, -1);
        aacDecoder_SetParam(h, AAC_DRC_ATTENUATION_FACTOR, 0);
        aacDecoder_SetParam(h, AAC_DRC_BOOST_FACTOR, 0);
        aacDecoder_SetParam(h, AAC_DRC_HEAVY_COMPRESSION, 0);
        aacDecoder_SetParam(h, AAC_UNIDRC_SET_EFFECT, -1);
        if (aacDecoder_ConfigRaw(h, &c, &n) != AAC_DEC_OK) {
            aacDecoder_Close(h);
            throw std::runtime_error("unsupported AAC");
        }
    }
    Aac(const Aac&) = delete;
    ~Aac() { aacDecoder_Close(h); }
    /** Decodes one frame into pcm; false if it is damaged. */
    bool decode(std::vector<uint8_t>& b) {
        UCHAR* p = b.data();
        UINT n = (UINT)b.size(), left = n;
        if (aacDecoder_Fill(h, &p, &n, &left) != AAC_DEC_OK) return false;
        AAC_DECODER_ERROR e = aacDecoder_DecodeFrame(h, pcm.data(), (INT)pcm.size(), 0);
        if (e != AAC_DEC_OK) aacDecoder_SetParam(h, AAC_TPDEC_CLEAR_BUFFER, 1);
        if (!IS_OUTPUT_VALID(e)) return false;
        const CStreamInfo* i = aacDecoder_GetStreamInfo(h);
        if (!i || i->sampleRate <= 0 || i->numChannels < 1 || i->frameSize <= 0) return false;
        channels = i->numChannels;
        rate = i->sampleRate;
        frame = i->frameSize;
        delay = (int)i->outputDelay;
        return true;
    }
};
int objectType(const std::vector<uint8_t>& c) { return c[0] >> 3; }

bool decodeAac(const Reader& r, const Stream& s, const std::string& out, int rate, int ch, const Progress& pr, std::string& info,
               int threads) {
    const int type = objectType(s.config);
    if (type != 2 && type != 5 && type != 29) return false;
    // What comes out (spectral band replication doubles the rate, parametric stereo the channels) shows after a few frames.
    Aac probe(s.config);
    std::vector<uint8_t> b;
    int good = 0;
    for (size_t i = 0; i < s.u.size() && i < 40 && good < 8; i++)
        if (load(r, s.u, i, b) && probe.decode(b)) good++;
    if (!good) return false;
    const int c = probe.channels, sr = probe.rate, frame = probe.frame;
    const int64_t all = (int64_t)s.u.size() * frame;
    int64_t from = 0, total = all - probe.delay;
    if (s.smpb[2] > 0) {
        // Counted at the core rate by some encoders and at the output rate by others.
        const int64_t sum = s.smpb[0] + s.smpb[1] + s.smpb[2];
        const int k = std::llabs(sum * 2 - all) < std::llabs(sum - all) ? 2 : 1;
        from = s.smpb[0] * k;
        total = std::min(total - from, s.smpb[2] * k);
    } else {
        from = std::llround(s.from * sr);
        total -= from;
        if (s.length > 0) total = std::min<int64_t>(total, std::llround(s.length * sr));
    }
    if (total <= 0) return false;
    from += probe.delay;
    constexpr int kLead = 8;  // frames decoded ahead of a piece until overlap and band replication have settled
    const int64_t per = std::max(1, sr * 10 / frame), firstU = from / frame, lastU = (from + total + frame - 1) / frame;
    const int jobs = (int)((lastU - firstU + per - 1) / per);
    PcmWriter w(out, sr, c, 16, 0, rate, ch);
    auto worker = [&] {
        return [&, b = std::vector<uint8_t>()](int j, Vec& x) mutable {
            const int64_t u0 = firstU + j * per, u1 = std::min(lastU, u0 + per);
            const int64_t a = std::max(from, u0 * frame), z = std::min(from + total, u1 * frame);
            x.assign((size_t)((z - a) * c), 0.f);
            Aac d(s.config);
            for (int64_t i = std::max<int64_t>(0, u0 - kLead); i < u1; i++) {
                if (i >= (int64_t)s.u.size() || !load(r, s.u, (size_t)i, b)) break;
                if (!d.decode(b) || i < u0) continue;
                if (d.frame != frame || d.rate != sr) return false;
                for (int64_t t = std::max(a, i * frame); t < std::min(z, (i + 1) * frame); t++)
                    for (int k = 0; k < c; k++)
                        x[(size_t)((t - a) * c + k)] = d.pcm[(size_t)((t - i * frame) * d.channels + std::min(k, d.channels - 1))] / 32768.f;
            }
            return true;
        };
    };
    if (!decodePieces(jobs, threads, c, worker, w, pr)) return false;
    w.finish();
    info = std::to_string(sr) + ";" + std::to_string(c) + ";0";
    return true;
}

// ------------------------------------------------------------------ Opus
bool decodeOpus(const Reader& r, const Stream& s, const std::string& out, int rate, int ch, const Progress& pr,
                std::string& info, int threads) {
    const int sr = 48000, c = s.channels;
    if (c < 1 || c > 2) return false;
    // Start of every packet; their lengths may differ.
    std::vector<size_t> first;
    std::vector<int64_t> at;
    int64_t t = 0;
    for (size_t i = 0; i < s.u.size(); i += 1 + s.u[i].more) {
        uint8_t h[2] = {0, 0};
        if (!s.u[i].size || !r.at(s.u[i].off, h, std::min<uint32_t>(2, s.u[i].size))) return false;
        const int n = opus_packet_get_nb_samples(h, (opus_int32)std::min<uint32_t>(2, s.u[i].size), sr);
        if (n <= 0) return false;
        first.push_back(i);
        at.push_back(t);
        t += n;
    }
    at.push_back(t);
    const int64_t from = s.preskip;
    int64_t total = t - from;
    // The last page says how much of the final packet belongs to the recording.
    if (s.lastGranule > from && t > s.lastGranule && t - s.lastGranule < sr) total = s.lastGranule - from;
    if (s.length > 0) total = std::min<int64_t>(total, std::llround(s.length * sr));
    if (total <= 0) return false;
    const int64_t chunk = sr * 10;
    const int jobs = (int)((total + chunk - 1) / chunk);
    const float gain = (float)std::pow(10.0, s.gainQ8 / 256.0 / 20.0);
    PcmWriter w(out, sr, c, 24, 0, rate, ch);
    auto worker = [&] {
        int err = 0;
        std::shared_ptr<OpusDecoder> d(opus_decoder_create(sr, c, &err), opus_decoder_destroy);
        if (err || !d) throw std::bad_alloc();
        return [&, d, b = std::vector<uint8_t>(), y = Vec((size_t)5760 * c)](int j, Vec& x) mutable {
            const int64_t a = from + j * chunk, z = std::min(from + total, a + chunk);
            x.assign((size_t)((z - a) * c), 0.f);
            opus_decoder_ctl(d.get(), OPUS_RESET_STATE);
            // The format asks for 80 ms ahead of a new start; more lets the speech predictor settle fully.
            size_t i = (size_t)(std::upper_bound(at.begin(), at.end(), std::max<int64_t>(0, a - sr / 2)) - at.begin()) - 1;
            for (; i < first.size() && at[i] < z; i++) {
                if (!load(r, s.u, first[i], b)) break;
                const int64_t len = at[i + 1] - at[i];
                int n = opus_decode_float(d.get(), b.data(), (opus_int32)b.size(), y.data(), 5760, 0);
                if (n < 0) n = opus_decode_float(d.get(), nullptr, 0, y.data(), (int)len, 0);
                for (int64_t q = std::max(a, at[i]); q < std::min({z, at[i + 1], at[i] + n}); q++)
                    for (int k = 0; k < c; k++) x[(size_t)((q - a) * c + k)] = y[(size_t)((q - at[i]) * c + k)] * gain;
            }
            return true;
        };
    };
    if (!decodePieces(jobs, threads, c, worker, w, pr)) return false;
    w.finish();
    info = "48000;" + std::to_string(c) + ";0";
    return true;
}
}  // namespace

bool decodePackets(int fd, const std::string& out, int rate, int ch, const Progress& pr, std::string& format, std::string& info,
                   int threads) {
    struct stat st{};
    if (fstat(fd, &st)) return false;
    Reader r{fd, st.st_size};
    Stream s;
    try {
        if (!readMp4(r, s)) {
            s = Stream();
            if (!readOgg(r, s)) {
                s = Stream();
                if (!readAdts(r, s)) return false;
            }
        }
        format = s.opus ? "Opus" : "AAC";
        return s.opus ? decodeOpus(r, s, out, rate, ch, pr, info, threads) : decodeAac(r, s, out, rate, ch, pr, info, threads);
    } catch (const std::bad_alloc&) {
        return false;
    }
}
}  // namespace safi
