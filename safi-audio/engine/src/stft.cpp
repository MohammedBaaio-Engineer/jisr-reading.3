#include "stft.h"
namespace safi {
StftModule::StftModule(int sr, int channels, int fftSize)
    : sr_(sr),
      ch_(channels),
      n_(fftSize ? fftSize : stftSize(sr)),
      hop_(n_ / 4),
      bins_(n_ / 2 + 1),
      binHz_((float)sr / n_),
      fft_(n_),
      win_(n_),
      tmp_(n_),
      in_(channels),
      acc_(channels, n_),
      ready_(channels) {
    for (int i = 0; i < n_; i++) win_[i] = (float)std::sqrt(0.5 - 0.5 * std::cos(2 * kPi * i / n_));
    ola_ = 1.0f / 2.0f;  // sum of Hann at 75 % overlap
    in_.appendZeros(n_ - hop_);
    skip_ = n_ - hop_;
}
void StftModule::analyse() {
    size_t pos = 0;
    Frame f(ch_, std::vector<cpx>(bins_));
    while (in_.size() - pos >= (size_t)n_) {
        for (int c = 0; c < ch_; c++) {
            const float* x = in_.ch[c].data() + pos;
            for (int i = 0; i < n_; i++) tmp_[i] = x[i] * win_[i];
            fft_.forward(tmp_.data(), f[c].data());
        }
        onFrame(f);
        pos += hop_;
    }
    in_.dropFront(pos);
}
void StftModule::emit(const Frame& f) {
    for (int c = 0; c < ch_; c++) {
        fft_.inverse(f[c].data(), tmp_.data());
        float* a = acc_.ch[c].data();
        for (int i = 0; i < n_; i++) a[i] += tmp_[i] * win_[i] * ola_;
        ready_.ch[c].insert(ready_.ch[c].end(), a, a + hop_);
        std::memmove(a, a + hop_, (n_ - hop_) * sizeof(float));
        std::fill(a + n_ - hop_, a + n_, 0.0f);
    }
}
void StftModule::deliver(Buf& out, bool end) {
    size_t s = std::min(skip_, ready_.size());
    skip_ -= s;
    size_t to = ready_.size();
    if (end) to = std::min<size_t>(to, s + (size_t)(consumed_ - produced_));
    out.append(ready_, s, to);
    produced_ += (int64_t)(to - s);
    ready_.clear();
}
void StftModule::process(const Buf& in, Buf& out) {
    in_.append(in);
    consumed_ += (int64_t)in.size();
    analyse();
    deliver(out, false);
}
void StftModule::flush(Buf& out) {
    in_.appendZeros(2 * n_);
    analyse();
    onEnd();
    deliver(out, true);
}
}  // namespace safi
