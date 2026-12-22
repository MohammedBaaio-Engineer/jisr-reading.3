#pragma once
#include "common.h"
namespace safi {
/** RBJ biquad, transposed direct form II, double precision state. */
struct Biquad {
    double b0 = 1, b1 = 0, b2 = 0, a1 = 0, a2 = 0, z1 = 0, z2 = 0;
    enum Type { Peak = 0, LowShelf, HighShelf, HighPass, LowPass, Notch, BandPass };
    static Biquad make(Type t, double sr, double f, double q, double gainDb = 0) {
        Biquad r;
        r.design(t, sr, f, q, gainDb);
        return r;
    }
    void design(Type t, double sr, double f, double q, double gainDb = 0) {
        f = clampv(f, 5.0, sr * 0.49);
        q = std::max(q, 0.05);
        double A = std::pow(10.0, gainDb / 40), w = 2 * kPi * f / sr, c = std::cos(w), s = std::sin(w),
               al = s / (2 * q);
        double B0 = 1, B1 = 0, B2 = 0, A0 = 1, A1 = 0, A2 = 0, sq = 2 * std::sqrt(A) * al;
        switch (t) {
            case Peak:
                B0 = 1 + al * A;
                B1 = -2 * c;
                B2 = 1 - al * A;
                A0 = 1 + al / A;
                A1 = -2 * c;
                A2 = 1 - al / A;
                break;
            case LowShelf:
                B0 = A * ((A + 1) - (A - 1) * c + sq);
                B1 = 2 * A * ((A - 1) - (A + 1) * c);
                B2 = A * ((A + 1) - (A - 1) * c - sq);
                A0 = (A + 1) + (A - 1) * c + sq;
                A1 = -2 * ((A - 1) + (A + 1) * c);
                A2 = (A + 1) + (A - 1) * c - sq;
                break;
            case HighShelf:
                B0 = A * ((A + 1) + (A - 1) * c + sq);
                B1 = -2 * A * ((A - 1) + (A + 1) * c);
                B2 = A * ((A + 1) + (A - 1) * c - sq);
                A0 = (A + 1) - (A - 1) * c + sq;
                A1 = 2 * ((A - 1) - (A + 1) * c);
                A2 = (A + 1) - (A - 1) * c - sq;
                break;
            case HighPass:
                B0 = (1 + c) / 2;
                B1 = -(1 + c);
                B2 = B0;
                A0 = 1 + al;
                A1 = -2 * c;
                A2 = 1 - al;
                break;
            case LowPass:
                B0 = (1 - c) / 2;
                B1 = 1 - c;
                B2 = B0;
                A0 = 1 + al;
                A1 = -2 * c;
                A2 = 1 - al;
                break;
            case Notch:
                B0 = 1;
                B1 = -2 * c;
                B2 = 1;
                A0 = 1 + al;
                A1 = -2 * c;
                A2 = 1 - al;
                break;
            case BandPass:
                B0 = al;
                B1 = 0;
                B2 = -al;
                A0 = 1 + al;
                A1 = -2 * c;
                A2 = 1 - al;
                break;
        }
        b0 = B0 / A0;
        b1 = B1 / A0;
        b2 = B2 / A0;
        a1 = A1 / A0;
        a2 = A2 / A0;
    }
    inline float tick(float x) {
        double y = b0 * x + z1;
        z1 = b1 * x - a1 * y + z2;
        z2 = b2 * x - a2 * y;
        return (float)y;
    }
    double magDb(double sr, double f) const {
        std::complex<double> z = std::polar(1.0, -2 * kPi * f / sr), n = b0 + z * (b1 + z * b2),
                             d = 1.0 + z * (a1 + z * a2);
        return 20 * std::log10(std::max(std::abs(n) / std::abs(d), 1e-9));
    }
};

/** Chain of biquads applied identically to every channel, no latency. */
class BiquadBank : public Module {
public:
    BiquadBank(int channels, std::vector<Biquad> f) : f_(channels, std::move(f)) {}
    void process(const Buf& in, Buf& out) override {
        size_t base = out.size();
        out.append(in);
        for (int c = 0; c < out.channels(); c++) {
            float* p = out.ch[c].data() + base;
            for (auto& bq : f_[c])
                for (size_t i = 0; i < in.size(); i++) p[i] = bq.tick(p[i]);
        }
    }

private:
    std::vector<std::vector<Biquad>> f_;
};

/** Streaming Kaiser-windowed sinc sample rate converter. Emits exactly round(n * dst / src) samples. */
class Resampler {
public:
    Resampler(int src, int dst, int channels);
    void process(const Buf& in, Buf& out);
    void flush(Buf& out);
    static int64_t outLength(int64_t n, int src, int dst) { return (n * dst + src / 2) / src; }

private:
    void run(Buf& out, bool end);
    int src_, dst_, L_, M_, half_, taps_;
    std::vector<Vec> phase_;
    Buf hist_;
    int64_t histStart_, inCount_ = 0, outCount_ = 0;
};
}  // namespace safi
