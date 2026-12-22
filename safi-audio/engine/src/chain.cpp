#include "engine.h"
#include <sstream>
#include <unistd.h>
namespace safi {
static const float kEqHz[10] = {31.25f, 62.5f, 125, 250, 500, 1000, 2000, 4000, 8000, 16000};

std::vector<Biquad> eqFilters(const Params& p, int sr) {
    std::vector<Biquad> f;
    auto add = [&](Biquad::Type t, float hz, float q, float g) {
        if (std::fabs(g) > 0.05f && hz < sr * 0.47f) f.push_back(Biquad::make(t, sr, hz, q, g));
    };
    if (p.get("eq.mode") < 0.5f)
        for (int i = 0; i < 10; i++) add(Biquad::Peak, kEqHz[i], 1.41f, p.get("eq.g" + std::to_string(i)));
    else
        for (int i = 0; i < 6; i++) {
            std::string k = "peq" + std::to_string(i) + ".";
            if (!p.on(k + "on")) continue;
            auto t = (Biquad::Type)clampv((int)p.get(k + "type"), 0, 5);
            float hz = std::min(p.get(k + "f", 1000), sr * 0.47f), q = p.get(k + "q", 1), g = p.get(k + "g");
            if (t >= Biquad::HighPass)
                f.push_back(Biquad::make(t, sr, hz, q));
            else
                add(t, hz, q, g);
        }
    add(Biquad::LowShelf, 160, 0.707f, p.get("eq.low"));
    add(Biquad::Peak, 900, 0.6f, p.get("eq.mid"));
    add(Biquad::HighShelf, 6000, 0.707f, p.get("eq.high"));
    add(Biquad::Peak, 3200, 0.9f, p.get("eq.presence"));
    add(Biquad::HighShelf, 9000, 0.707f, p.get("eq.bright"));
    add(Biquad::Peak, 220, 0.8f, p.get("eq.warm"));
    return f;
}
std::vector<Biquad> voiceFilters(const Params& p, int sr, const Vec& ltas) {
    std::vector<Biquad> f;
    auto add = [&](Biquad::Type t, float hz, float q, float g) {
        if (std::fabs(g) > 0.05f && hz < sr * 0.45f) f.push_back(Biquad::make(t, sr, hz, q, g));
    };
    float c = p.get("voice.clarity") / 100, pr = p.get("voice.presence") / 100, b = p.get("voice.bright") / 100,
          bal = p.get("voice.balance") / 100;
    add(Biquad::Peak, 320, 1.0f, -3.0f * c);
    add(Biquad::Peak, 2800, 0.8f, 3.5f * c);
    add(Biquad::Peak, 4200, 1.0f, 4 * pr);
    add(Biquad::HighShelf, 8500, 0.707f, 5 * b);
    if (bal > 0 && (int)ltas.size() == kThirds) {
        // Byrne et al. (1994) long-term average speech spectrum, third octaves 63 Hz .. 16 kHz.
        static const float ref[kThirds] = {38.6f, 43.5f, 54.4f, 57.7f, 56.8f, 60.2f, 60.3f, 59.0f, 62.1f,
                                           62.1f, 60.5f, 56.8f, 53.7f, 53.0f, 52.0f, 48.7f, 48.1f, 46.8f,
                                           45.6f, 44.5f, 44.3f, 43.7f, 43.4f, 41.3f, 40.7f};
        float o = 0;
        for (int i = 8; i <= 16; i++) o += (ltas[i] - ref[i]) / 9;
        for (int i = 3; i + 2 < kThirds; i += 3) {
            if (ltas[i] < -99 || ltas[i + 1] < -99) continue;
            float d = 0;
            for (int j = i - 1; j <= i + 1; j++) d += (ref[j] + o - ltas[j]) / 3;
            float lim = i > 19 ? 4.f : 6.f;
            add(Biquad::Peak, thirdHz(i), 1.1f, clampv(d * 0.7f, -lim, lim) * bal);
        }
    }
    return f;
}

Chain::Chain(int sr, int ch, const Params& p, const ChainContext& x, bool withLimiter) : ch_(ch) {
    static const Analysis none;
    const Analysis& a = x.analysis ? *x.analysis : none;
    const Vec& psd = a.noisePsd;
    const float sp = a.s.get("speechDb", -24), fl = a.s.get("floorDb", -70);
    auto add = [&](const char* n, std::unique_ptr<Module> m) {
        m_.push_back(std::move(m));
        names.push_back(n);
    };
    if (p.on("click.on")) {
        ClickOptions o;
        o.click = p.get("click.click");
        o.crackle = p.get("click.crackle");
        o.declip = p.on("click.declip");
        o.clipLevel = a.s.get("clipLevel", 1.0f);
        if (o.click > 0 || o.crackle > 0 || o.declip) add("click", std::make_unique<ClickRepair>(sr, ch, o));
    }
    float plos = p.on("click.on") ? std::max(p.get("click.plosive"), p.get("click.pop")) : 0,
          hand = p.on("breath.on") ? p.get("breath.handling") : 0;
    if (p.on("rumble.on")) {
        float f = p.get("rumble.freq", 70);
        add("rumble",
            std::make_unique<BiquadBank>(ch, std::vector<Biquad>{Biquad::make(Biquad::HighPass, sr, f, 0.541),
                                                                 Biquad::make(Biquad::HighPass, sr, f, 1.307)}));
    }
    if (p.on("hum.on") && p.get("hum.amount") > 0) {
        float hz = p.get("hum.freq");
        bool det = false;
        if (hz < 1) {
            hz = a.s.get("humHz");
            det = hz > 1;
        } else if (std::fabs(a.s.get("humHz") - hz) < 1) {
            hz = a.s.get("humHz");
            det = true;
        }
        std::vector<Biquad> f;
        int n = (int)p.get("hum.harmonics", 8);
        float depth = 8 + 0.32f * p.get("hum.amount");
        if (hz > 1)
            for (int h = 1; h <= n && hz * h < sr * 0.45f; h++) {
                float d = depth;
                if (det && h <= (int)a.humDb.size()) {
                    if (a.humDb[h - 1] < 5) continue;
                    d = std::min(depth, a.humDb[h - 1] + 6);
                }
                f.push_back(Biquad::make(Biquad::Peak, sr, hz * h, hz * h / 3.0, -d));
            }
        if (!f.empty()) add("hum", std::make_unique<BiquadBank>(ch, f));
    }
    if (plos > 0 || hand > 0) add("plosive", std::make_unique<PlosiveControl>(sr, ch, plos, hand));
    if (p.on("rv.on") && p.get("rv.echo") > 0) add("echo", std::make_unique<WpeEcho>(sr, ch, p.get("rv.echo")));
    if (p.on("ai.on") && p.get("ai.amount") > 0 && x.dfn)
        add("ai",
            std::make_unique<DfnModule>(x.dfn, sr, ch, 0.45f * p.get("ai.amount") + (p.get("ai.amount") > 95 ? 20 : 0),
                                        std::fabs(sp + 24) > 6 ? clampv(-24 - sp, -12.f, 45.f) : 0.f, x.cancelled));
    if (p.on("nr.on")) {
        DenoiseOptions o;
        o.amount = p.get("nr.amount");
        o.hiss = p.get("nr.hiss");
        o.fan = p.get("nr.fan");
        o.ac = p.get("nr.ac");
        o.statics = p.get("nr.static");
        o.env = p.get("nr.env");
        const Vec* ref = &psd;
        if (p.on("nr.profile") && x.profile && !x.profile->empty()) {
            ref = x.profile;
            o.lockProfile = true;
        }
        add("nr", std::make_unique<SpectralDenoiser>(sr, ch, *ref, o));
    }
    if (p.on("rv.on") && (p.get("rv.amount") > 0 || p.get("rv.focus") > 0 || p.get("rv.clarity") > 0)) {
        ReverbOptions o;
        o.reverb = p.get("rv.amount");
        o.focus = p.get("rv.focus");
        o.clarity = p.get("rv.clarity");
        o.t60 = clampv(a.s.get("t60"), 0.3f, 1.8f);
        add("reverb", std::make_unique<LateReverb>(sr, ch, psd, o));
    }
    tapAfter_ = m_.size();
    if (p.on("breath.on") && p.get("breath.breath") + p.get("breath.mouth") + p.get("breath.lips") > 0) {
        BreathOptions o;
        o.breath = p.get("breath.breath");
        o.mouth = p.get("breath.mouth");
        o.lips = p.get("breath.lips");
        o.speechDb = sp;
        o.floorDb = fl - (p.on("nr.on") || p.on("ai.on") ? 15.f : 0.f);
        add("breath", std::make_unique<BreathModule>(sr, ch, o));
    }
    if (p.on("eq.on")) {
        auto f = eqFilters(p, sr);
        if (!f.empty()) add("eq", std::make_unique<BiquadBank>(ch, f));
    }
    if (p.on("voice.on")) {
        auto f = voiceFilters(p, sr, a.ltas);
        if (!f.empty()) add("voice", std::make_unique<BiquadBank>(ch, f));
        if (p.get("voice.intel") > 0)
            add("intel", std::make_unique<ConsonantLift>(sr, ch, p.get("voice.intel"), sp, fl));
    }
    if (p.on("deess.on") && p.get("deess.amount") > 0)
        add("deess",
            std::make_unique<DeEsser>(
                sr, ch, DeEssOptions{p.get("deess.amount"), p.get("deess.s", 100), p.get("deess.sh", 60)}, sp));
    if (p.on("level.on") && p.get("level.amount") > 0)
        add("level", std::make_unique<Leveler>(sr, ch, p.get("level.amount"), sp, fl));
    if (p.on("comp.on"))
        add("comp", std::make_unique<Compressor>(
                        sr, ch,
                        CompOptions{p.get("comp.threshold", -20), p.get("comp.ratio", 2.5f), p.get("comp.attack", 10),
                                    p.get("comp.release", 120), p.get("comp.makeup"), 8}));
    if (p.on("gain.on") && p.get("gain.db") != 0) add("gain", std::make_unique<Gain>(p.get("gain.db")));
    if (withLimiter && p.on("lim.on"))
        add("limiter", std::make_unique<TruePeakLimiter>(sr, ch, p.get("lim.ceiling", -1), p.get("lim.release", 80)));
}
void Chain::process(const Buf& in, Buf& out) {
    Buf a = in;
    if (tap && tapAfter_ == 0) tap(a);
    for (size_t i = 0; i < m_.size(); i++) {
        Buf b(ch_);
        m_[i]->process(a, b);
        a = std::move(b);
        if (tap && i + 1 == tapAfter_) tap(a);
    }
    out.append(a);
}
void Chain::flush(Buf& out) {
    Buf a(ch_);
    for (size_t i = 0; i < m_.size(); i++) {
        Buf b(ch_);
        if (a.size()) m_[i]->process(a, b);
        m_[i]->flush(b);
        a = std::move(b);
        if (tap && i + 1 == tapAfter_) tap(a);
    }
    out.append(a);
}

std::string RenderReport::str() const {
    Params p;
    p.set("lufsIn", lufsIn);
    p.set("lufsOut", lufsOut);
    p.set("tpOut", tpOut);
    p.set("speechLoss", speechLossPct);
    p.set("retries", retries);
    p.set("noiseDrop", noiseDropDb);
    p.set("amountScale", amountScale);
    return p.str();
}

namespace {
/** Compares voice-band energy before and after the clean-up stages, 20 ms at a time. */
class SpeechGuard {
public:
    SpeechGuard(int sr, int ch, const Analysis& a) : blk_(sr / 50), in_(ch), out_(ch) {
        for (auto* v : {&fi_, &fo_}) {
            v->resize(ch);
            for (auto& f : *v)
                f = {Biquad::make(Biquad::HighPass, sr, 250, 0.707),
                     Biquad::make(Biquad::LowPass, sr, std::min(4500.f, sr * 0.45f), 0.707)};
        }
        snr_ = a.s.get("snr", 30);
        roomy_ = a.s.get("t60") > 0.38f;
    }
    void input(const Buf& b) { run(b, in_, fi_, pi_); }
    void output(const Buf& b) { run(b, out_, fo_, po_); }
    void finish(RenderReport& r) {
        size_t n = std::min(pi_.size(), po_.size());
        if (n < 10) return;
        std::vector<double> s(pi_.begin(), pi_.begin() + n);
        auto q = s.begin() + n / 10;
        std::nth_element(s.begin(), q, s.end());
        double nf = std::max(*q, 1e-12);
        // Active = held for 5 blocks (100 ms) well above the floor, i.e. speech rather than a noise peak.
        double th = nf * std::pow(10.0, clampv(snr_ * 0.04f, 0.7f, 1.3f));
        // In a live room the reverberant tail is energy we want to lose, so judge only the direct speech.
        if (roomy_) {
            auto h = s.begin() + n * 9 / 10;
            std::nth_element(s.begin(), h, s.end());
            th = std::max(th, *h * 0.2);
        }
        int64_t act = 0, bad = 0;
        double ni = 0, no = 0;
        std::vector<char> hot(n, 0);
        for (size_t i = 2; i + 2 < n; i++) {
            double m = (pi_[i - 2] + pi_[i - 1] + pi_[i] + pi_[i + 1] + pi_[i + 2]) / 5;
            hot[i] = m > th;
            if (m < nf * 2.5) {
                ni += pi_[i];
                no += po_[i];
            }
        }
        for (size_t i = 3; i + 3 < n; i++)
            if (hot[i] && hot[i - 1] && hot[i + 1]) {
                double e = pi_[i - 1] + pi_[i] + pi_[i + 1] - 3 * nf, o = po_[i - 1] + po_[i] + po_[i + 1];
                act++;
                if (o < e * 0.22) bad++;
            }
        r.speechLossPct = act ? 100.f * bad / act : 0;
        r.noiseDropDb = ni > 0 ? powToDb(ni) - powToDb(no) : 0;
    }

private:
    void run(const Buf& b, Buf& acc, std::vector<std::vector<Biquad>>& f, std::vector<float>& p) {
        size_t s = acc.size();
        acc.append(b);
        for (int c = 0; c < acc.channels(); c++)
            for (auto& q : f[c])
                for (size_t i = s; i < acc.size(); i++) acc.ch[c][i] = q.tick(acc.ch[c][i]);
        size_t pos = 0;
        while (acc.size() - pos >= (size_t)blk_) {
            double e = 0;
            for (auto& c : acc.ch)
                for (int i = 0; i < blk_; i++) e += (double)c[pos + i] * c[pos + i];
            p.push_back((float)(e / blk_));
            pos += blk_;
        }
        acc.dropFront(pos);
    }
    int blk_;
    Buf in_, out_;
    std::vector<std::vector<Biquad>> fi_, fo_;
    std::vector<float> pi_, po_;
    float snr_;
    bool roomy_;
};
struct TempFile {
    std::string p;
    ~TempFile() {
        unlink(p.c_str());
        unlink((p + ".pk").c_str());
    }
};
bool needsSecondPass(const Params& p) { return p.on("loud.on"); }
}  // namespace

RenderReport renderFile(PcmFile& in, const std::string& out, const std::string& tmp, Params p, const ChainContext& cx,
                        bool guard, const Progress& pr) {
    static const Analysis none;
    const Analysis& an = cx.analysis ? *cx.analysis : none;
    const int sr = in.sr(), ch = in.channels();
    const size_t B = 1 << 15;
    const bool two = needsSecondPass(p);
    RenderReport rep;
    float scale = 1;
    const float base = two ? 0.88f : 1.f;
    for (int attempt = 0;; attempt++) {
        TempFile t{two ? tmp : std::string()};
        LoudnessMeter mi(sr, ch), mo(sr, ch);
        SpeechGuard g(sr, ch, an);
        {
            Chain c(sr, ch, p, cx, !two);
            c.tap = [&](const Buf& b) { g.output(b); };
            PcmWriter w(two ? tmp : out, sr, ch, 32, 32);
            Buf b, y(ch);
            for (int64_t pos = 0; pos < in.frames(); pos += B) {
                size_t n = (size_t)std::min<int64_t>(B, in.frames() - pos);
                in.read(pos, n, b);
                mi.add(b);
                g.input(b);
                y.clear();
                c.process(b, y);
                mo.add(y);
                w.write(y);
                if (pr && !pr(base * (float)(pos + n) / in.frames() * 0.99f)) throw Cancelled();
            }
            y.clear();
            c.flush(y);
            mo.add(y);
            w.write(y);
            if (w.finish() != in.frames()) throw std::runtime_error("internal alignment error");
        }
        rep = RenderReport();
        g.finish(rep);
        rep.lufsIn = mi.integrated();
        rep.lufsOut = mo.integrated();
        rep.tpOut = mo.truePeakDb();
        rep.retries = attempt;
        rep.amountScale = scale;
        const bool reducing = p.on("ai.on") || p.on("nr.on") || p.on("rv.on");
        if (guard && attempt < 2 && reducing && rep.speechLossPct > (an.s.get("t60") > 0.38f ? 12 : 6)) {  // speech is being eaten: back off and redo
            scale *= 0.65f;
            for (auto k :
                 {"ai.amount", "nr.amount", "nr.hiss", "nr.fan", "nr.ac", "nr.static", "rv.amount", "rv.focus"})
                if (p.v.count(k)) p.v[k] *= 0.65f;
            continue;
        }
        if (two) {
            float gain = rep.lufsOut > -69 ? clampv(p.get("loud.target", -16) - rep.lufsOut, -30.f, 30.f) : 0;
            PcmFile r(tmp);
            PcmWriter w(out, sr, ch, 32, 32);
            LoudnessMeter m(sr, ch);
            TruePeakLimiter l(sr, ch, p.on("lim.on") ? p.get("lim.ceiling", -1) : -0.3f, p.get("lim.release", 80),
                              gain);
            Buf b, y(ch);
            for (int64_t pos = 0; pos < r.frames(); pos += B) {
                r.read(pos, (size_t)std::min<int64_t>(B, r.frames() - pos), b);
                y.clear();
                l.process(b, y);
                m.add(y);
                w.write(y);
                if (pr && !pr(base + (1 - base) * (float)pos / r.frames())) throw Cancelled();
            }
            y.clear();
            l.flush(y);
            m.add(y);
            w.write(y);
            if (w.finish() != in.frames()) throw std::runtime_error("internal alignment error");
            rep.lufsOut = m.integrated();
            rep.tpOut = m.truePeakDb();
        }
        if (pr) pr(1);
        return rep;
    }
}

RenderReport renderPreview(PcmFile& in, int64_t from, int64_t len, const std::string& out, const Params& p,
                           const ChainContext& cx, const Progress& pr) {
    const int sr = in.sr(), ch = in.channels();
    from = clampv<int64_t>(from, 0, in.frames());
    len = std::min(len, in.frames() - from);
    if (len <= 0) throw std::runtime_error("empty preview");
    const int64_t s = std::max<int64_t>(0, from - 2 * sr), e = std::min(in.frames(), from + len + sr / 2);
    static const Analysis none;
    const Analysis& an = cx.analysis ? *cx.analysis : none;
    const bool two = needsSecondPass(p);
    Chain c(sr, ch, p, cx, !two);
    SpeechGuard g(sr, ch, an);
    c.tap = [&](const Buf& b) { g.output(b); };
    Buf b, y(ch);
    LoudnessMeter mi(sr, ch), mo(sr, ch);
    for (int64_t pos = s; pos < e; pos += 16384) {
        in.read(pos, (size_t)std::min<int64_t>(16384, e - pos), b);
        mi.add(b);
        g.input(b);
        c.process(b, y);
        if (pr && !pr(0.95f * (float)(pos - s) / (e - s))) throw Cancelled();
    }
    c.flush(y);
    mo.add(y);
    RenderReport r;
    g.finish(r);
    r.lufsIn = mi.integrated();
    r.lufsOut = mo.integrated();
    r.tpOut = mo.truePeakDb();
    if (two && r.lufsOut > -69) {  // predict the whole-file gain from the local loudness change
        float whole = an.s.get("lufs", r.lufsIn) + (r.lufsOut - r.lufsIn),
              gain = clampv(p.get("loud.target", -16) - whole, -30.f, 30.f);
        TruePeakLimiter l(sr, ch, p.on("lim.on") ? p.get("lim.ceiling", -1) : -0.3f, p.get("lim.release", 80), gain);
        Buf z(ch);
        l.process(y, z);
        l.flush(z);
        y = std::move(z);
    }
    Buf o(ch);
    o.append(y, (size_t)(from - s), (size_t)(from - s + len));
    PcmWriter w(out, sr, ch, 32, 32);
    w.write(o);
    w.finish();
    if (pr) pr(1);
    return r;
}
}  // namespace safi
