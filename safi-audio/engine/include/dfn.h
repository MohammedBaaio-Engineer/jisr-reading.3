#pragma once
#include <mutex>
#include "fft.h"
#include "filters.h"
struct OrtApi;
namespace safi {
/** DeepFilterNet3 ONNX sessions, shared by all streams. */
class DfnModel {
public:
    /** Throws std::runtime_error with the runtime's own message when the model cannot be loaded. */
    DfnModel(const void* enc, size_t encN, const void* erb, size_t erbN, const void* df, size_t dfN, int threads);
    ~DfnModel();
    struct Out {
        Vec mask;
        Vec coefs;
        Vec lsnr;
    };                                                     // [S,32], [S,96,10], [S]
    Out run(const Vec& erb, const Vec& spec, int frames);  // [S,32], [2,S,96]
    static std::string runtimeVersion();

private:
    struct Impl;
    std::unique_ptr<Impl> p_;
};

/**
 * Speech enhancement stage around DeepFilterNet3 (48 kHz, 20 ms window, 10 ms hop). Runs on long chunks with
 * warm-up context, resampling as needed. The attenuation limit keeps natural room tone and protects speech.
 * The network was trained near normal speech levels, so very quiet or hot recordings are level-matched on the way
 * in and restored exactly on the way out.
 */
class DfnModule : public Module {
public:
    DfnModule(std::shared_ptr<DfnModel> m, int sr, int channels, float attenLimitDb, float inputGainDb = 0,
              std::function<bool()> cancelled = {});
    void process(const Buf& in, Buf& out) override;
    void flush(Buf& out) override;

private:
    struct Chan {
        std::vector<std::vector<cpx>> spec;
        Vec erbN, unitN;
        std::vector<Vec> erbF, cplxF;
        Vec anMem, synMem;
        std::vector<std::vector<cpx>> past;
    };
    void run(const Buf& in, Buf& out);
    void end(Buf& out);
    void frame48(const Buf& x, size_t pos);
    void runChunk(bool last);
    void push48(const Buf& x);
    void out48(Buf& out, bool end);
    std::shared_ptr<DfnModel> m_;
    int sr_, ch_;
    float lim_, pre_;
    std::function<bool()> cancelled_;
    std::unique_ptr<Resampler> up_, down_;
    RealFft fft_;
    Vec win_;
    std::vector<int> bands_;
    std::vector<Chan> c_;
    Buf in48_, ready48_;
    int warm_ = 0;
    size_t skip_;
    int64_t in48n_ = 0, out48n_ = 0, inN_ = 0, outN_ = 0;
    bool same_ = true;
};
}  // namespace safi
