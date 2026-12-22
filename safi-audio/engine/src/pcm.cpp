#include "pcm.h"
#include <fcntl.h>
#include <sys/stat.h>
#include <unistd.h>
namespace safi {
static ssize_t preadAll(int fd, void* p, size_t n, int64_t off) {
    size_t got = 0;
    while (got < n) {
        ssize_t r = pread64(fd, (char*)p + got, n - got, off + (int64_t)got);
        if (r <= 0) break;
        got += (size_t)r;
    }
    return (ssize_t)got;
}
PcmFile::PcmFile(const std::string& path, bool trustLength) {
    fd_ = open(path.c_str(), O_RDONLY | O_CLOEXEC);
    if (fd_ < 0) throw std::runtime_error("cannot open audio store");
    struct stat st{};
    if (preadAll(fd_, &h_, sizeof h_, 0) != sizeof h_ || std::memcmp(h_.magic, "SAFIPCM1", 8) || h_.ch < 1 ||
        h_.ch > 8 || h_.sr < 1000 || (h_.bits != 16 && h_.bits != 24 && h_.bits != 32) || fstat(fd_, &st) ||
        h_.frames < 0 || h_.frames > (st.st_size - 64) / (h_.ch * h_.bits / 8)) {
        close(fd_);
        throw std::runtime_error("audio store is damaged");
    }
    if (trustLength) h_.frames = (st.st_size - 64) / (h_.ch * h_.bits / 8);
    if (FILE* f = fopen((path + ".pk").c_str(), "rb")) {
        size_t cols = (size_t)((h_.frames + kPeakSpp - 1) / kPeakSpp);
        std::vector<int16_t> l(cols * 2, 0);
        size_t r = fread(l.data(), 4, cols, f);
        (void)r;
        fclose(f);
        lv_.push_back(std::move(l));
        while (lv_.back().size() > 1024) {
            const auto& a = lv_.back();
            size_t n = a.size() / 2;
            std::vector<int16_t> b((n + 3) / 4 * 2);
            for (size_t i = 0; i < b.size() / 2; i++) {
                int16_t mn = 32767, mx = -32768;
                for (size_t j = i * 4; j < std::min(n, i * 4 + 4); j++) {
                    mn = std::min(mn, a[2 * j]);
                    mx = std::max(mx, a[2 * j + 1]);
                }
                b[2 * i] = mn;
                b[2 * i + 1] = mx;
            }
            lv_.push_back(std::move(b));
        }
    }
}
PcmFile::~PcmFile() {
    if (fd_ >= 0) close(fd_);
}
void PcmFile::read(int64_t pos, size_t n, Buf& out, bool append) const {
    if (out.channels() != h_.ch) out = Buf(h_.ch);
    if (!append) out.clear();
    size_t base = out.size();
    out.resize(base + n);
    int64_t a = std::max<int64_t>(pos, 0), b = std::min<int64_t>(pos + (int64_t)n, h_.frames);
    if (b <= a) return;
    const int bps = h_.bits / 8, fb = bps * h_.ch;
    const size_t N = 8192;
    std::vector<uint8_t> raw(std::min<size_t>(N, b - a) * fb);
    while (a < b) {
        size_t m = std::min<size_t>(N, b - a);
        ssize_t got = preadAll(fd_, raw.data(), m * fb, 64 + a * fb);
        m = (size_t)std::max<ssize_t>(got, 0) / fb;
        if (!m) return;
        size_t o = base + (size_t)(a - pos);
        for (int c = 0; c < h_.ch; c++) {
            float* d = out.ch[c].data() + o;
            const uint8_t* s = raw.data() + c * bps;
            if (bps == 2)
                for (size_t i = 0; i < m; i++, s += fb) {
                    int16_t v;
                    std::memcpy(&v, s, 2);
                    d[i] = v / 32768.f;
                }
            else if (bps == 3)
                for (size_t i = 0; i < m; i++, s += fb) {
                    int32_t v = (int32_t)((uint32_t)s[0] << 8 | (uint32_t)s[1] << 16 | (uint32_t)s[2] << 24) >> 8;
                    d[i] = v / 8388608.f;
                }
            else
                for (size_t i = 0; i < m; i++, s += fb) std::memcpy(&d[i], s, 4);
        }
        a += (int64_t)m;
    }
}
static int16_t q15(float x) { return (int16_t)std::lround(clampv(x, -1.f, 1.f) * 32767); }
void PcmFile::peaks(double start, double fpc, int cols, int16_t* mm) const {
    if (fpc < kPeakSpp || lv_.empty()) {
        int64_t s0 = (int64_t)std::floor(start), s1 = (int64_t)std::ceil(start + fpc * cols) + 1;
        if (s1 - s0 > (int64_t)kPeakSpp * 65536) {
            std::fill(mm, mm + 2 * cols, (int16_t)0);
            return;
        }
        Buf b;
        read(s0, (size_t)(s1 - s0), b);
        for (int i = 0; i < cols; i++) {
            int64_t a = (int64_t)std::floor(start + i * fpc) - s0,
                    e = std::max<int64_t>(a + 1, (int64_t)std::floor(start + (i + 1) * fpc) - s0);
            float mn = 1e9f, mx = -1e9f;
            for (auto& c : b.ch)
                for (int64_t j = a; j < e && j < (int64_t)c.size(); j++) {
                    mn = std::min(mn, c[j]);
                    mx = std::max(mx, c[j]);
                }
            if (mx < mn) mn = mx = 0;
            mm[2 * i] = q15(mn);
            mm[2 * i + 1] = q15(mx);
        }
        return;
    }
    size_t L = 0;
    double spp = kPeakSpp;
    while (L + 1 < lv_.size() && spp * 4 <= fpc) {
        L++;
        spp *= 4;
    }
    const auto& l = lv_[L];
    const int64_t n = (int64_t)l.size() / 2;
    for (int i = 0; i < cols; i++) {
        int64_t a = (int64_t)std::floor((start + i * fpc) / spp),
                e = std::max<int64_t>(a + 1, (int64_t)std::floor((start + (i + 1) * fpc) / spp));
        int mn = 32767, mx = -32768;
        for (int64_t j = std::max<int64_t>(a, 0); j < std::min(e, n); j++) {
            mn = std::min<int>(mn, l[2 * j]);
            mx = std::max<int>(mx, l[2 * j + 1]);
        }
        if (mx < mn) mn = mx = 0;
        mm[2 * i] = (int16_t)mn;
        mm[2 * i + 1] = (int16_t)mx;
    }
}
PcmWriter::PcmWriter(const std::string& path, int srcRate, int srcCh, int bits, int sourceBits, int rate, int ch)
    : path_(path), srcCh_(srcCh) {
    if (rate <= 0) rate = srcRate;
    if (ch <= 0) ch = std::min(srcCh, 2);
    std::memcpy(h_.magic, "SAFIPCM1", 8);
    h_.sr = rate;
    h_.ch = ch;
    h_.bits = rate != srcRate && bits == 16 ? 24 : bits;
    h_.sourceBits = sourceBits;
    if (rate != srcRate) rs_ = std::make_unique<Resampler>(srcRate, rate, ch);
    f_ = fopen(path.c_str(), "wb");
    pk_ = fopen((path + ".pk").c_str(), "wb");
    // A valid header with zero frames lets an interrupted recording be recovered from the file length.
    PcmHeader blank = h_;
   
    if (!f_ || !pk_ || fwrite(&blank, 64, 1, f_) != 1) throw std::runtime_error("cannot create audio store");
}
PcmWriter::~PcmWriter() {
    if (f_) fclose(f_);
    if (pk_) fclose(pk_);
    if (!done_) {
        unlink(path_.c_str());
        unlink((path_ + ".pk").c_str());
    }
}
void PcmWriter::write(const Buf& b) {
    Buf x(h_.ch);
    const int sc = b.channels();
    const Buf* src = &b;
    if (sc != h_.ch) {
        x.resize(b.size());
        for (size_t i = 0; i < b.size(); i++) {
            if (sc == 1)
                for (auto& c : x.ch) c[i] = b.ch[0][i];
            else if (h_.ch == 1) {
                float s = 0;
                for (auto& c : b.ch) s += c[i];
                x.ch[0][i] = s / sc;
            } else {  // 5.1 order: L R C LFE Ls Rs
                float l = b.ch[0][i], r = b.ch[1][i];
                float cc = sc >= 5 || sc == 3 ? b.ch[2][i] * 0.7071f : 0;
                int s = sc >= 6 ? 4 : sc == 5 ? 3 : sc == 4 ? 2 : -1;
                if (s > 0) {
                    l += 0.7071f * b.ch[s][i];
                    r += 0.7071f * b.ch[s + 1][i];
                }
                float g = sc >= 5 ? 0.4142f : sc == 3 ? 0.5858f : sc == 4 ? 0.5858f : 1;
                x.ch[0][i] = (l + cc) * g;
                x.ch[1][i] = (r + cc) * g;
            }
        }
        src = &x;
    }
    if (rs_) {
        Buf y(h_.ch);
        rs_->process(*src, y);
        put(y);
    } else
        put(*src);
}
void PcmWriter::put(const Buf& b) {
    const int bps = h_.bits / 8, fb = bps * h_.ch;
    const size_t n = b.size();
    raw_.resize(n * fb);
    for (int c = 0; c < h_.ch; c++) {
        const float* s = b.ch[c].data();
        uint8_t* d = raw_.data() + c * bps;
        if (bps == 2)
            for (size_t i = 0; i < n; i++, d += fb) {
                int16_t v = (int16_t)clampv<long>(std::lround(s[i] * 32768.f), -32768, 32767);
                std::memcpy(d, &v, 2);
            }
        else if (bps == 3)
            for (size_t i = 0; i < n; i++, d += fb) {
                long v = clampv<long>(std::lround((double)s[i] * 8388608.0), -8388608, 8388607);
                d[0] = v & 255;
                d[1] = (v >> 8) & 255;
                d[2] = (v >> 16) & 255;
            }
        else
            for (size_t i = 0; i < n; i++, d += fb) std::memcpy(d, &s[i], 4);
    }
    if (n && fwrite(raw_.data(), fb, n, f_) != n) throw std::runtime_error("no space left on device");
    for (size_t i = 0; i < n; i++) {
        for (auto& c : b.ch) {
            mn_ = std::min(mn_, c[i]);
            mx_ = std::max(mx_, c[i]);
        }
        if (++pn_ == kPeakSpp) {
            pkBuf_.push_back(q15(mn_));
            pkBuf_.push_back(q15(mx_));
            mn_ = 1;
            mx_ = -1;
            pn_ = 0;
        }
    }
    if (pkBuf_.size() >= 8192) {
        fwrite(pkBuf_.data(), 2, pkBuf_.size(), pk_);
        pkBuf_.clear();
    }
    h_.frames += (int64_t)n;
}
int64_t PcmWriter::finish() {
    if (rs_) {
        Buf y(h_.ch);
        rs_->flush(y);
        put(y);
        rs_.reset();
    }
    if (pn_) {
        pkBuf_.push_back(q15(mn_));
        pkBuf_.push_back(q15(mx_));
        pn_ = 0;
    }
    fwrite(pkBuf_.data(), 2, pkBuf_.size(), pk_);
    bool ok = fclose(pk_) == 0;
    pk_ = nullptr;
    ok = fseek(f_, 0, SEEK_SET) == 0 && fwrite(&h_, 64, 1, f_) == 1 && ok;
    ok = fclose(f_) == 0 && ok;
    f_ = nullptr;
    if (!ok) throw std::runtime_error("no space left on device");
    done_ = true;
    return h_.frames;
}
int64_t recoverStore(const std::string& in, const std::string& out) {
    PcmFile f(in, true);
    PcmWriter w(out, f.sr(), f.channels(), f.bits(), f.sourceBits());
    Buf b;
    for (int64_t p = 0; p < f.frames(); p += 65536) {
        f.read(p, (size_t)std::min<int64_t>(65536, f.frames() - p), b);
        w.write(b);
    }
    return w.finish();
}
}  // namespace safi
