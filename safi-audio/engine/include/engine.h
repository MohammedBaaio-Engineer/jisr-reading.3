#pragma once
#include "dfn.h"
#include "spectral.h"
#include "timedomain.h"
#include "pcm.h"
namespace safi {

/** Everything the engine learned about one recording. Scalars are exposed to the UI by name. */
struct Analysis {
    Params s;
    Vec noisePsd;  // summed-channel periodogram level per STFT bin (stftSize(sr))
    Vec ltas;      // third-octave long-term speech spectrum, dB, 63 Hz .. 16 kHz
    Vec humDb;     // prominence of mains harmonics 1..16, dB
    void save(const std::string& path) const;
    static Analysis load(const std::string& path);
};
constexpr int kThirds = 25;
float thirdHz(int i);

Analysis analyse(PcmFile& f, const Progress& p, int64_t from = 0, int64_t to = INT64_MAX);
/** Average spectrum of a user-selected speech-free region. */
Vec captureProfile(PcmFile& f, int64_t from, int64_t to);

/** Chooses only the modules this recording needs. Reasons are returned as "why.<module>" keys. */
Params autoSettings(const Analysis& a, bool aiAvailable);

struct ChainContext {
    const Analysis* analysis = nullptr;
    const Vec* profile = nullptr;
    std::shared_ptr<DfnModel> dfn;
    std::function<bool()> cancelled;
};
/** Ordered set of enabled modules built from the parameters. */
class Chain {
public:
    Chain(int sr, int channels, const Params& p, const ChainContext& c, bool withLimiter);
    void process(const Buf& in, Buf& out);
    void flush(Buf& out);
    /** Receives audio right after the noise/reverb stages, before tonal and level changes. */
    std::function<void(const Buf&)> tap;
    std::vector<std::string> names;

private:
    std::vector<std::unique_ptr<Module>> m_;
    size_t tapAfter_ = 0;
    int ch_;
};
std::vector<Biquad> eqFilters(const Params& p, int sr);
std::vector<Biquad> voiceFilters(const Params& p, int sr, const Vec& ltas);

struct RenderReport {
    float lufsIn = -70, lufsOut = -70, tpOut = -100, speechLossPct = 0, retries = 0, noiseDropDb = 0, amountScale = 1;
    std::string str() const;
};
/** Full two-pass render of one recording into a new PCM file. */
RenderReport renderFile(PcmFile& in, const std::string& out, const std::string& tmp, Params p, const ChainContext& c,
                        bool guard, const Progress& pr);
/** Short preview around a region, using whole-file statistics so that it matches the final render. */
RenderReport renderPreview(PcmFile& in, int64_t from, int64_t len, const std::string& out, const Params& p,
                           const ChainContext& c, const Progress& pr);
}  // namespace safi
