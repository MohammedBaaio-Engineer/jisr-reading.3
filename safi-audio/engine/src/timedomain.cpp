#include "timedomain.h"
namespace safi {
static inline float coef(float ms, float sr) { return 1 - std::exp(-1 / (std::max(ms, 0.01f) * 0.001f * sr)); }

// ---------------------------------------------------------------- click repair
ClickRepair::ClickRepair(int sr, int ch, ClickOptions o) : o_(o), sr_(sr), buf_(ch) {
    n_ = std::max(1024, (int)(0.064 * sr)) & ~1;
    ctx_ = n_ / 4;
    hop_ = n_ - 2 * ctx_;
    order_ = sr >= 32000 ? 32 : 18;
}
void ClickRepair::process(const Buf& in, Buf& out) {
    if (!primed_) {
        buf_.appendZeros(ctx_);
        primed_ = true;
    }
    buf_.append(in);
    step(out, false);
}
void ClickRepair::flush(Buf& out) {
    if (!primed_) return;
    size_t real = buf_.size() - ctx_, start = out.size();
    buf_.appendZeros(n_);
    step(out, true);
    out.resize(start + real);
}
void ClickRepair::step(Buf& out, bool) {
    size_t pos = 0;
    while (buf_.size() - pos >= (size_t)n_) {
        for (int c = 0; c < buf_.channels(); c++) block(c, buf_.ch[c].data() + pos, n_, ctx_, ctx_ + hop_);
        out.append(buf_, pos + ctx_, pos + ctx_ + hop_);
        pos += hop_;
    }
    buf_.dropFront(pos);
}
void ClickRepair::block(int, float* x, int n, int from, int to) {
    const int p = order_;
    double e0 = 0;
    for (int i = 0; i < n; i++) e0 += (double)x[i] * x[i];
    if (e0 / n < 1e-10) return;
    std::vector<char> bad(n, 0);
    int nbad = 0;
    if (o_.declip) {
        const float lv = o_.clipLevel * 0.985f;
        for (int i = 1; i < n - 1; i++)
            if (std::fabs(x[i]) >= lv && (std::fabs(x[i - 1]) >= lv || std::fabs(x[i + 1]) >= lv)) bad[i] = 2;
    }
    // Linear prediction (autocorrelation method). Detection uses a stronger white-noise correction: it keeps
    // glottal pulses of band-limited speech from looking like clicks.
    std::vector<double> r(p + 1, 0), a(p + 1, 0), w(n);
    for (int i = 0; i < n; i++) w[i] = x[i] * (0.5 - 0.5 * std::cos(2 * kPi * (i + 0.5) / n));
    for (int k = 0; k <= p; k++)
        for (int i = k; i < n; i++) r[k] += w[i] * w[i - k];
    auto levinson = [&](double wn, std::vector<double>& a) {
        std::vector<double> t;
        std::fill(a.begin(), a.end(), 0.0);
        a[0] = 1;
        double err = r[0] * (1 + wn) + 1e-12;
        for (int m = 1; m <= p; m++) {
            double k = r[m];
            for (int j = 1; j < m; j++) k += a[j] * r[m - j];
            k = -k / err;
            t = a;
            for (int j = 1; j < m; j++) a[j] = t[j] + k * t[m - j];
            a[m] = k;
            err *= 1 - k * k;
            if (err <= 0) return false;
        }
        return true;
    };
    if (o_.click > 0 || o_.crackle > 0) {
        if (!levinson(1e-4, a)) return;
        Vec e(n, 0.f), eb(n, 0.f);  // forward and backward prediction error magnitude
        for (int i = p; i < n; i++) {
            double s = 0;
            for (int j = 0; j <= p; j++) s += a[j] * x[i - j];
            e[i] = (float)std::fabs(s);
        }
        for (int i = 0; i < n - p; i++) {
            double s = 0;
            for (int j = 0; j <= p; j++) s += a[j] * x[i + j];
            eb[i] = (float)std::fabs(s);
        }
        Vec s(e.begin() + p, e.end());
        std::nth_element(s.begin(), s.begin() + s.size() / 2, s.end());
        const float sigma = std::max(s[s.size() / 2] / 0.6745f, 1e-7f);
        const float kc = 15 - 0.08f * o_.click, rc = 0.16f - 0.0012f * o_.click;      // isolated clicks
        const float kk = 26 - 0.14f * o_.crackle, rk = 0.12f - 0.0009f * o_.crackle;  // dense crackle
        const int side = (int)(0.012 * sr_), core = std::max(3, (int)(0.0006 * sr_)),
                  maxLen = std::max(6, (int)(0.0012 * sr_));
        Vec nb;
        auto q = [&](float f) {
            size_t ix = (size_t)(nb.size() * f);
            std::nth_element(nb.begin(), nb.begin() + ix, nb.end());
            return nb[ix] + 1e-7f;
        };
        auto around = [&](const Vec& v, int i, int lo, int hi) {
            nb.clear();
            for (int j = std::max(lo, i - side); j < std::min(hi, i + side); j++)
                if (std::abs(j - i) > core) nb.push_back(v[j]);
        };
        for (int i = std::max(p, from - 40); i < std::min(n - p, to + 40); i++) {
            if (e[i] < 8 * sigma || e[i] < 2e-4f || e[i] < e[i - 1] || e[i] < e[i + 1]) continue;
            // Speech excites the residual every pitch period and in one time direction; a click stands alone in both.
            around(e, i, p, n);
            if (nb.size() < 32) continue;
            const float f97 = q(0.97f), f80 = q(0.80f);
            int m = i;
            for (int j = std::max(0, i - core); j <= std::min(n - p - 1, i + core); j++)
                if (eb[j] > eb[m]) m = j;
            around(eb, m, 0, n - p);
            if (nb.size() < 32) continue;
            const float b97 = q(0.97f), b80 = q(0.80f);
            float amp = 0;
            for (int j = std::max(0, i - core); j <= std::min(n - 1, i + core); j++)
                amp = std::max(amp, std::fabs(x[j]));
            const float d97 = std::min(e[i] / f97, eb[m] / b97), d80 = std::min(e[i] / f80, eb[m] / b80);
            bool hit = (o_.click > 0 && d97 > kc && d80 > 2 * kc && e[i] > rc * amp) ||
                       (o_.crackle > 0 && d80 > kk && e[i] > rk * amp);
            if (!hit) continue;
            if (i >= from && i < to) events_++;
            const float edge = std::max({0.06f * std::min(e[i], eb[m]), 3 * sigma, f80});
            int l = std::min(i, m), h = std::max(i, m);
            for (int j = l; j > i - maxLen && j > p; j--)
                if (e[j] > edge) l = j;
            for (int j = h; j < i + maxLen && j < n - p - 1; j++)
                if (eb[j] > edge) h = j;
            for (int j = std::max(p, l - 1); j <= std::min(n - p - 1, h + 1); j++)
                if (!bad[j]) bad[j] = 1;
            i = h;
        }
    }
    if (std::find_if(bad.begin(), bad.end(), [](char c) { return c != 0; }) == bad.end() || !levinson(1e-5, a)) return;
    // LSAR interpolation, group by group.
    int i = p;
    while (i < n - p) {
        if (!bad[i]) {
            i++;
            continue;
        }
        int g0 = i, g1 = i;
        while (true) {
            int nx = g1 + 1;
            while (nx < n - p && nx <= g1 + p && !bad[nx]) nx++;
            if (nx < n - p && nx <= g1 + p && bad[nx] && nx - g0 < 360)
                g1 = nx;
            else
                break;
        }
        i = g1 + 1;
        if (g1 < from || g0 >= to) continue;
        std::vector<int> u;
        for (int j = g0; j <= g1; j++)
            if (bad[j]) u.push_back(j);
        const int m = (int)u.size();
        if (m == 0 || m > 300) continue;
        std::vector<double> ac(p + 1, 0), A(m * m), b(m, 0);
        for (int k = 0; k <= p; k++)
            for (int j = 0; j + k <= p; j++) ac[k] += a[j] * a[j + k];
        for (int q = 0; q < m; q++)
            for (int s2 = 0; s2 < m; s2++) {
                int d = std::abs(u[q] - u[s2]);
                A[q * m + s2] = d <= p ? ac[d] : 0;
            }
        for (int q = 0; q < m; q++) {
            A[q * m + q] *= 1 + 1e-6;
            for (int d = -p; d <= p; d++) {
                int j = u[q] + d;
                if (j < 0 || j >= n || (j >= g0 && j <= g1 && bad[j])) continue;
                b[q] -= ac[std::abs(d)] * x[j];
            }
        }
        bool ok = true;
        for (int q = 0; q < m && ok; q++)
            for (int s2 = 0; s2 <= q; s2++) {
                double sum = A[q * m + s2];
                for (int k = std::max(0, q - 3 * p); k < s2; k++) sum -= A[q * m + k] * A[s2 * m + k];
                if (q == s2) {
                    if (sum <= 0) {
                        ok = false;
                        break;
                    }
                    A[q * m + q] = std::sqrt(sum);
                } else
                    A[q * m + s2] = sum / A[s2 * m + s2];
            }
        if (!ok) continue;
        for (int q = 0; q < m; q++) {
            double v = b[q];
            for (int k = 0; k < q; k++) v -= A[q * m + k] * b[k];
            b[q] = v / A[q * m + q];
        }
        for (int q = m - 1; q >= 0; q--) {
            double v = b[q];
            for (int k = q + 1; k < m; k++) v -= A[k * m + q] * b[k];
            b[q] = v / A[q * m + q];
        }
        for (int q = 0; q < m; q++) {
            int j = u[q];
            float v = (float)b[q];
            if (!std::isfinite(v)) continue;
            if (bad[j] == 2) {
                float mag = clampv(x[j] > 0 ? v : -v, std::fabs(x[j]), 2.2f * o_.clipLevel);
                v = x[j] > 0 ? mag : -mag;
            } else
                v = clampv(v, -1.5f, 1.5f);
            x[j] = v;
            nbad++;
        }
    }
    repaired_ += nbad;
}

// ---------------------------------------------------------------- plosives / handling
PlosiveControl::PlosiveControl(int sr, int ch, float pl, float hd)
    : sr_(sr), ch_(ch), look_((int)(0.012 * sr)), pl_(pl / 100), hd_(hd / 100), delay_(ch, look_), low_(ch, look_) {
    float fc = 170;
    lp_.assign(ch, Biquad::make(Biquad::LowPass, sr, fc, 0.7071));
    lp2_ = lp_;
    bp_.assign(ch, Biquad::make(Biquad::BandPass, sr, 900, 0.5));
}
void PlosiveControl::push(const Buf& in, size_t i, Buf& out, bool real) {
    float l = 0, m = 0;
    size_t w = pending_ % look_;
    for (int c = 0; c < ch_; c++) {
        float x = real ? in.ch[c][i] : 0, y = lp2_[c].tick(lp_[c].tick(x)), b = bp_[c].tick(x);
        l += y * y;
        m += b * b;
        float dx = delay_.ch[c][w], dl = low_.ch[c][w];
        delay_.ch[c][w] = x;
        low_.ch[c][w] = y;
        if (pending_ >= look_) out.ch[c].push_back(dx + (g_ - 1) * dl);
    }
    eLow_ += (l - eLow_) * coef(6, sr_);
    eMid_ += (m - eMid_) * coef(8, sr_);
    // Reference only follows ordinary voiced bass, never the burst itself.
    if (eLow_ < 6 * eSlow_)
        eSlow_ += (eLow_ - eSlow_) * coef(eLow_ > eSlow_ ? 900 : 2500, sr_);
    else
        eSlow_ += (eLow_ - eSlow_) * coef(6000, sr_);
    float over = powToDb(eLow_ / (eSlow_ + 1e-9f)), vsMid = powToDb(eLow_ / (eMid_ + 1e-9f));
    float gr = 0;
    if (eLow_ > 1e-6f) {
        if (pl_ > 0) gr = std::max(gr, pl_ * 1.1f * std::min(over - 8, vsMid - 3 + 0.f));
        if (hd_ > 0) gr = std::max(gr, hd_ * 1.2f * std::min(over - 4, vsMid - 9));
    }
    float t = dbToLin(-clampv(gr, 0.f, 20.f));
    g_ += (t - g_) * (t < g_ ? coef(4, sr_) : coef(60, sr_));
    pending_++;
}
void PlosiveControl::process(const Buf& in, Buf& out) {
    for (size_t i = 0; i < in.size(); i++) push(in, i, out, true);
}
void PlosiveControl::flush(Buf& out) {
    int64_t have = std::min<int64_t>(pending_, look_);
    if (pending_ < look_) {
        size_t s = out.size();
        int64_t n = pending_;
        for (int i = 0; i < look_; i++) push(out, 0, out, false);
        out.resize(s + n);
        return;
    }
    for (int64_t i = 0; i < have; i++) push(out, 0, out, false);
}

// ---------------------------------------------------------------- de-esser
DeEsser::DeEsser(int sr, int ch, DeEssOptions o, float speechDb)
    : sr_(sr), ch_(ch), look_((int)(0.003 * sr)), amount_(o.amount / 100), delay_(ch) {
    auto add = [&](float hz, float q, float w) {
        if (w <= 0 || hz > sr * 0.42f) return;
        Band b{hz, q, w / 100, {}, {}};
        b.det.assign(ch, Biquad::make(Biquad::BandPass, sr, hz, q));
        b.eq.assign(ch, Biquad());
        b_.push_back(b);
    };
    add(std::min(7200.f, sr * 0.36f), 0.9f, o.s);
    add(3700, 1.3f, o.sh);
    body_.assign(ch, Biquad::make(Biquad::BandPass, sr, 700, 0.5));
    ref_ = speechDb;
}
void DeEsser::process(const Buf& in, Buf& out) {
    if (!primed_) {
        delay_.appendZeros(look_);
        skip_ = look_;
        primed_ = true;
    }
    Buf x = in;
    run(x, out);
}
void DeEsser::flush(Buf& out) {
    if (!primed_) return;
    Buf z(ch_, look_);
    run(z, out);
}
void DeEsser::run(Buf& in, Buf& out) {
    const size_t n = in.size();
    delay_.append(in);
    const float fast = coef(1.2f, sr_), slow = coef(14, sr_), body = coef(25, sr_);
    for (size_t i = 0; i < n; i++) {
        float be = 0;
        for (int c = 0; c < ch_; c++) {
            float y = body_[c].tick(in.ch[c][i]);
            be += y * y;
        }
        bodyEnv_ += (be / ch_ - bodyEnv_) * body;
        for (auto& b : b_) {
            float e = 0;
            for (int c = 0; c < ch_; c++) {
                float y = b.det[c].tick(in.ch[c][i]);
                e += y * y;
            }
            e /= ch_;
            b.env += (e - b.env) * (e > b.env ? fast : slow);
        }
        if (tick_++ % 16 == 0)
            for (auto& b : b_) {
                float lvl = powToDb(b.env), thr = ref_ - 4 - 11 * amount_, hiss = lvl - powToDb(bodyEnv_);
                // Only frames where the sibilant band dominates the vowel band qualify.
                float gate = clampv((hiss + 2) / 6, 0.f, 1.f);
                float gr =
                    clampv((lvl - thr) * 0.75f, 0.f, 4 + 8 * amount_) * b.weight * gate * std::min(1.f, amount_ * 2);
                b.gr += (gr - b.gr) * (gr > b.gr ? 0.35f : 0.05f);
                for (auto& q : b.eq) q.design(Biquad::Peak, sr_, b.hz, b.q * 0.8f, -b.gr);
            }
        for (int c = 0; c < ch_; c++) {
            float y = delay_.ch[c][i];
            for (auto& b : b_) y = b.eq[c].tick(y);
            if (skip_ == 0) out.ch[c].push_back(y);
        }
        if (skip_ > 0) skip_--;  // priming silence
    }
    delay_.dropFront(n);
}

// ---------------------------------------------------------------- consonant lift
ConsonantLift::ConsonantLift(int sr, int ch, float amount, float speechDb, float floorDb)
    : sr_(sr), ch_(ch), maxDb_(0.07f * amount), speech_(speechDb), floor_(floorDb) {
    float f = std::min(3200.f, sr * 0.35f);
    det_.assign(ch, Biquad::make(Biquad::BandPass, sr, f, 0.7));
    eq_.assign(ch, Biquad());
}
void ConsonantLift::process(const Buf& in, Buf& out) {
    const float at = coef(4, sr_), re = coef(35, sr_), f = std::min(3200.f, sr_ * 0.35f);
    for (size_t i = 0; i < in.size(); i++) {
        float e = 0;
        for (int c = 0; c < ch_; c++) {
            float y = det_[c].tick(in.ch[c][i]);
            e += y * y;
        }
        e /= ch_;
        env_ += (e - env_) * (e > env_ ? at : re);
        if (tick_++ % 32 == 0) {
            float l = powToDb(env_), above = clampv((l - (floor_ + 3)) / 8, 0.f, 1.f);
            float t = maxDb_ * above * clampv((speech_ - 6 - l) / 10, 0.f, 1.f);
            g_ += (t - g_) * (t > g_ ? 0.12f : 0.08f);
            for (auto& q : eq_) q.design(Biquad::Peak, sr_, f, 0.7, g_);
        }
        for (int c = 0; c < ch_; c++) out.ch[c].push_back(eq_[c].tick(in.ch[c][i]));
    }
}

// ---------------------------------------------------------------- leveler
Leveler::Leveler(int sr, int ch, float amount, float speechDb, float floorDb)
    : sr_(sr), ch_(ch), blk_(sr / 50), look_(8), amt_(amount / 100), speech_(speechDb), floor_(floorDb), buf_(ch) {}
void Leveler::process(const Buf& in, Buf& out) {
    buf_.append(in);
    run(out, false);
}
void Leveler::flush(Buf& out) { run(out, true); }
void Leveler::run(Buf& out, bool last) {
    size_t pos = 0;
    auto blockPow = [&](size_t s) {
        double e = 0;
        size_t en = std::min(s + blk_, buf_.size());
        for (auto& c : buf_.ch)
            for (size_t i = s; i < en; i++) e += (double)c[i] * c[i];
        return e / std::max<size_t>(1, (en - s) * ch_);
    };
    while (last ? pos < buf_.size() : buf_.size() - pos >= (size_t)blk_ * (look_ + 1)) {
        double e = 0;
        int n = 0;
        for (int j = 0; j <= look_; j++) {
            size_t s = pos + (size_t)j * blk_;
            if (s >= buf_.size()) break;
            e += blockPow(s);
            n++;
        }
        float st = powToDb(e / std::max(n, 1));
        bool speech = st > std::max(floor_ + 9, speech_ - 24);
        if (speech) {
            fast_ = fast_ == 0 ? e / n : fast_ + (e / n - fast_) * 0.05;  // ~400 ms integration
            target_ = clampv((speech_ - powToDb(fast_)) * amt_, -10.f, 10.f);
        }
        float g0 = g_;
        g_ += (target_ - g_) * (speech ? 0.03f : 0.004f);
        size_t en = std::min(pos + (size_t)blk_, buf_.size());
        float a = dbToLin(g0), b = dbToLin(g_);
        for (int c = 0; c < ch_; c++)
            for (size_t i = pos; i < en; i++) out.ch[c].push_back(buf_.ch[c][i] * (a + (b - a) * (i - pos) / blk_));
        pos = en;
    }
    buf_.dropFront(pos);
}

// ---------------------------------------------------------------- compressor
Compressor::Compressor(int sr, int ch, CompOptions o)
    : o_(o), at_(coef(o.attackMs, sr)), re_(coef(o.releaseMs, sr)), ch_(ch), rc_(coef(5, sr)) {}
void Compressor::process(const Buf& in, Buf& out) {
    const float slope = 1 - 1 / std::max(o_.ratio, 1.f), k = std::max(o_.knee, 0.1f);
    for (size_t i = 0; i < in.size(); i++) {
        float e = 0;
        for (int c = 0; c < ch_; c++) e = std::max(e, in.ch[c][i] * in.ch[c][i]);
        rms_ += (e - rms_) * rc_;
        float over = powToDb(rms_) + 3 - o_.threshold, gr = 0;
        if (over > k / 2)
            gr = over * slope;
        else if (over > -k / 2) {
            float t = over + k / 2;
            gr = slope * t * t / (2 * k);
        }
        gr_ += (gr - gr_) * (gr > gr_ ? at_ : re_);
        float g = dbToLin(o_.makeup - gr_);
        for (int c = 0; c < ch_; c++) out.ch[c].push_back(in.ch[c][i] * g);
    }
}

// ---------------------------------------------------------------- true peak
const std::vector<Vec>& TruePeak::phases() {
    static const std::vector<Vec> h = [] {
        std::vector<Vec> r(4, Vec(kTaps));
        for (int p = 0; p < 4; p++) {
            double s = 0;
            for (int k = 0; k < kTaps; k++) {
                double x = k - kTaps / 2 + p / 4.0, w = x / (kTaps / 2.0);
                double v = (std::fabs(x) < 1e-9 ? 1 : std::sin(kPi * x) / (kPi * x)) *
                           (std::fabs(w) >= 1 ? 0 : 0.5 + 0.5 * std::cos(kPi * w));
                r[p][k] = (float)v;
                s += v;
            }
            for (auto& v : r[p]) v = (float)(v / s);
        }
        return r;
    }();
    return h;
}
float TruePeak::at(const float* x) {  // x points at the oldest of kTaps samples
    float m = std::fabs(x[kTaps / 2]);
    if (m < 1e-4f) {
        float q = 0;
        for (int k = 0; k < kTaps; k++) q = std::max(q, std::fabs(x[k]));
        if (q < 1e-4f) return q;
    }
    const auto& h = phases();
    for (int p = 1; p < 4; p++) {
        float a = 0;
        for (int k = 0; k < kTaps; k++) a += h[p][k] * x[k];
        m = std::max(m, std::fabs(a));
    }
    return m;
}
TruePeakLimiter::TruePeakLimiter(int sr, int ch, float ceilingDb, float releaseMs, float pre)
    : ch_(ch),
      look_(std::max(32, (int)(0.004 * sr))),
      ceil_(dbToLin(ceilingDb - 0.05f)),
      rel_(coef(releaseMs, sr)),
      pre_(dbToLin(pre)),
      hist_(ch, Vec(TruePeak::kTaps * 2, 0.f)),
      delay_(ch, 0),
      box_(look_, 1.f),
      boxSum_(look_) {
    skip_ = look_ + TruePeak::kTaps / 2 - 2;
    delay_.appendZeros(skip_);
}
void TruePeakLimiter::run(const Buf& in, Buf& out, bool) {
    const int T = TruePeak::kTaps;
    const size_t n = in.size();
    size_t s0 = delay_.size();
    delay_.append(in);
    if (pre_ != 1)
        for (auto& c : delay_.ch)
            for (size_t i = s0; i < c.size(); i++) c[i] *= pre_;
    for (size_t i = 0; i < n; i++, n_++) {
        float pk = 0;
        const int w = (int)(n_ % T);
        for (int c = 0; c < ch_; c++) {
            float v = delay_.ch[c][s0 + i];
            hist_[c][w] = hist_[c][w + T] = v;
            pk = std::max(pk, TruePeak::at(&hist_[c][w + 1]));
        }
        float t = pk > ceil_ ? ceil_ / pk : 1.f;
        while (!minq_.empty() && minq_.back().second >= t) minq_.pop_back();
        minq_.push_back({n_, t});
        if (minq_.front().first <= n_ - look_) minq_.pop_front();
        float m = minq_.front().second;
        env_ = m < env_ ? m : env_ + (m - env_) * rel_;
        boxSum_ += env_ - box_[boxPos_];
        box_[boxPos_] = env_;
        boxPos_ = (boxPos_ + 1) % look_;
        float g = (float)std::min(1.0, boxSum_ / look_);
        if (skip_ > 0) {
            skip_--;
            continue;
        }
        for (int c = 0; c < ch_; c++) out.ch[c].push_back(delay_.ch[c][i] * g);
    }
    delay_.dropFront(n);
}
void TruePeakLimiter::process(const Buf& in, Buf& out) { run(in, out, false); }
void TruePeakLimiter::flush(Buf& out) {
    if (n_ == 0) return;
    Buf z(ch_, look_ + TruePeak::kTaps / 2 - 2);
    run(z, out, true);
}

// ---------------------------------------------------------------- loudness
LoudnessMeter::LoudnessMeter(int sr, int ch)
    : sr_(sr), ch_(ch), blk_(sr / 10), hist_(ch, Vec(TruePeak::kTaps * 2, 0.f)) {
    // BS.1770 K-weighting expressed through analogue prototypes so that any sample rate is supported.
    auto shelf = [&] {
        double f0 = 1681.974450955533, G = 3.999843853973347, Q = 0.7071752369554196, K = std::tan(kPi * f0 / sr),
               Vh = std::pow(10, G / 20), Vb = std::pow(Vh, 0.4996667741545416), a0 = 1 + K / Q + K * K;
        Biquad b;
        b.b0 = (Vh + Vb * K / Q + K * K) / a0;
        b.b1 = 2 * (K * K - Vh) / a0;
        b.b2 = (Vh - Vb * K / Q + K * K) / a0;
        b.a1 = 2 * (K * K - 1) / a0;
        b.a2 = (1 - K / Q + K * K) / a0;
        return b;
    }();
    auto hp = [&] {
        double f0 = 38.13547087602444, Q = 0.5003270373238773, K = std::tan(kPi * f0 / sr), a0 = 1 + K / Q + K * K;
        Biquad b;
        b.b0 = 1;
        b.b1 = -2;
        b.b2 = 1;
        b.a1 = 2 * (K * K - 1) / a0;
        b.a2 = (1 - K / Q + K * K) / a0;
        return b;
    }();
    f1_.assign(ch, shelf);
    f2_.assign(ch, hp);
}
void LoudnessMeter::add(const Buf& b, size_t from, size_t to) {
    to = std::min(to, b.size());
    const int T = TruePeak::kTaps;
    for (int c = 0; c < ch_; c++)
        for (size_t i = from; i < to; i++) sp_ = std::max(sp_, std::fabs(b.ch[c][i]));
    for (int c = 0; c < ch_; c++) {
        Vec line(hist_[c].begin(), hist_[c].begin() + T);
        line.insert(line.end(), b.ch[c].begin() + from, b.ch[c].begin() + to);
        for (size_t i = 0; i + T <= line.size(); i++)
            if (std::fabs(line[i + T / 2]) > 0.5f * tp_) tp_ = std::max(tp_, TruePeak::at(&line[i]));
        std::copy(line.end() - T, line.end(), hist_[c].begin());
    }
    for (size_t i = from; i < to; i++) {
        for (int c = 0; c < ch_; c++) {
            double y = f2_[c].tick(f1_[c].tick(b.ch[c][i]));
            acc_ += y * y;
        }
        if (++fill_ == blk_) {
            last_.push_back(acc_ / blk_);
            acc_ = 0;
            fill_ = 0;
            if (last_.size() == 4) {
                z_.push_back((last_[0] + last_[1] + last_[2] + last_[3]) / 4);
                last_.pop_front();
            }
        }
    }
}
float LoudnessMeter::integrated() const {
    auto L = [](double z) { return -0.691 + 10 * std::log10(std::max(z, 1e-20)); };
    std::vector<double> z = z_;
    if (z.empty()) {
        double s = acc_;
        int n = fill_;
        for (double d : last_) {
            s += d * blk_;
            n += blk_;
        }
        if (n) z.push_back(s / n);
    }
    double s = 0;
    int n = 0;
    for (double v : z)
        if (L(v) > -70) {
            s += v;
            n++;
        }
    if (!n) return -70;
    double th = L(s / n) - 10;
    s = 0;
    n = 0;
    for (double v : z)
        if (L(v) > -70 && L(v) > th) {
            s += v;
            n++;
        }
    return n ? (float)L(s / n) : -70;
}
}  // namespace safi
