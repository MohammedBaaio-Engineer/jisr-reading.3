#include "spectral.h"
namespace safi {
static float expint(float x) {  // E1
    x = std::max(x, 1e-6f);
    if (x < 1)
        return -std::log(x) - 0.57721566f +
               x * (0.99999193f + x * (-0.24991055f + x * (0.05519968f + x * (-0.00976004f + x * 0.00107857f))));
    float n = x * x + 2.334733f * x + 0.250621f, d = x * x + 3.330657f * x + 1.681534f;
    return std::exp(-x) / x * n / d;
}
static float bump(float hz, float lo, float hi, float oct) {  // 1 inside [lo,hi], log-frequency cosine skirts
    if (hz <= 0) return lo <= 0 ? 1.f : 0.f;
    float d = hz < lo ? std::log2(lo / hz) : hz > hi ? std::log2(hz / hi) : 0;
    return d >= oct ? 0.f : 0.5f + 0.5f * std::cos((float)kPi * d / oct);
}
float DenoiseOptions::maxDepthDb(float hz) const {
    float d = 0.24f * amount;
    d += 0.10f * hiss * bump(hz, 4500, 1e6, 1.0f);
    d += 0.10f * fan * bump(hz, 0, 500, 1.0f);
    d += 0.10f * ac * bump(hz, 120, 1600, 1.0f);
    d += 0.08f * statics * bump(hz, 1500, 14000, 1.0f);
    d += 0.05f * env;
    return std::min(d, 32.0f);
}

SpectralDenoiser::SpectralDenoiser(int sr, int ch, const Vec& ref, DenoiseOptions o)
    : StftModule(sr, ch),
      o_(o),
      ref_(ref),
      pbar_(bins_, 0.f),
      prevAmp_(bins_, 0.f),
      gmin_(bins_),
      over_(bins_),
      gain_(bins_),
      prevPw_(bins_, 0.f),
      tone_(bins_, 0.f) {
    if ((int)ref_.size() != bins_) ref_.assign(bins_, 1e-9f * n_);
    for (auto& r : ref_) r = std::max(r, 1e-11f * n_);
    lam_ = ref_;
    smooth_ = ref_;
    curMin_.assign(bins_, 1e30f);
    localMin_ = ref_;
    subMin_.assign(kSub, ref_);
    subLen_ = std::max(4, (int)(3.2f * sr / hop_ / kSub));
    for (int k = 0; k < bins_; k++) {
        float d = o_.maxDepthDb(k * binHz_);
        gmin_[k] = dbToLin(-d);
        over_[k] = 1.0f + 0.5f * clampv((d - 8) / 16, 0.f, 1.f);
        float m = 0;
        int c = 0;
        for (int j = std::max(0, k - 12); j <= std::min(bins_ - 1, k + 12); j++) {
            m += std::log(ref_[j]);
            c++;
        }
        tone_[k] =
            std::log(ref_[k]) - m / c > 1.6f ? 1.f : 0.f;  // stationary tonal line (fan blades, compressor whine)
    }
}
void SpectralDenoiser::onFrame(Frame& f) {
    Item it{f, Vec(bins_, 0.f)};
    for (auto& c : f)
        for (int k = 0; k < bins_; k++) it.pw[k] += std::norm(c[k]);
    q_.push_back(std::move(it));
    if ((int)q_.size() > kAhead) step(false);
}
void SpectralDenoiser::onEnd() {
    while (!q_.empty()) step(true);
}
void SpectralDenoiser::step(bool) {
    Item& cur = q_.front();
    const Vec& n1 = q_[std::min<size_t>(1, q_.size() - 1)].pw;
    const Vec& n2 = q_[std::min<size_t>(2, q_.size() - 1)].pw;
    // Noise tracking (speech-presence weighted).
    const float env = o_.env / 100, a = o_.lockProfile ? 0.97f : 0.93f - 0.13f * env;
    const float hi = o_.lockProfile ? 2.0f : dbToLin(2 * (6 + 8 * env)), lo = o_.lockProfile ? 0.6f : 0.12f;
    const float xiN = 31.6f;
    Vec gam(bins_), loc(bins_);
    for (int k = 0; k < bins_; k++) {
        smooth_[k] += 0.12f * (cur.pw[k] - smooth_[k]);
        curMin_[k] = std::min(curMin_[k], smooth_[k]);
    }
    if (++subPos_ >= subLen_) {
        subPos_ = 0;
        subMin_[subIdx_] = curMin_;
        subIdx_ = (subIdx_ + 1) % kSub;
        std::fill(curMin_.begin(), curMin_.end(), 1e30f);
        for (int k = 0; k < bins_; k++) {
            float m = 1e30f;
            for (auto& s : subMin_) m = std::min(m, s[k]);
            localMin_[k] = 1.9f * m;
        }
    }
    for (int k = 0; k < bins_; k++) {
        float g = cur.pw[k] / lam_[k];
        float p = 1 / (1 + (1 + xiN) * std::exp(-std::min(g * xiN / (1 + xiN), 60.f)));
        pbar_[k] = 0.9f * pbar_[k] + 0.1f * p;
        if (pbar_[k] > 0.99f) p = std::min(p, 0.99f);
        float nn = p * lam_[k] + (1 - p) * cur.pw[k];
        lam_[k] = clampv(a * lam_[k] + (1 - a) * nn, ref_[k] * lo, ref_[k] * hi);
        if (!o_.lockProfile && localMin_[k] > ref_[k] * hi) lam_[k] = std::max(lam_[k], localMin_[k]);
        gam[k] = std::min((0.2f * prevPw_[k] + 0.4f * cur.pw[k] + 0.25f * n1[k] + 0.15f * n2[k]) / lam_[k], 1e4f);
    }
    double s = 0;
    const int R = 2;
    for (int k = -R; k < bins_; k++) {  // local frequency average of the smoothed a-posteriori SNR
        if (k + R < bins_) s += gam[k + R];
        if (k - R - 1 >= 0) s -= gam[k - R - 1];
        if (k >= 0) loc[k] = (float)(s / (std::min(bins_ - 1, k + R) - std::max(0, k - R) + 1));
    }
    const float xiS = 6.3f;
    for (int k = 0; k < bins_; k++) {
        float lam = lam_[k] * over_[k] * (tone_[k] > 0 ? 1.0f + 0.01f * o_.fan : 1.0f);
        float post = cur.pw[k] / lam, inst = std::max(post - 1, 0.f),
              next = std::max((n1[k] + n2[k]) * 0.5f / lam - 1, 0.f);
        float xi = 0.96f * prevAmp_[k] / lam + 0.04f * inst;
        xi = std::max(xi, 0.35f * std::min(inst, next));  // open fast on real onsets (consonants)
        xi = std::max(xi, 0.003f);
        float v = std::min(xi / (1 + xi) * post, 60.f);
        float g = std::min(xi / (1 + xi) * std::exp(0.5f * expint(v)), 1.f);
        // Speech presence from a smoothed neighbourhood: isolated noise peaks do not open the gate.
        float t = std::max(loc[k], 0.0f) * xiS / (1 + xiS) * 2.2f;
        float p = 1 / (1 + (1 + xiS) * 1.5f * std::exp(-std::min(std::max(t - 2.2f, 0.f), 60.f)));
        float gt = std::exp(p * std::log(std::max(g, gmin_[k])) + (1 - p) * std::log(gmin_[k]));
        gain_[k] = std::max(gt, gmin_[k]);
        prevAmp_[k] = g * g * cur.pw[k];
    }
    prevPw_ = cur.pw;
    for (auto& c : cur.f)
        for (int k = 0; k < bins_; k++) c[k] *= gain_[k];
    emit(cur.f);
    q_.pop_front();
}

LateReverb::LateReverb(int sr, int ch, const Vec& ref, ReverbOptions o)
    : StftModule(sr, ch), o_(o), ref_(ref), sm_(bins_, 0.f), late_(bins_, 0.f), g_(bins_, 1.f), clr_(bins_, 0.f) {
    delay_ = std::max(2, (int)std::lround(0.05 * sr / hop_));
    if ((int)ref_.size() != bins_) ref_.assign(bins_, 1e-9f * n_);
}
void LateReverb::onFrame(Frame& f) {
    Vec pw(bins_, 0.f);
    for (auto& c : f)
        for (int k = 0; k < bins_; k++) pw[k] += std::norm(c[k]);
    for (int k = 0; k < bins_; k++) sm_[k] = 0.35f * sm_[k] + 0.65f * pw[k];
    hist_.push_back(sm_);
    const float hopT = (float)hop_ / sr_, delta = 6.9078f / clampv(o_.t60, 0.15f, 2.5f);
    const float dec = std::exp(-2 * delta * hopT), decD = std::exp(-2 * delta * hopT * delay_);
    const bool haveOld = (int)hist_.size() > delay_;
    const float amt = o_.reverb / 100, floorG = dbToLin(-(3 + 13 * amt));
    float eIn = 0, eNoise = 0;
    int b0 = (int)(150 / binHz_), b1 = std::min(bins_ - 1, (int)(4000 / binHz_));
    for (int k = b0; k <= b1; k++) {
        eIn += pw[k];
        eNoise += ref_[k];
    }
    float act = eIn > 6 * eNoise + 1e-9f ? 1.f : 0.f;
    voice_ += (act - voice_) * (act > voice_ ? 0.5f : 0.06f);
    for (int k = 0; k < bins_; k++) {
        // Recursive late energy: diffuse tail excited by the delayed signal.
        float src = haveOld ? hist_.front()[k] : 0.f;
        late_[k] = std::max(dec * late_[k], (0.4f + 0.6f * amt) * decD * src);
        float g = 1;
        if (amt > 0) {
            float r = late_[k] / (pw[k] + 1e-20f);
            g = std::max(1 - (0.6f + 0.5f * amt) * std::sqrt(r), floorG);
        }
        g_[k] += (g - g_[k]) * (g > g_[k] ? 0.75f : 0.4f);
    }
    if (haveOld) hist_.pop_front();
    const float focus = o_.focus / 100, clar = o_.clarity / 100;
    for (int k = 0; k < bins_; k++) {
        float hz = k * binHz_, g = g_[k];
        if (k > 0 && k < bins_ - 1) g = 0.25f * g_[k - 1] + 0.5f * g + 0.25f * g_[k + 1];
        if (focus > 0) {
            float out = 0;
            if (hz < 110)
                out = std::min(1.f, std::log2(110 / std::max(hz, 20.f)));
            else if (hz > 9000)
                out = std::min(1.f, std::log2(hz / 9000));
            g *= dbToLin(-focus * (9 * out * (1 - 0.5f * voice_) + 7 * (1 - voice_)));
        }
        if (clar > 0 && hz > 900 && hz < 7000) {
            float on =
                clampv(std::log2((pw[k] + 1e-20f) / (late_[k] * 3 + ref_[k] * 4 + 1e-20f)) / 4, 0.f, 1.f) * voice_;
            clr_[k] += (on - clr_[k]) * 0.5f;
            g *= dbToLin(5 * clar * clr_[k]);
        }
        for (auto& c : f) c[k] *= g;
    }
    emit(f);
}

WpeEcho::WpeEcho(int sr, int ch, float amount) : StftModule(sr, ch), amount_(clampv(amount / 100, 0.f, 1.f)) {
    maxBin_ = std::min(bins_ - 1, (int)(8000 / binHz_));
    float fps = (float)sr / hop_;
    chunk_ = (int)(8 * fps);
    ctx_ = 24;
    fade_ = (int)(0.5f * fps);
}
void WpeEcho::onFrame(Frame& f) {
    x_.push_back(f);
    if ((int)x_.size() >= have_ + chunk_ + fade_) solve(false);
}
void WpeEcho::onEnd() {
    if ((int)x_.size() > have_) solve(true);
}
void WpeEcho::solve(bool last) {
    const int T = (int)x_.size(), D = 4, K = 16;
    std::vector<Frame> y(x_.begin() + have_, x_.end());
    using C = std::complex<double>;
    std::vector<C> A(K * K), rhs(K), w(K);
    for (int c = 0; c < ch_ && T - have_ > 60; c++)
        for (int k = 1; k <= maxBin_; k++) {
            std::vector<cpx> s(T);
            Vec var(T);
            double mean = 0;
            for (int t = 0; t < T; t++) {
                s[t] = x_[t][c][k];
                mean += std::norm(s[t]);
            }
            mean = mean / T + 1e-14;
            std::vector<cpx> d = s;
            for (int iter = 0; iter < 2; iter++) {
                for (int t = 0; t < T; t++) {
                    double p = 0;
                    int n = 0;
                    for (int j = std::max(0, t - 1); j <= std::min(T - 1, t + 1); j++) {
                        p += std::norm(d[j]);
                        n++;
                    }
                    var[t] = (float)std::max(p / n, 1e-3 * mean);
                }
                std::fill(A.begin(), A.end(), C(0));
                std::fill(rhs.begin(), rhs.end(), C(0));
                for (int t = D + K - 1; t < T; t++) {
                    const double iv = 1.0 / var[t];
                    for (int i = 0; i < K; i++) {
                        C xi = C(s[t - D - i]) * iv;
                        rhs[i] += std::conj(xi) * C(s[t]);
                        for (int j = i; j < K; j++) A[i * K + j] += std::conj(xi) * C(s[t - D - j]);
                    }
                }
                double tr = 0;
                for (int i = 0; i < K; i++) tr += A[i * K + i].real();
                for (int i = 0; i < K; i++) {
                    A[i * K + i] += 1e-3 * tr / K + 1e-12;
                    for (int j = 0; j < i; j++) A[i * K + j] = std::conj(A[j * K + i]);
                }
                // Cholesky A = L L^H
                bool ok = true;
                for (int i = 0; i < K && ok; i++)
                    for (int j = 0; j <= i; j++) {
                        C sum = A[i * K + j];
                        for (int m = 0; m < j; m++) sum -= A[i * K + m] * std::conj(A[j * K + m]);
                        if (i == j) {
                            if (sum.real() <= 0) {
                                ok = false;
                                break;
                            }
                            A[i * K + i] = std::sqrt(sum.real());
                        } else
                            A[i * K + j] = sum / A[j * K + j].real();
                    }
                if (!ok) break;
                for (int i = 0; i < K; i++) {
                    C v = rhs[i];
                    for (int m = 0; m < i; m++) v -= A[i * K + m] * w[m];
                    w[i] = v / A[i * K + i].real();
                }
                for (int i = K - 1; i >= 0; i--) {
                    C v = w[i];
                    for (int m = i + 1; m < K; m++) v -= std::conj(A[m * K + i]) * w[m];
                    w[i] = v / A[i * K + i].real();
                }
                for (int t = 0; t < T; t++) {
                    C p = 0;
                    for (int i = 0; i < K && t - D - i >= 0; i++) p += w[i] * C(s[t - D - i]);
                    d[t] = s[t] - cpx((float)p.real(), (float)p.imag());
                }
            }
            for (int t = have_; t < T; t++) {
                cpx v = s[t] + amount_ * (d[t] - s[t]);
                float a = std::abs(s[t]), b = std::abs(v);
                if (b > a * 1.05f) v *= a * 1.05f / b;  // prediction may only remove energy
                y[t - have_][c][k] = v;
            }
        }
    for (size_t i = 0; i < tail_.size() && i < y.size(); i++) {
        float g = (i + 0.5f) / tail_.size();
        for (int c = 0; c < ch_; c++)
            for (int k = 0; k < bins_; k++) y[i][c][k] = g * y[i][c][k] + (1 - g) * tail_[i][c][k];
    }
    int out = last ? (int)y.size() : (int)y.size() - fade_;
    for (int i = 0; i < out; i++) emit(y[i]);
    tail_.assign(y.begin() + out, y.end());
    if (last) {
        x_.clear();
        have_ = 0;
        tail_.clear();
        return;
    }
    int keepFrom = std::max(0, have_ + out - ctx_);
    x_.erase(x_.begin(), x_.begin() + keepFrom);
    have_ = have_ + out - keepFrom;
}

BreathModule::BreathModule(int sr, int ch, BreathOptions o) : StftModule(sr, ch, stftSize(sr) / 2), o_(o) {}
void BreathModule::onFrame(Frame& f) {
    Item it;
    it.f = f;
    double tot = 1e-20, low = 1e-20, hf = 1e-20, cen = 0, lg = 0, li = 1e-20;
    int n = 0;
    for (int k = 1; k < bins_; k++) {
        double p = 0;
        for (auto& c : f) p += std::norm(c[k]);
        float hz = k * binHz_;
        tot += p;
        cen += p * hz;
        if (hz < 450) low += p;
        if (hz > 4500) hf += p;
        if (hz > 500 && hz < 6000) {
            lg += std::log(p + 1e-20);
            li += p;
            n++;
        }
    }
    // Same dBFS convention as the analysis stage: windowed mean square per channel.
    const double norm = 2.0 / ((double)n_ * n_ * 0.5) / ch_;
    it.db = powToDb(tot * norm);
    it.low = powToDb(low / tot);
    it.hf = powToDb(hf / tot);
    it.centroid = (float)(cen / tot);
    it.flat = (float)(std::exp(lg / std::max(n, 1)) / (li / std::max(n, 1)));
    float below = o_.speechDb - it.db;
    it.breathy = below > 9 && it.db > o_.floorDb + 7 && it.flat > 0.22f && it.centroid > 500 && it.centroid < 4800 &&
                 it.low < -4 && it.hf < -3;
    q_.push_back(std::move(it));
    if ((int)q_.size() > cur_ + kSide) step(false);
}
void BreathModule::onEnd() {
    while (cur_ < (int)q_.size()) step(true);
}
void BreathModule::step(bool) {
    Item& it = q_[cur_];
    // Breaths last well over 130 ms; unvoiced consonants (س ش ف ح) do not, and are never touched.
    int run = 0;
    if (it.breathy) {
        run = 1;
        for (int i = cur_ - 1; i >= 0 && q_[i].breathy; i--) run++;
        for (int i = cur_ + 1; i < (int)q_.size() && q_[i].breathy; i++) run++;
    }
    const float needed = 0.16f * sr_ / hop_;
    float target = run >= needed ? -0.14f * o_.breath : 0.f;
    // Mouth clicks: short burst far below speech level, standing out from a quiet neighbourhood.
    float sens = std::max(o_.mouth, o_.lips) / 100;
    if (sens > 0) {
        const int near = std::max(2, (int)(0.022f * sr_ / hop_)), far = std::min<int>(kSide, (int)(0.07f * sr_ / hop_));
        float side = -200;
        int cnt = 0;
        for (int d = near; d <= far; d++) {
            if (cur_ - d >= 0) {
                side = std::max(side, q_[cur_ - d].db);
                cnt++;
            }
            if (cur_ + d < (int)q_.size()) {
                side = std::max(side, q_[cur_ + d].db);
                cnt++;
            }
        }
        bool lip = it.centroid < 2500, wanted = lip ? o_.lips > 0 : o_.mouth > 0;
        float below = o_.speechDb - it.db;
        if (cnt > 4 && wanted && below > 22 - 6 * sens && it.db - side > 9 - 4 * sens && side < o_.speechDb - 26)
            target = std::min(target, -std::min(it.db - side, 18.f) * (lip ? o_.lips : o_.mouth) / 100);
    }
    g_ += (target - g_) * (target < g_ ? 0.6f : 0.45f);
    float g = dbToLin(g_);
    Frame out = it.f;
    for (auto& c : out)
        for (auto& v : c) v *= g;
    emit(out);
    if (cur_ >= kSide)
        q_.pop_front();
    else
        cur_++;
}
}  // namespace safi
