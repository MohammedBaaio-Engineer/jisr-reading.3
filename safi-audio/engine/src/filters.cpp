#include "filters.h"
#include <numeric>
#include <sstream>
#include <locale>
namespace safi {
Params Params::parse(const std::string& s) {
    Params p;
    size_t i = 0;
    while (i < s.size()) {
        size_t e = s.find(';', i);
        if (e == std::string::npos) e = s.size();
        size_t q = s.find('=', i);
        if (q != std::string::npos && q < e) {
            std::istringstream is(s.substr(q + 1, e - q - 1));
            is.imbue(std::locale::classic());
            float x;
            if (is >> x && std::isfinite(x)) p.v[s.substr(i, q - i)] = x;
        }
        i = e + 1;
    }
    return p;
}
std::string Params::str() const {
    std::ostringstream o;
    o.imbue(std::locale::classic());
    for (auto& k : v) o << k.first << '=' << k.second << ';';
    return o.str();
}
static double bessel0(double x) {
    double s = 1, t = 1;
    for (int k = 1; k < 60; k++) {
        t *= (x / (2 * k)) * (x / (2 * k));
        s += t;
        if (t < 1e-14 * s) break;
    }
    return s;
}
Resampler::Resampler(int src, int dst, int channels) : src_(src), dst_(dst), hist_(channels) {
    int g = std::gcd(src, dst);
    L_ = dst / g;
    M_ = src / g;
    double cut = std::min(1.0, (double)dst / src) * 0.955;
    half_ = (int)std::ceil(48 / std::min(1.0, (double)dst / src));
    taps_ = 2 * half_;
    int phases = std::min(L_, 2048);
    phase_.assign(phases + 1, Vec(taps_));
    const double beta = 10.5, i0 = bessel0(beta);
    for (int p = 0; p <= phases; p++) {
        double frac = (double)p / phases, sum = 0;
        std::vector<double> t(taps_);
        for (int k = 0; k < taps_; k++) {
            double x = (k - half_ + 1) - frac, w = x / half_;
            double win = std::abs(w) >= 1 ? 0 : bessel0(beta * std::sqrt(1 - w * w)) / i0;
            double a = kPi * x * cut;
            t[k] = (std::abs(a) < 1e-9 ? 1.0 : std::sin(a) / a) * cut * win;
            sum += t[k];
        }
        for (int k = 0; k < taps_; k++) phase_[p][k] = (float)(t[k] / sum);
    }
    hist_.appendZeros(taps_);
    histStart_ = -taps_;
}
void Resampler::process(const Buf& in, Buf& out) {
    hist_.append(in);
    inCount_ += (int64_t)in.size();
    run(out, false);
}
void Resampler::flush(Buf& out) {
    hist_.appendZeros(taps_ + M_ / L_ + 2);
    run(out, true);
}
void Resampler::run(Buf& out, bool end) {
    const int64_t limit = end ? outLength(inCount_, src_, dst_) : INT64_MAX, avail = histStart_ + (int64_t)hist_.size();
    const int phases = (int)phase_.size() - 1;
    Vec mix(taps_);
    while (outCount_ < limit) {
        int64_t num = outCount_ * M_, ip = num / L_, rem = num % L_;
        int64_t first = ip - half_ + 1;
        if (first + taps_ > avail) break;
        const float* h;
        if (L_ == phases)
            h = phase_[rem].data();
        else {
            double pos = (double)rem / L_ * phases;
            int p = (int)pos;
            float f = (float)(pos - p);
            for (int k = 0; k < taps_; k++) mix[k] = phase_[p][k] + f * (phase_[p + 1][k] - phase_[p][k]);
            h = mix.data();
        }
        for (int c = 0; c < hist_.channels(); c++) {
            const float* x = hist_.ch[c].data() + (first - histStart_);
            float a = 0;
            for (int k = 0; k < taps_; k++) a += x[k] * h[k];
            out.ch[c].push_back(a);
        }
        outCount_++;
    }
    int64_t keep = outCount_ * M_ / L_ - half_, drop = keep - histStart_;
    if (drop > 0) {
        drop = std::min<int64_t>(drop, hist_.size());
        hist_.dropFront((size_t)drop);
        histStart_ += drop;
    }
}
}  // namespace safi
