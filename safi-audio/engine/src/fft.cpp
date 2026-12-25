#include "fft.h"
namespace safi {
RealFft::RealFft(int n) : n_(n), h_(n / 2), tw_(n / 2), rtw_(n / 2 + 1), work_(n / 2), buf_(n / 2) {
    if (n < 4 || n % 2) throw std::invalid_argument("fft size");
    int m = h_;
    for (int f : {4, 2, 3, 5})
        while (m % f == 0) {
            factors_.push_back(f);
            m /= f;
        }
    if (m != 1) throw std::invalid_argument("fft size");
    for (int i = 0; i < h_; i++) {
        double a = -2 * kPi * i / h_;
        tw_[i] = cpx((float)std::cos(a), (float)std::sin(a));
    }
    for (int i = 0; i <= h_; i++) {
        double a = -2 * kPi * i / n_;
        rtw_[i] = cpx((float)std::cos(a), (float)std::sin(a));
    }
}
static inline cpx mul(cpx a, cpx b) {
    return cpx(a.real() * b.real() - a.imag() * b.imag(), a.real() * b.imag() + a.imag() * b.real());
}
// Stockham autosort, decimation in frequency.
void RealFft::cfft(cpx* x, bool inv) {
    cpx* a = x;
    cpx* b = work_.data();
    int len = h_, s = 1;
    const float sg = inv ? 1.0f : -1.0f;
    auto tw = [&](int i) {
        cpx w = tw_[i];
        return inv ? std::conj(w) : w;
    };
    for (int r : factors_) {
        int m = len / r;
        for (int p = 0; p < m; p++) {
            cpx w[5];
            for (int k = 1; k < r; k++) w[k] = tw(p * k * s);  // always below h_
            const cpx* __restrict in = a + s * p;
            cpx* __restrict out = b + s * r * p;
            const int st = s * m;
            if (r == 2) {
                for (int q = 0; q < s; q++) {
                    cpx u = in[q], v = in[q + st];
                    out[q] = u + v;
                    out[q + s] = mul(u - v, w[1]);
                }
            } else if (r == 4) {
                for (int q = 0; q < s; q++) {
                    cpx u = in[q], v = in[q + st], c = in[q + 2 * st], d = in[q + 3 * st];
                    cpx s0 = u + c, d0 = u - c, s1 = v + d, d1 = v - d;
                    cpx j(-sg * d1.imag(), sg * d1.real());
                    out[q] = s0 + s1;
                    out[q + s] = mul(d0 + j, w[1]);
                    out[q + 2 * s] = mul(s0 - s1, w[2]);
                    out[q + 3 * s] = mul(d0 - j, w[3]);
                }
            } else {
                cpx root[5];
                for (int k = 0; k < r; k++) root[k] = tw(k * (h_ / r));
                for (int q = 0; q < s; q++)
                    for (int k = 0; k < r; k++) {
                        cpx acc = in[q];
                        for (int j = 1; j < r; j++) acc += mul(in[q + j * st], root[j * k % r]);
                        out[q + k * s] = k ? mul(acc, w[k]) : acc;
                    }
            }
        }
        std::swap(a, b);
        len = m;
        s *= r;
    }
    if (a != x) std::copy(a, a + h_, x);
}
void RealFft::forward(const float* in, cpx* out) {
    for (int i = 0; i < h_; i++) buf_[i] = cpx(in[2 * i], in[2 * i + 1]);
    cfft(buf_.data(), false);
    const cpx *z = buf_.data(), *w = rtw_.data();
    auto bin = [&](int k, cpx zk, cpx zc) {
        cpx e = 0.5f * (zk + zc), d = 0.5f * (zk - zc);
        out[k] = e + mul(w[k], cpx(d.imag(), -d.real()));
    };
    bin(0, z[0], std::conj(z[0]));
    for (int k = 1; k < h_; k++) bin(k, z[k], std::conj(z[h_ - k]));
    bin(h_, z[0], std::conj(z[0]));
}
void RealFft::inverse(const cpx* in, float* out) {
    for (int k = 0; k < h_; k++) {
        cpx a = in[k], b = std::conj(in[h_ - k]);
        if (k == 0) {
            a = cpx(in[0].real(), 0);
            b = cpx(in[h_].real(), 0);
        }
        cpx e = 0.5f * (a + b), o = mul(0.5f * (a - b), std::conj(rtw_[k]));
        buf_[k] = e + cpx(-o.imag(), o.real());
    }
    cfft(buf_.data(), true);
    const float g = 1.0f / h_;
    for (int i = 0; i < h_; i++) {
        out[2 * i] = buf_[i].real() * g;
        out[2 * i + 1] = buf_[i].imag() * g;
    }
}
}  // namespace safi
