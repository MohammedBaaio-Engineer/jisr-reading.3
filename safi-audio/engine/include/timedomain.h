#pragma once
#include <deque>
#include "filters.h"
namespace safi {

struct ClickOptions {
    float click = 0, crackle = 0;  // 0..100
    bool declip = false;
    float clipLevel = 1.0f;
};
/** Detects impulsive damage on the linear-prediction residual and rebuilds it by least-squares AR interpolation. */
class ClickRepair : public Module {
public:
    ClickRepair(int sr, int channels, ClickOptions o);
    void process(const Buf& in, Buf& out) override;
    void flush(Buf& out) override;
    int64_t repaired() const { return repaired_; }
    int64_t events() const { return events_; }

private:
    void block(int c, float* x, int n, int from, int to);
    void step(Buf& out, bool last);
    ClickOptions o_;
    int sr_, n_, hop_, ctx_, order_;
    Buf buf_;
    bool primed_ = false;
    int64_t repaired_ = 0, events_ = 0;
};

/** Attenuates low-frequency bursts (plosives, handling thumps) with a look-ahead dynamic low shelf. */
class PlosiveControl : public Module {
public:
    PlosiveControl(int sr, int channels, float plosive, float handling);
    void process(const Buf& in, Buf& out) override;
    void flush(Buf& out) override;

private:
    int sr_, ch_, look_;
    float pl_, hd_;
    std::vector<Biquad> lp_, lp2_, bp_;
    Buf delay_, low_;
    float eLow_ = 0, eSlow_ = 1e-6f, eMid_ = 0, g_ = 1;
    std::deque<float> tgt_;
    int64_t pending_ = 0;
    void push(const Buf& in, size_t i, Buf& out, bool real);
};

/** Two-band dynamic de-esser: one band for s/th/emphatic s, one lower band for sh. */
struct DeEssOptions {
    float amount = 50, s = 100, sh = 60;
};
class DeEsser : public Module {
public:
    DeEsser(int sr, int channels, DeEssOptions o, float speechDb);
    void process(const Buf& in, Buf& out) override;
    void flush(Buf& out) override;

private:
    void run(Buf& x, Buf& out);
    struct Band {
        float hz, q, weight;
        std::vector<Biquad> det, eq;
        float env = 0, gr = 0;
    };
    int sr_, ch_, look_, tick_ = 0;
    float amount_;
    std::vector<Band> b_;
    std::vector<Biquad> body_;
    float bodyEnv_ = 0, ref_;
    Buf delay_;
    bool primed_ = false;
    int skip_ = 0;
};

/** Upward lift of quiet consonant energy above the noise floor (intelligibility without raising the noise). */
class ConsonantLift : public Module {
public:
    ConsonantLift(int sr, int channels, float amount, float speechDb, float floorDb);
    void process(const Buf& in, Buf& out) override;

private:
    int sr_, ch_, tick_ = 0;
    float maxDb_, speech_, floor_, env_ = 0, g_ = 0;
    std::vector<Biquad> det_, eq_;
};

/** Slow speech-gated level rider: evens out loud/quiet talkers and freezes during pauses. */
class Leveler : public Module {
public:
    Leveler(int sr, int channels, float amount, float speechDb, float floorDb);
    void process(const Buf& in, Buf& out) override;
    void flush(Buf& out) override;

private:
    void run(Buf& out, bool last);
    int sr_, ch_, blk_, look_;
    float amt_, speech_, floor_, g_ = 0, target_ = 0;
    Buf buf_;
    std::deque<double> pow_;
    double fast_ = 0;
};

struct CompOptions {
    float threshold = -20, ratio = 2.5f, attackMs = 10, releaseMs = 120, makeup = 0, knee = 8;
};
class Compressor : public Module {
public:
    Compressor(int sr, int channels, CompOptions o);
    void process(const Buf& in, Buf& out) override;

private:
    CompOptions o_;
    float at_, re_, env_ = -120, gr_ = 0;
    int ch_;
    float rms_ = 0, rc_;
};

/** Look-ahead limiter with 4x oversampled (inter-sample) peak detection. */
class TruePeakLimiter : public Module {
public:
    TruePeakLimiter(int sr, int channels, float ceilingDb, float releaseMs = 80, float preGainDb = 0);
    void process(const Buf& in, Buf& out) override;
    void flush(Buf& out) override;

private:
    void run(const Buf& in, Buf& out, bool pad);
    int ch_, look_;
    float ceil_, rel_, pre_, env_ = 1;
    std::vector<Vec> hist_;
    Buf delay_;
    std::deque<std::pair<int64_t, float>> minq_;
    Vec box_;
    double boxSum_;
    size_t boxPos_ = 0;
    int64_t n_ = 0;
    size_t skip_;
};

/** Inter-sample peak estimator (4x polyphase), ITU-R BS.1770 annex 2 style. */
struct TruePeak {
    static constexpr int kTaps = 24;
    static const std::vector<Vec>& phases();
    static float at(const float* newest);
};

/** ITU-R BS.1770-4 integrated loudness with absolute and relative gating. */
class LoudnessMeter {
public:
    LoudnessMeter(int sr, int channels);
    void add(const Buf& b, size_t from = 0, size_t to = SIZE_MAX);
    float integrated() const;
    float truePeakDb() const { return linToDb(tp_); }
    float samplePeakDb() const { return linToDb(sp_); }

private:
    int sr_, ch_, blk_, fill_ = 0;
    std::vector<Biquad> f1_, f2_;
    double acc_ = 0;
    std::deque<double> last_;
    std::vector<double> z_;
    std::vector<Vec> hist_;
    float tp_ = 0, sp_ = 0;
};

class Gain : public Module {
public:
    explicit Gain(float db) : g_(dbToLin(db)) {}
    void process(const Buf& in, Buf& out) override {
        size_t b = out.size();
        out.append(in);
        for (auto& c : out.ch)
            for (size_t i = b; i < c.size(); i++) c[i] *= g_;
    }

private:
    float g_;
};
}  // namespace safi
