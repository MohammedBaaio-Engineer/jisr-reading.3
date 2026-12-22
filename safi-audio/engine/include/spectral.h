#pragma once
#include <deque>
#include "stft.h"
namespace safi {

struct DenoiseOptions {
    float amount = 50;                                      // 0..100, overall depth
    float hiss = 0, fan = 0, ac = 0, statics = 0, env = 0;  // 0..100 targeted extra depth
    bool lockProfile = false;                               // trust the captured profile rather than tracking
    float maxDepthDb(float hz) const;
};

/**
 * Log-MMSE spectral denoiser with speech-presence driven noise tracking. The tracked noise floor is
 * bounded relative to a reference spectrum (global estimate or captured profile) so that quiet
 * speech cannot be learned as noise.
 */
class SpectralDenoiser : public StftModule {
public:
    SpectralDenoiser(int sr, int channels, const Vec& refPsd, DenoiseOptions o);

protected:
    void onFrame(Frame& f) override;
    void onEnd() override;

private:
    void step(bool last);
    DenoiseOptions o_;
    static constexpr int kAhead = 2;
    struct Item {
        Frame f;
        Vec pw;
    };
    std::deque<Item> q_;
    Vec ref_, lam_, pbar_, prevAmp_, gmin_, over_, gain_, prevPw_, tone_;
    // Minimum statistics over ~3 s: follows machines that start, stop or change speed.
    static constexpr int kSub = 8;
    Vec smooth_, curMin_, localMin_;
    std::vector<Vec> subMin_;
    int subLen_, subPos_ = 0, subIdx_ = 0;
};

struct ReverbOptions {
    float reverb = 40, focus = 0, clarity = 0, t60 = 0.5f;
};
/** Late-reverberation suppressor (exponential-decay model) with voice focus and onset clarity. */
class LateReverb : public StftModule {
public:
    LateReverb(int sr, int channels, const Vec& refPsd, ReverbOptions o);

protected:
    void onFrame(Frame& f) override;

private:
    ReverbOptions o_;
    int delay_;
    std::deque<Vec> hist_;
    Vec ref_, sm_, late_, g_, clr_;
    float focusG_ = 1, voice_ = 0;
};

/** Weighted prediction error (WPE) linear dereverberation, solved per frequency bin over ~8 s windows. */
class WpeEcho : public StftModule {
public:
    WpeEcho(int sr, int channels, float amount);

protected:
    void onFrame(Frame& f) override;
    void onEnd() override;

private:
    void solve(bool last);
    float amount_;
    int maxBin_, chunk_, ctx_, fade_;
    std::vector<Frame> x_;     // context + chunk
    std::vector<Frame> tail_;  // cross-fade region from the previous solution
    int have_ = 0;
};

struct BreathOptions {
    float breath = 0, mouth = 0, lips = 0;
    float speechDb = -25, floorDb = -70;
};
/** Conservative attenuation of breaths and mouth transients between words. */
class BreathModule : public StftModule {
public:
    BreathModule(int sr, int channels, BreathOptions o);

protected:
    void onFrame(Frame& f) override;
    void onEnd() override;

private:
    void step(bool last);
    struct Item {
        Frame f;
        float db, low, centroid, flat, hf;
        bool breathy;
    };
    BreathOptions o_;
    std::deque<Item> q_;
    int cur_ = 0;
    float g_ = 0;
    static constexpr int kSide = 14;
};
}  // namespace safi
