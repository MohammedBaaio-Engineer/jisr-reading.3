#pragma once
#include "filters.h"
namespace safi {
/** Internal PCM container: 64 byte header followed by interleaved 16/24 bit integer or 32 bit float samples. */
struct PcmHeader {
    char magic[8];
    int32_t sr, ch, bits, sourceBits;
    int64_t frames;
    char pad[32];
};
static_assert(sizeof(PcmHeader) == 64, "header");

class PcmFile {
public:
    explicit PcmFile(const std::string& path, bool trustLength = false);
    ~PcmFile();
    PcmFile(const PcmFile&) = delete;
    int sr() const { return h_.sr; }
    int channels() const { return h_.ch; }
    int64_t frames() const { return h_.frames; }
    int bits() const { return h_.bits; }
    int sourceBits() const { return h_.sourceBits; }
    /** Reads frames [pos, pos+n); positions outside the file read as silence. Thread safe. */
    void read(int64_t pos, size_t n, Buf& out, bool append = false) const;
    /** min/max per column for the range; uses the peak file unless zoomed in past its resolution. */
    void peaks(double start, double framesPerCol, int cols, int16_t* minmax) const;

private:
    int fd_ = -1;
    PcmHeader h_{};
    std::vector<std::vector<int16_t>> lv_;
};

class PcmWriter {
public:
    /** Audio arriving at srcRate/srcCh is converted to rate/ch when they differ. */
    PcmWriter(const std::string& path, int srcRate, int srcCh, int bits, int sourceBits, int rate = 0, int ch = 0);
    ~PcmWriter();
    void write(const Buf& b);
    /** Finalises header and peak file; without it the file is deleted on destruction. */
    int64_t finish();

private:
    void put(const Buf& b);
    std::string path_;
    FILE *f_ = nullptr, *pk_ = nullptr;
    PcmHeader h_{};
    std::unique_ptr<Resampler> rs_;
    int srcCh_;
    bool done_ = false;
    std::vector<uint8_t> raw_;
    std::vector<int16_t> pkBuf_;
    float mn_ = 1, mx_ = -1;
    int pn_ = 0;
};
/** Rebuilds an unfinished store (e.g. the app was killed while recording). Returns recovered frames. */
int64_t recoverStore(const std::string& in, const std::string& out);
constexpr int kPeakSpp = 256;

/** Decodes WAV/RF64, FLAC, Ogg Vorbis, MP3, AAC (MP4, ADTS) and Opus (Ogg, MP4) without the platform. Returns false if the format is not one of those.
 */
bool decodeNative(int fd, const std::string& out, int rate, int ch, const Progress& p, std::string& format,
                  std::string& info);
/** MP3 on several cores; the result does not depend on the number of threads (0 = as many as useful). */
bool decodeMp3(int fd, const std::string& out, int rate, int ch, const Progress& p, std::string& format, std::string& info,
               int threads = 0);
/** AAC in MP4/M4A/MOV or ADTS and Opus in Ogg or MP4, the same way. False if the file is something else or unusual. */
bool decodePackets(int fd, const std::string& out, int rate, int ch, const Progress& p, std::string& format,
                   std::string& info, int threads = 0);
}  // namespace safi
