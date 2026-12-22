#pragma once
// Shared types for the SAFI native engine.
#include <algorithm>
#include <atomic>
#include <cmath>
#include <complex>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <functional>
#include <map>
#include <memory>
#include <stdexcept>
#include <string>
#include <vector>

namespace safi {

using cpx = std::complex<float>;
using Vec = std::vector<float>;
constexpr double kPi = 3.14159265358979323846;

inline float dbToLin(float db) { return std::pow(10.0f, db * 0.05f); }
inline float linToDb(float x) { return 20.0f * std::log10(std::max(x, 1e-10f)); }
inline float powToDb(double x) { return (float)(10.0 * std::log10(std::max(x, 1e-20))); }
template <class T>
inline T clampv(T x, T lo, T hi) {
    return x < lo ? lo : (x > hi ? hi : x);
}

/** Growable planar float block. Every channel always has the same length. */
struct Buf {
    std::vector<Vec> ch;
    Buf() = default;
    explicit Buf(int channels, size_t n = 0) : ch(channels, Vec(n, 0.0f)) {}
    int channels() const { return (int)ch.size(); }
    size_t size() const { return ch.empty() ? 0 : ch[0].size(); }
    void resize(size_t n) {
        for (auto& c : ch) c.resize(n, 0.0f);
    }
    void clear() {
        for (auto& c : ch) c.clear();
    }
    void append(const Buf& o, size_t from = 0, size_t to = SIZE_MAX) {
        to = std::min(to, o.size());
        if (from >= to) return;
        for (int c = 0; c < channels(); c++) ch[c].insert(ch[c].end(), o.ch[c].begin() + from, o.ch[c].begin() + to);
    }
    void appendZeros(size_t n) {
        for (auto& c : ch) c.insert(c.end(), n, 0.0f);
    }
    void dropFront(size_t n) {
        for (auto& c : ch) c.erase(c.begin(), c.begin() + std::min(n, c.size()));
    }
};

/** Returns false to request cancellation. */
using Progress = std::function<bool(float)>;
struct Cancelled : std::runtime_error {
    Cancelled() : std::runtime_error("cancelled") {}
};

/** Flat numeric parameter set, serialised as "key=value;key=value". */
class Params {
public:
    std::map<std::string, float> v;
    static Params parse(const std::string& s);
    std::string str() const;
    float get(const std::string& k, float def = 0.0f) const {
        auto i = v.find(k);
        return i == v.end() ? def : i->second;
    }
    bool on(const std::string& k) const { return get(k) > 0.5f; }
    void set(const std::string& k, float x) { v[k] = x; }
};

/**
 * Streaming processing stage. Input and output are sample aligned: a stage may hold samples back
 * internally, but after flush() it has produced exactly as many samples as it consumed, so original and
 * processed audio always line up for A/B comparison and non-destructive editing.
 */
class Module {
public:
    virtual ~Module() = default;
    virtual void process(const Buf& in, Buf& out) = 0;
    virtual void flush(Buf& out) { (void)out; }
};
}  // namespace safi
