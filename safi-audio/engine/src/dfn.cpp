#include "dfn.h"
#include "onnxruntime_c_api.h"
namespace safi {
static constexpr int kErb = 32, kDf = 96, kHop = 480, kN = 960, kBins = 481, kAhead = 2, kOrder = 5;
static constexpr int kChunk = 600, kWarm = 150;

struct DfnModel::Impl {
    const OrtApi* a = nullptr;
    OrtEnv* env = nullptr;
    OrtMemoryInfo* mem = nullptr;
    OrtSession *enc = nullptr, *erb = nullptr, *df = nullptr;
    std::mutex mu;
    void ok(OrtStatus* s) {
        if (s) {
            std::string m = a->GetErrorMessage(s);
            a->ReleaseStatus(s);
            throw std::runtime_error("ONNX Runtime: " + m);
        }
    }
    std::vector<OrtValue*> run(OrtSession* s, std::vector<const char*> in, std::vector<OrtValue*> iv,
                               std::vector<const char*> on) {
        std::vector<OrtValue*> ov(on.size(), nullptr);
        ok(a->Run(s, nullptr, in.data(), (const OrtValue* const*)iv.data(), iv.size(), on.data(), on.size(),
                  ov.data()));
        return ov;
    }
    OrtValue* tensor(const Vec& d, std::vector<int64_t> shape) {
        OrtValue* v = nullptr;
        ok(a->CreateTensorWithDataAsOrtValue(mem, (void*)d.data(), d.size() * 4, shape.data(), shape.size(),
                                             ONNX_TENSOR_ELEMENT_DATA_TYPE_FLOAT, &v));
        return v;
    }
    Vec data(OrtValue* v, size_t n) {
        OrtTensorTypeAndShapeInfo* i = nullptr;
        ok(a->GetTensorTypeAndShape(v, &i));
        size_t cnt = 0;
        OrtStatus* s = a->GetTensorShapeElementCount(i, &cnt);
        a->ReleaseTensorTypeAndShapeInfo(i);
        ok(s);
        if (cnt != n) throw std::runtime_error("unexpected model output size");
        float* p = nullptr;
        ok(a->GetTensorMutableData(v, (void**)&p));
        return Vec(p, p + n);
    }
    ~Impl() {
        if (!a) return;
        for (auto s : {enc, erb, df})
            if (s) a->ReleaseSession(s);
        if (mem) a->ReleaseMemoryInfo(mem);
        if (env) a->ReleaseEnv(env);
    }
};
std::string DfnModel::runtimeVersion() { return OrtGetApiBase()->GetVersionString(); }
DfnModel::DfnModel(const void* e, size_t en, const void* r, size_t rn, const void* d, size_t dn, int threads)
    : p_(new Impl) {
    auto& i = *p_;
    i.a = OrtGetApiBase()->GetApi(ORT_API_VERSION);
    if (!i.a) throw std::runtime_error("ONNX Runtime API not available");
    i.ok(i.a->CreateEnv(ORT_LOGGING_LEVEL_ERROR, "safi", &i.env));
    i.ok(i.a->DisableTelemetryEvents(i.env));
    i.ok(i.a->CreateCpuMemoryInfo(OrtArenaAllocator, OrtMemTypeDefault, &i.mem));
    OrtSessionOptions* o = nullptr;
    i.ok(i.a->CreateSessionOptions(&o));
    OrtStatus* s = i.a->SetIntraOpNumThreads(o, threads);
    if (!s) s = i.a->SetSessionGraphOptimizationLevel(o, ORT_ENABLE_ALL);
    if (!s)
        s = i.a->AddSessionConfigEntry(o, "session.intra_op.allow_spinning",
                                       "0");  // do not burn battery between chunks
    if (!s) s = i.a->CreateSessionFromArray(i.env, e, en, o, &i.enc);
    if (!s) s = i.a->CreateSessionFromArray(i.env, r, rn, o, &i.erb);
    if (!s) s = i.a->CreateSessionFromArray(i.env, d, dn, o, &i.df);
    i.a->ReleaseSessionOptions(o);
    i.ok(s);
}
DfnModel::~DfnModel() = default;
DfnModel::Out DfnModel::run(const Vec& erb, const Vec& spec, int S) {
    std::lock_guard<std::mutex> g(p_->mu);
    auto& i = *p_;
    std::vector<OrtValue*> all;
    struct Free {
        Impl& i;
        std::vector<OrtValue*>& v;
        ~Free() {
            for (auto x : v)
                if (x) i.a->ReleaseValue(x);
        }
    } fr{i, all};
    all.push_back(i.tensor(erb, {1, 1, S, kErb}));
    all.push_back(i.tensor(spec, {1, 2, S, kDf}));
    auto e = i.run(i.enc, {"feat_erb", "feat_spec"}, {all[0], all[1]}, {"e0", "e1", "e2", "e3", "emb", "c0", "lsnr"});
    all.insert(all.end(), e.begin(), e.end());
    auto m = i.run(i.erb, {"emb", "e3", "e2", "e1", "e0"}, {e[4], e[3], e[2], e[1], e[0]}, {"m"});
    all.insert(all.end(), m.begin(), m.end());
    auto c = i.run(i.df, {"emb", "c0"}, {e[4], e[5]}, {"coefs"});
    all.insert(all.end(), c.begin(), c.end());
    Out o;
    o.lsnr = i.data(e[6], S);
    o.mask = i.data(m[0], (size_t)S * kErb);
    o.coefs = i.data(c[0], (size_t)S * kDf * kOrder * 2);
    return o;
}

static std::vector<int> erbBands() {
    auto f2e = [](double f) { return 9.265 * std::log1p(f / (24.7 * 9.265)); };
    auto e2f = [](double e) { return 24.7 * 9.265 * (std::exp(e / 9.265) - 1); };
    std::vector<int> b(kErb);
    double step = f2e(24000) / kErb;
    int prev = 0, over = 0, sum = 0;
    for (int i = 1; i <= kErb; i++) {
        int fb = (int)std::lround(e2f(i * step) / 50.0), nb = fb - prev - over;
        if (nb < 2) {
            over = 2 - nb;
            nb = 2;
        } else
            over = 0;
        b[i - 1] = nb;
        prev = fb;
    }
    b[kErb - 1]++;
    for (int x : b) sum += x;
    b[kErb - 1] -= sum - kBins;
    return b;
}
DfnModule::DfnModule(std::shared_ptr<DfnModel> m, int sr, int ch, float limDb, float preDb,
                     std::function<bool()> cancelled)
    : m_(std::move(m)),
      sr_(sr),
      ch_(ch),
      lim_(limDb >= 60 ? 0.f : dbToLin(-limDb)),
      pre_(dbToLin(preDb)),
      cancelled_(std::move(cancelled)),
      fft_(kN),
      win_(kN),
      bands_(erbBands()),
      c_(ch),
      in48_(ch),
      ready48_(ch),
      skip_(kHop) {
    if (sr != 48000) {
        up_ = std::make_unique<Resampler>(sr, 48000, ch);
        down_ = std::make_unique<Resampler>(48000, sr, ch);
    }
    for (int i = 0; i < kN; i++) {
        double s = std::sin(0.5 * kPi * (i + 0.5) / kHop);
        win_[i] = (float)std::sin(0.5 * kPi * s * s);
    }
    for (auto& c : c_) {
        c.erbN.resize(kErb);
        c.unitN.resize(kDf);
        c.anMem.assign(kHop, 0);
        c.synMem.assign(kHop, 0);
        for (int i = 0; i < kErb; i++) c.erbN[i] = -60 - 30.f * i / (kErb - 1);
        for (int i = 0; i < kDf; i++) c.unitN[i] = 0.001f + (0.0001f - 0.001f) * i / (kDf - 1);
        c.past.assign(kOrder, std::vector<cpx>(kBins));
    }
}
void DfnModule::frame48(const Buf& x, size_t pos) {
    const float alpha = 0.99f;
    Vec t(kN);
    for (int q = 0; q < ch_; q++) {
        Chan& c = c_[q];
        const float* p = x.ch[q].data() + pos;
        if (q > 0)
            for (int i = 0; i < kHop; i++)
                if (std::fabs(p[i] - x.ch[0][pos + i]) > 3e-5f) {
                    same_ = false;
                    break;
                }
        for (int i = 0; i < kHop; i++) {
            t[i] = c.anMem[i] * win_[i];
            t[kHop + i] = p[i] * win_[kHop + i];
        }
        std::copy(p, p + kHop, c.anMem.begin());
        std::vector<cpx> s(kBins);
        fft_.forward(t.data(), s.data());
        for (auto& v : s) v *= 1.0f / kN;
        Vec e(kErb), u(2 * kDf);
        int b = 0;
        for (int i = 0; i < kErb; i++) {
            float a = 0;
            for (int j = 0; j < bands_[i]; j++, b++) a += std::norm(s[b]);
            a = 10 * std::log10(a / bands_[i] + 1e-10f);
            c.erbN[i] = a * (1 - alpha) + c.erbN[i] * alpha;
            e[i] = (a - c.erbN[i]) / 40;
        }
        for (int i = 0; i < kDf; i++) {
            c.unitN[i] = std::abs(s[i]) * (1 - alpha) + c.unitN[i] * alpha;
            float g = 1 / std::sqrt(c.unitN[i]);
            u[i] = s[i].real() * g;
            u[kDf + i] = s[i].imag() * g;
        }
        c.erbF.push_back(std::move(e));
        c.cplxF.push_back(std::move(u));
        c.spec.push_back(std::move(s));
    }
}
// Network output at index t describes frame t - 2 (two frames of look-ahead).
void DfnModule::runChunk(bool) {
    const int S = (int)c_[0].spec.size();
    if (S <= warm_) return;
    if (cancelled_ && cancelled_()) throw Cancelled();
    const size_t base = ready48_.size();
    Vec t(kN);
    std::vector<cpx> y(kBins);
    for (int q = 0; q < ch_; q++) {
        Chan& c = c_[q];
        if (q > 0 && same_) {
            ready48_.ch[q].insert(ready48_.ch[q].end(), ready48_.ch[0].begin() + base, ready48_.ch[0].end());
            c.synMem = c_[0].synMem;
        } else {
            Vec erb((size_t)S * kErb), sp((size_t)2 * S * kDf);
            for (int s = 0; s < S; s++) {
                std::copy(c.erbF[s].begin(), c.erbF[s].end(), erb.begin() + s * kErb);
                std::copy(c.cplxF[s].begin(), c.cplxF[s].begin() + kDf, sp.begin() + s * kDf);
                std::copy(c.cplxF[s].begin() + kDf, c.cplxF[s].end(), sp.begin() + (size_t)(S + s) * kDf);
            }
            auto o = m_->run(erb, sp, S);
            static const std::vector<cpx> zero(kBins);
            for (int s = warm_; s < S; s++) {
                const int f = s - kAhead;
                const std::vector<cpx>& x = f >= 0 ? c.spec[f] : zero;
                int b = 0;
                const float* m = &o.mask[(size_t)s * kErb];
                for (int i = 0; i < kErb; i++)
                    for (int j = 0; j < bands_[i]; j++, b++) y[b] = x[b] * m[i];
                const float* cf = &o.coefs[(size_t)s * kDf * kOrder * 2];
                for (int k = 0; k < kDf; k++) {
                    cpx a = 0;
                    for (int n = 0; n < kOrder; n++) {
                        int src = s - kOrder + 1 + n;
                        if (src >= 0) a += c.spec[src][k] * cpx(cf[(k * kOrder + n) * 2], cf[(k * kOrder + n) * 2 + 1]);
                    }
                    y[k] = a;
                }
                for (int k = 0; k < kBins; k++) y[k] = (y[k] * (1 - lim_) + x[k] * lim_) * (float)kN;
                fft_.inverse(y.data(), t.data());
                for (int i = 0; i < kHop; i++) {
                    ready48_.ch[q].push_back(t[i] * win_[i] + c.synMem[i]);
                    c.synMem[i] = t[kHop + i] * win_[kHop + i];
                }
            }
        }
        int drop = std::max(0, S - kWarm);
        c.spec.erase(c.spec.begin(), c.spec.begin() + drop);
        c.erbF.erase(c.erbF.begin(), c.erbF.begin() + drop);
        c.cplxF.erase(c.cplxF.begin(), c.cplxF.begin() + drop);
    }
    warm_ = (int)c_[0].spec.size();
}
void DfnModule::push48(const Buf& x) {
    in48_.append(x);
    size_t pos = 0;
    while (in48_.size() - pos >= (size_t)kHop) {
        frame48(in48_, pos);
        pos += kHop;
        if ((int)c_[0].spec.size() >= warm_ + kChunk) runChunk(false);
    }
    in48_.dropFront(pos);
}
void DfnModule::out48(Buf& out, bool end) {
    // Total delay: one hop of overlap-add plus the network look-ahead.
    size_t s = std::min(skip_, ready48_.size());
    skip_ -= s;
    size_t to = ready48_.size();
    if (end) to = std::min<size_t>(to, s + (size_t)(in48n_ - out48n_));
    Buf r(ch_);
    r.append(ready48_, s, to);
    out48n_ += (int64_t)(to - s);
    ready48_.clear();
    if (!down_) {
        out.append(r);
        return;
    }
    size_t b = out.size();
    down_->process(r, out);
    if (end) {
        down_->flush(out);
        out.resize(b + (size_t)(inN_ - outN_));
    }
    outN_ += (int64_t)(out.size() - b);
}
void DfnModule::run(const Buf& in, Buf& out) {
    if (inN_ == 0) skip_ = (size_t)kHop * (1 + kAhead);
    inN_ += (int64_t)in.size();
    if (up_) {
        Buf x(ch_);
        up_->process(in, x);
        in48n_ += (int64_t)x.size();
        push48(x);
    } else {
        in48n_ += (int64_t)in.size();
        push48(in);
    }
    out48(out, false);
}
void DfnModule::process(const Buf& in, Buf& out) {
    if (pre_ == 1) {
        run(in, out);
        return;
    }
    Buf x = in;
    for (auto& c : x.ch)
        for (auto& v : c) v *= pre_;
    size_t b = out.size();
    run(x, out);
    for (auto& c : out.ch)
        for (size_t i = b; i < c.size(); i++) c[i] /= pre_;
}
void DfnModule::flush(Buf& out) {
    size_t b = out.size();
    end(out);
    if (pre_ != 1)
        for (auto& c : out.ch)
            for (size_t i = b; i < c.size(); i++) c[i] /= pre_;
}
void DfnModule::end(Buf& out) {
    if (inN_ == 0) return;
    if (up_) {
        Buf x(ch_);
        up_->flush(x);
        in48n_ += (int64_t)x.size();
        push48(x);
    }
    Buf z(ch_, kHop * (3 + kAhead));
    push48(z);
    runChunk(true);
    out48(out, true);
}
}  // namespace safi
