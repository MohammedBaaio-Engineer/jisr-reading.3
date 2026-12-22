#pragma once
#include "fft.h"
namespace safi {
/** FFT size scaled to the sample rate so frames stay near 43 ms. */
inline int stftSize(int sr) {
    return sr <= 12000 ? 512 : sr <= 24000 ? 1024 : sr <= 50000 ? 2048 : sr <= 100000 ? 4096 : 8192;
}

/** 75 % overlap sqrt-Hann analysis/synthesis with sample-aligned output. */
class StftModule : public Module {
public:
    StftModule(int sr, int channels, int fftSize = 0);
    void process(const Buf& in, Buf& out) override;
    void flush(Buf& out) override;

protected:
    using Frame = std::vector<std::vector<cpx>>;  // [channel][bin]
    /** Consume an analysis frame; push zero or more finished frames with emit(). */
    virtual void onFrame(Frame& f) = 0;
    virtual void onEnd() {}
    void emit(const Frame& f);
    int sr_, ch_, n_, hop_, bins_;
    float binHz_;

private:
    void analyse();
    void deliver(Buf& out, bool end);
    RealFft fft_;
    Vec win_, tmp_;
    float ola_;
    Buf in_, acc_, ready_;
    int64_t consumed_ = 0, produced_ = 0;
    size_t skip_;
};
}  // namespace safi
