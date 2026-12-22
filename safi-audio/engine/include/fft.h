#pragma once
#include "common.h"
namespace safi {
/** Real FFT for even sizes whose half factors into 2, 3 and 5. forward is unnormalised; inverse(forward(x)) == x. */
class RealFft {
public:
    explicit RealFft(int n);
    int size() const { return n_; }
    int bins() const { return n_ / 2 + 1; }
    void forward(const float* in, cpx* out);
    void inverse(const cpx* in, float* out);

private:
    void cfft(cpx* x, bool inv);
    int n_, h_;
    std::vector<int> factors_;
    std::vector<cpx> tw_, rtw_, work_, buf_;
};
}  // namespace safi
