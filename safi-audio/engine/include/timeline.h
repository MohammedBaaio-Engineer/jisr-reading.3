#pragma once
#include "engine.h"
#include <unordered_map>
namespace safi {
/** One non-destructive clip: a window into an immutable recording. */
struct Clip {
    int asset;
    int64_t start, len;
    float gainDb = 0;
    int64_t fadeIn = 0, fadeOut = 0;
};

/** Edit decision list over recordings, each with an original and (optionally) a processed twin of equal length. */
class Timeline {
public:
    Timeline(int sr, int ch) : sr_(sr), ch_(ch) {}
    void setAsset(int id, std::shared_ptr<PcmFile> original, std::shared_ptr<PcmFile> processed);
    void setClips(std::vector<Clip> c);
    int sr() const { return sr_; }
    int channels() const { return ch_; }
    int64_t frames() const { return total_; }
    /** variant 0 = original, 1 = processed (falls back to the original where unprocessed). */
    void read(int64_t pos, size_t n, int variant, Buf& out) const;
    void peaks(double start, double framesPerCol, int cols, int variant, int16_t* mm) const;
    /** Pauses longer than minMs in [from,to); keepMs is preserved on both sides. Flat list of start,end. */
    std::vector<int64_t> silences(int64_t from, int64_t to, float thresholdDb, int minMs, int keepMs, int variant,
                                  const Progress& p) const;

private:
    const PcmFile* file(int asset, int variant) const;
    size_t find(int64_t pos) const;
    int sr_, ch_;
    std::map<int, std::pair<std::shared_ptr<PcmFile>, std::shared_ptr<PcmFile>>> a_;
    std::vector<Clip> c_;
    std::vector<int64_t> at_{0};
    int64_t total_ = 0;
};

struct ExportOptions {
    std::string format = "wav";
    int sr = 48000, bits = 24, kbps = 320, ch = 0;
    float targetLufs = 0;
    float ceilingDb = -1;
    bool normalise = false;
    int variant = 1;
    int64_t from = 0, to = -1;
};
/** Pull source used by every encoder: timeline -> channel map -> resample -> loudness -> true-peak safety. */
class ExportSource {
public:
    ExportSource(std::shared_ptr<Timeline> t, ExportOptions o, const Progress& measure);
    /** Next block (possibly empty at the end of the stream). */
    bool next(Buf& out);
    int sr() const { return o_.sr; }
    int channels() const { return ch_; }
    int64_t total() const { return total_; }
    float progress() const { return end_ > o_.from ? (float)(pos_ - o_.from) / (end_ - o_.from) : 1; }

private:
    void pull(Buf& b);
    std::shared_ptr<Timeline> t_;
    ExportOptions o_;
    int ch_;
    int64_t pos_, end_, total_;
    std::unique_ptr<Resampler> rs_;
    std::unique_ptr<TruePeakLimiter> lim_;
    std::unique_ptr<Gain> gain_;
    bool ended_ = false;
};
/** WAV, FLAC, MP3 or Ogg Vorbis. Returns encoded frames. */
int64_t encodeFile(ExportSource& s, const ExportOptions& o, const std::string& path, const Progress& p);
/** Adds TPDF dither when reducing to 16 bit. */
struct Dither {
    uint32_t s = 0x9E3779B9u;
    float next() {
        auto r = [&] {
            s ^= s << 13;
            s ^= s >> 17;
            s ^= s << 5;
            return (float)(s >> 8) / 16777216.f;
        };
        float a = r();
        return a - r();
    }
};
}  // namespace safi
