// Self-contained checks for the native engine. Usage: safi_tests [modelDir]
#include <fcntl.h>
#include <unistd.h>
#include <fstream>
#include <iostream>
#include <iterator>
#include <random>
#include <fstream>
#define MINIMP3_FLOAT_OUTPUT
#define MINIMP3_NO_STDIO
#include "../third_party/minimp3/minimp3_ex.h"
#include "timeline.h"
using namespace safi;
static int fails = 0, checks = 0;
#define CHECK(c, ...)                                         \
    do {                                                      \
        checks++;                                             \
        if (!(c)) {                                           \
            fails++;                                          \
            printf("FAIL %s:%d %s ", __FILE__, __LINE__, #c); \
            printf(__VA_ARGS__);                              \
            printf("\n");                                     \
        }                                                     \
    } while (0)
static std::mt19937 rng(7);
static std::string T = "/tmp/safi_t_" + std::to_string(getpid()) + "_";

static Buf noise(int ch, size_t n, float a) {
    std::normal_distribution<float> d(0, a);
    Buf b(ch, n);
    for (auto& c : b.ch)
        for (auto& v : c) v = d(rng);
    return b;
}
static Buf sine(int ch, size_t n, float a, double f, int sr) {
    Buf b(ch, n);
    for (auto& c : b.ch)
        for (size_t i = 0; i < n; i++) c[i] = a * (float)std::sin(2 * kPi * f * i / sr);
    return b;
}
/** Speech-like: harmonic bursts with pauses, plus fricative noise. */
static Buf voice(int ch, size_t n, int sr) {
    Buf b(ch, n);
    std::normal_distribution<float> d(0, 1);
    for (size_t i = 0; i < n; i++) {
        double t = (double)i / sr, ph = std::fmod(t, 0.9);
        float e = ph < 0.55 ? (float)std::sin(kPi * ph / 0.55) : 0, v = 0;
        double f0 = 120 + 25 * std::sin(2 * kPi * 0.7 * t);
        for (int h = 1; h <= 20 && h * f0 < sr * 0.45; h++)
            v += (float)std::sin(h * 2 * kPi * (120 * t - 25 / (2 * kPi * 0.7) * std::cos(2 * kPi * 0.7 * t))) / h;
        if (ph > 0.55 && ph < 0.63) v = 0, b.ch[0][i] = 0.03f * d(rng);
        b.ch[0][i] += 0.15f * e * v;
    }
    for (int c = 1; c < ch; c++)
        for (size_t i = 0; i < n; i++) b.ch[c][i] = 0.8f * b.ch[0][i];
    return b;
}
static double power(const Vec& v, size_t a = 0, size_t e = SIZE_MAX) {
    double s = 0;
    e = std::min(e, v.size());
    for (size_t i = a; i < e; i++) s += (double)v[i] * v[i];
    return s / std::max<size_t>(1, e - a);
}
static std::shared_ptr<PcmFile> store(const Buf& b, int sr, const std::string& name, int bits = 32) {
    PcmWriter w(T + name, sr, b.channels(), bits, bits);
    w.write(b);
    w.finish();
    return std::make_shared<PcmFile>(T + name);
}
static Buf runChain(Chain& c, const Buf& in, std::vector<size_t> steps) {
    Buf out(in.channels());
    size_t p = 0, k = 0;
    while (p < in.size()) {
        size_t n = std::min(steps[k++ % steps.size()], in.size() - p);
        Buf x(in.channels());
        x.append(in, p, p + n);
        c.process(x, out);
        p += n;
    }
    c.flush(out);
    return out;
}
/** Best lag within +-200 samples, judged above ~1 kHz where minimum-phase filters add no measurable delay. */
static int lagOf(Vec a, Vec b, int sr) {
    for (Vec* v : {&a, &b}) {
        Biquad h = Biquad::make(Biquad::HighPass, sr, 1200, 0.707), g = h;
        for (auto& x : *v) x = g.tick(h.tick(x));
    }
    int best = 0;
    double bv = -1e30;
    for (int l = -200; l <= 200; l++) {
        double s = 0;
        for (size_t i = 4000; i + 4000 < a.size(); i += 1) s += a[i] * b[i + l];
        if (s > bv) {
            bv = s;
            best = l;
        }
    }
    return best;
}

static void testFft() {
    for (int n : {8, 480, 512, 960, 2048, 4096}) {
        Buf x = noise(1, n, 1);
        RealFft f(n);
        std::vector<cpx> y(n / 2 + 1);
        Vec z(n);
        f.forward(x.ch[0].data(), y.data());
        f.inverse(y.data(), z.data());
        double e = 0, d = 0;
        for (int i = 0; i < n; i++) e = std::max(e, (double)std::fabs(z[i] - x.ch[0][i]));
        for (int k : {0, 1, 3, n / 4, n / 2}) {
            std::complex<double> s = 0;
            for (int i = 0; i < n; i++) s += (double)x.ch[0][i] * std::polar(1.0, -2 * kPi * k * i / n);
            d = std::max(d, std::abs(s - std::complex<double>(y[k])));
        }
        CHECK(e < 1e-4 && d < 1e-2, "n=%d round trip %g dft %g", n, e, d);
    }
}
static void testResampler() {
    for (auto p : std::vector<std::pair<int, int>>{{44100, 48000},
                                                   {48000, 44100},
                                                   {16000, 48000},
                                                   {48000, 16000},
                                                   {22050, 48000},
                                                   {11025, 44100},
                                                   {96000, 48000},
                                                   {44056, 48000}}) {
        size_t n = p.first * 2 + 13;
        Buf x = sine(1, n, 0.5f, 1000, p.first), y(1);
        Resampler r(p.first, p.second, 1);
        for (size_t i = 0; i < n; i += 777) {
            Buf q(1);
            q.append(x, i, i + 777);
            r.process(q, y);
        }
        r.flush(y);
        CHECK((int64_t)y.size() == Resampler::outLength((int64_t)n, p.first, p.second), "%d->%d", p.first, p.second);
        double e = 0;
        size_t c = 0;
        for (size_t i = p.second / 4; i < y.size() - p.second / 4; i++, c++) {
            double d = y.ch[0][i] - 0.5 * std::sin(2 * kPi * 1000 * i / p.second);
            e += d * d;
        }
        double snr = 10 * std::log10(0.125 / (e / c));
        CHECK(snr > 85, "%d->%d snr %.1f", p.first, p.second, snr);
    }
    Buf x = sine(1, 96000, 0.5f, 9000, 48000), y(1);
    Resampler r(48000, 16000, 1);
    r.process(x, y);
    r.flush(y);
    CHECK(powToDb(power(y.ch[0], 1000, 30000)) < -80, "alias %.1f", powToDb(power(y.ch[0], 1000, 30000)));
}
static const char* kAll[] = {"click.on=1;click.click=50;click.crackle=50;click.declip=1",
                             "click.on=1;click.plosive=80",
                             "rumble.on=1;rumble.freq=70",
                             "hum.on=1;hum.amount=80;hum.freq=50;hum.harmonics=8",
                             "rv.on=1;rv.echo=60",
                             "rv.on=1;rv.amount=50;rv.focus=40;rv.clarity=40",
                             "nr.on=1;nr.amount=60;nr.hiss=50;nr.env=30",
                             "breath.on=1;breath.breath=60;breath.mouth=50;breath.lips=50;breath.handling=50",
                             "eq.on=1;eq.g3=4;eq.g7=-3;eq.warm=2",
                             "eq.on=1;eq.mode=1;peq0.on=1;peq0.type=3;peq0.f=90;peq0.q=0.7",
                             "voice.on=1;voice.clarity=50;voice.balance=50;voice.intel=60",
                             "deess.on=1;deess.amount=70;deess.s=100;deess.sh=80",
                             "level.on=1;level.amount=70",
                             "comp.on=1;comp.threshold=-24;comp.ratio=3;comp.makeup=3",
                             "gain.on=1;gain.db=-6",
                             "lim.on=1;lim.ceiling=-6",
                             "click.on=1;click.click=40;rumble.on=1;hum.on=1;hum.freq=60;hum.amount=50;rv.on=1;rv.echo="
                             "30;rv.amount=30;nr.on=1;nr.amount=50;eq.on=1;eq.high=2;voice.on=1;voice.clarity=30;deess."
                             "on=1;deess.amount=50;level.on=1;level.amount=40;comp.on=1;lim.on=1"};
static void testAlignment(int sr, int ch) {
    size_t n = (size_t)sr * 3 + 321;
    Buf v = voice(ch, n, sr), nz = noise(ch, n, 0.002f);
    for (int c = 0; c < ch; c++)
        for (size_t i = 0; i < n; i++) v.ch[c][i] += nz.ch[c][i];
    auto f = store(v, sr, "al" + std::to_string(sr) + std::to_string(ch));
    Analysis a = analyse(*f, {});
    ChainContext cx;
    cx.analysis = &a;
    for (auto p : kAll) {
        Params q = Params::parse(p);
        Chain c1(sr, ch, q, cx, true), c2(sr, ch, q, cx, true);
        Buf y = runChain(c1, v, {n}), z = runChain(c2, v, {1000, 1, 4097, 333});
        CHECK(y.size() == n && z.size() == n, "sr %d ch %d len %zu/%zu want %zu : %s", sr, ch, y.size(), z.size(), n,
              p);
        if (y.size() != n || z.size() != n) continue;
        double d = 0, pk = 0;
        for (size_t i = 0; i < n; i++) {
            d = std::max(d, (double)std::fabs(y.ch[0][i] - z.ch[0][i]));
            pk = std::max(pk, (double)std::fabs(y.ch[0][i]));
            if (!std::isfinite(y.ch[0][i])) pk = 1e9;
        }
        CHECK(d < 2e-3, "block-size dependence %g : %s", d, p);
        CHECK(pk < 3, "peak %g : %s", pk, p);
        int l = lagOf(v.ch[0], y.ch[0], sr);
        CHECK(std::abs(l) <= std::max(2, sr / 4000), "sr %d lag %d : %s", sr, l, p);
        if (ch == 2) {
            double r = std::sqrt(power(y.ch[1]) / power(y.ch[0]));
            CHECK(std::fabs(r - 0.8) < 0.04, "stereo image %.3f : %s", r, p);
        }
    }
}
static void testDenoise() {
    const int sr = 48000;
    size_t n = sr * 8;
    Buf v = voice(1, n, sr), w = noise(1, n, 0.01f), x = v;
    for (size_t i = 0; i < n; i++) x.ch[0][i] += w.ch[0][i];
    auto f = store(x, sr, "dn");
    Analysis a = analyse(*f, {});
    double nf = 0;
    for (int k = 100; k < 900; k++) nf += a.noisePsd[k] / 800;
    CHECK(std::fabs(powToDb(nf / (1e-4 * 1024))) < 1.5, "noise estimate off by %.2f dB", powToDb(nf / (1e-4 * 1024)));
    ChainContext cx;
    cx.analysis = &a;
    float last = 0;
    for (float amt : {33.f, 58.f, 90.f}) {
        Chain c(sr, 1, Params::parse("nr.on=1;nr.amount=" + std::to_string(amt)), cx, false);
        Buf y = runChain(c, x, {4096});
        double in = 0, out = 0, si = 0, so = 0;
        for (size_t i = sr; i < n; i++) {
            double ph = std::fmod((double)i / sr, 0.9);
            if (ph > 0.72 && ph < 0.85) {
                in += x.ch[0][i] * x.ch[0][i];
                out += y.ch[0][i] * y.ch[0][i];
            }
            if (ph > 0.15 && ph < 0.4) {
                si += v.ch[0][i] * v.ch[0][i];
                so += v.ch[0][i] * y.ch[0][i];
            }
        }
        float red = powToDb(in) - powToDb(out);
        CHECK(red > last + 2 && red < 0.24 * amt + 2, "amount %.0f reduced %.1f dB", amt, red);
        last = red;
        CHECK(so / si > 0.93, "speech kept %.3f", so / si);
    }
    Vec prof = captureProfile(*store(noise(1, sr, 0.01f), sr, "pr"), 0, sr / 2);
    CHECK((int)prof.size() == 1025, "profile");
    bool threw = false;
    try {
        captureProfile(*f, 0, sr / 2 - 1);
    } catch (std::exception&) {
        threw = true;
    }
    CHECK(threw, "short profile must be refused");
}
static void testLevels() {
    for (int sr : {44100, 48000, 16000}) {
        LoudnessMeter m(sr, 2);
        m.add(sine(2, sr * 5, dbToLin(-23), 997, sr));
        CHECK(std::fabs(m.integrated() + 23.0f) < 0.15f, "sr %d lufs %.2f", sr, m.integrated());
    }
    {
        LoudnessMeter m(48000, 1);
        Buf b(1, 48000);
        for (size_t i = 0; i < b.size(); i++) b.ch[0][i] = 0.9f * (float)std::sin(kPi / 2 * i + kPi / 4);
        m.add(b);
        CHECK(std::fabs(m.truePeakDb() - linToDb(0.9f)) < 0.4f && m.samplePeakDb() < -3.5f,
              "true peak %.2f sample %.2f", m.truePeakDb(), m.samplePeakDb());
    }
    Buf x = noise(2, 96000, 0.4f);
    TruePeakLimiter l(48000, 2, -1, 80, 6);
    Buf y(2);
    l.process(x, y);
    l.flush(y);
    LoudnessMeter m(48000, 2);
    m.add(y);
    CHECK(y.size() == x.size() && m.truePeakDb() < -0.85f, "limiter %.2f dBTP", m.truePeakDb());
    auto f = store(voice(1, 48000 * 6, 48000), 48000, "ln");
    Analysis a = analyse(*f, {});
    ChainContext cx;
    cx.analysis = &a;
    auto r = renderFile(*f, T + "lno", T + "lnt", Params::parse("loud.on=1;loud.target=-16;lim.on=1;lim.ceiling=-1"),
                        cx, false, {});
    CHECK(std::fabs(r.lufsOut + 16) < 0.6f && r.tpOut < -0.85f, "normalised to %.2f LUFS %.2f dBTP", r.lufsOut,
          r.tpOut);
    renderPreview(*f, 48000, 96000, T + "pv", Params::parse("loud.on=1;loud.target=-16;lim.on=1;lim.ceiling=-1"), cx,
                  {});
    PcmFile pv(T + "pv"), full(T + "lno");
    Buf p, q;
    pv.read(0, 96000, p);
    full.read(48000, 96000, q);
    CHECK(pv.frames() == 96000 && std::fabs(powToDb(power(p.ch[0])) - powToDb(power(q.ch[0]))) < 1,
          "preview level matches render");
    bool c = false;
    try {
        renderFile(*f, T + "cx", T + "cy", Params::parse("nr.on=1;nr.amount=50"), cx, false,
                   [](float x) { return x < 0.3f; });
    } catch (Cancelled&) {
        c = true;
    }
    CHECK(c && access((T + "cx").c_str(), F_OK) != 0, "cancel leaves no partial output");
}
static void testHumAndEq() {
    const int sr = 48000;
    size_t n = sr * 10;
    Buf v = voice(1, n, sr);
    for (size_t i = 0; i < n; i++)
        for (int h : {1, 2, 3, 5}) v.ch[0][i] += 0.02f / h * (float)std::sin(2 * kPi * 60.02 * h * i / sr);
    auto f = store(v, sr, "hm");
    Analysis a = analyse(*f, {});
    CHECK(a.s.on("hum") && std::fabs(a.s.get("humHz") - 60.02f) < 0.15f, "hum %.2f", a.s.get("humHz"));
    Params p = autoSettings(a, false);
    CHECK(p.on("hum.on"), "auto enables hum removal");
    auto g = eqFilters(Params::parse("eq.g5=6"), sr);
    double m = 0;
    for (auto& b : g) m += b.magDb(sr, 1000);
    CHECK(std::fabs(m - 6) < 0.05, "eq gain %.2f", m);
    a.save(T + "an");
    Analysis b = Analysis::load(T + "an");
    CHECK(b.noisePsd == a.noisePsd && std::fabs(b.s.get("humHz") - a.s.get("humHz")) < 1e-3, "analysis round trip");
}
static void testTimeline() {
    const int sr = 48000;
    Buf x(1, 48000);
    for (size_t i = 0; i < x.size(); i++) x.ch[0][i] = (float)i / 100000;
    auto f = store(x, sr, "tl");
    Buf neg = x;
    for (auto& v : neg.ch[0]) v = -v;
    auto g = store(neg, sr, "tl2");
    Timeline t(sr, 1);
    t.setAsset(0, f, g);
    t.setClips({{0, 1000, 10000, 0, 0, 0}, {0, 20000, 5000, 0, 0, 0}, {0, 25000, 5000, 6.0206f, 0, 1000}});
    CHECK(t.frames() == 20000, "len");
    Buf r;
    t.read(5000, 10, 0, r);
    CHECK(std::fabs(r.ch[0][0] - 0.06f) < 1e-6, "clip 1");
    t.read(12000, 1, 0, r);
    CHECK(std::fabs(r.ch[0][0] - 0.22f) < 1e-6, "clip 2");
    t.read(12000, 1, 1, r);
    CHECK(std::fabs(r.ch[0][0] + 0.22f) < 1e-6, "processed twin");
    t.read(17000, 1, 0, r);
    CHECK(std::fabs(r.ch[0][0] - 0.54f) < 1e-4, "gain");
    t.read(19999, 3, 0, r);
    CHECK(std::fabs(r.ch[0][0]) < 1e-3 && r.ch[0][1] == 0, "fade out and end");
    Buf a, b;
    t.read(0, 20000, 0, a);
    Buf acc(1);
    for (int64_t p = 0; p < 20000; p += 617) {
        t.read(p, 617, 0, b);
        acc.append(b);
    }
    double d = 0;
    for (size_t i = 0; i < 20000; i++) d = std::max(d, (double)std::fabs(a.ch[0][i] - acc.ch[0][i]));
    CHECK(d == 0, "block reads agree");
    std::vector<int16_t> pk(200);
    t.peaks(0, 200, 100, 0, pk.data());
    CHECK(std::abs(pk[2 * 50 + 1] - (int)(0.20199f * 32767)) < 80, "peaks %d", pk[101]);
    std::vector<int16_t> p1(20), p2(20);
    Buf z = noise(1, 480000, 0.1f);
    auto q = store(z, sr, "pk");
    q->peaks(0, 25600, 10, p1.data());
    for (int i = 0; i < 10; i++) {
        float mx = -1;
        for (int j = 0; j < 25600; j++) mx = std::max(mx, z.ch[0][i * 25600 + j]);
        CHECK(std::abs(p1[2 * i + 1] - (int)std::lround(mx * 32767)) < 3, "pyramid");
    }
    Buf s = sine(1, sr * 4, 0.3f, 300, sr);
    for (int i = sr; i < 2 * sr; i++) s.ch[0][i] = 0;
    Timeline u(sr, 1);
    u.setAsset(1, store(s, sr, "si"), nullptr);
    u.setClips({{1, 0, sr * 4, 0, 0, 0}});
    auto si = u.silences(0, sr * 4, -50, 400, 100, 0, {});
    CHECK(si.size() == 2 && std::llabs(si[0] - sr * 11 / 10) < 1000 && std::llabs(si[1] - sr * 19 / 10) < 1000,
          "silence");
    bool bad = false;
    try {
        t.setClips({{0, 47000, 5000, 0, 0, 0}});
    } catch (std::exception&) {
        bad = true;
    }
    CHECK(bad, "clip bounds are validated");
}
static void testRecovery() {
    // What a killed process leaves behind: samples on disk, header never finalised.
    const int sr = 48000;
    Buf v = noise(1, sr * 3, 0.2f);
    std::string cut = T + "cut";
    {
        PcmWriter w(T + "live", sr, 1, 24, 24);
        w.write(v);
        std::ifstream a(T + "live", std::ios::binary);
        std::ofstream(cut, std::ios::binary) << a.rdbuf();
    }
    int64_t n = recoverStore(cut, T + "rec");
    CHECK(n > sr * 2 && n <= sr * 3, "recovered %lld frames", (long long)n);
    PcmFile f(T + "rec");
    Buf y;
    f.read(0, (size_t)n, y);
    float d = 0;
    for (int64_t i = 0; i < n; i++) d = std::max(d, std::fabs(y.ch[0][i] - v.ch[0][i]));
    CHECK(f.frames() == n && d < 1e-6f, "recovered samples differ by %g", d);
}
/** Pieces decoded at once must equal the file decoded from start to end, sample for sample. */
static void testMp3() {
    struct C {
        int sr, kbps, ch;
    };
    for (C c : std::vector<C>{{48000, 320, 2}, {44100, 128, 2}, {22050, 64, 1}, {16000, 32, 1}}) {
        auto t = std::make_shared<Timeline>(c.sr, c.ch);
        auto f = store(voice(c.ch, c.sr * 47 + 123, c.sr), c.sr, "m3");
        t->setAsset(0, f, nullptr);
        t->setClips({{0, 0, f->frames(), 0, 0, 0}});
        ExportOptions o;
        o.format = "mp3";
        o.sr = c.sr;
        o.bits = 16;
        o.kbps = c.kbps;
        o.ch = c.ch;
        const std::string p = T + "m.mp3";
        ExportSource s(t, o, {});
        const int64_t n = encodeFile(s, o, p, {});
        mp3dec_ex_t d;
        std::ifstream in(p, std::ios::binary);
        std::vector<char> raw((std::istreambuf_iterator<char>(in)), {});
        CHECK(!mp3dec_ex_open_buf(&d, (const uint8_t*)raw.data(), raw.size(), MP3D_SEEK_TO_SAMPLE), "open");
        std::vector<float> ref((size_t)(n + 5000) * c.ch);
        const size_t got = mp3dec_ex_read(&d, ref.data(), ref.size());
        mp3dec_ex_close(&d);
        // Frames of the smallest streams have no room for the length tag; those keep the encoder's padding.
        const int64_t len = (int64_t)got / c.ch;
        CHECK(c.kbps > 32 ? len == n : len >= n && len < n + 3000, "%d: reference %zu", c.sr, got);
        for (int threads : {1, 4}) {
            std::string fm, info;
            int fd = open(p.c_str(), O_RDONLY);
            CHECK(decodeMp3(fd, T + "dec", 0, 0, {}, fm, info, threads) && fm == "MP3", "decode");
            close(fd);
            PcmFile q(T + "dec");
            CHECK(q.frames() == len && q.sr() == c.sr, "%d: %lld frames", c.sr, (long long)q.frames());
            Buf y;
            q.read(0, (size_t)len, y);
            float worst = 0;
            for (int64_t i = 0; i < len; i++)
                for (int k = 0; k < c.ch; k++) worst = std::max(worst, std::fabs(y.ch[k][i] - clampv(ref[i * c.ch + k], -1.f, 1.f)));
            CHECK(worst < 1.3e-7f, "%d kHz, %d threads: differs by %g", c.sr / 1000, threads, worst);
        }
    }
    // Neither text nor an AAC stream after an ID3 tag may be mistaken for MP3.
    for (std::string h : {std::string("ID3\4\0\0\0\0\0\0\xFF\xF1\x50\x80", 14), std::string(300, 'a')}) {
        std::ofstream(T + "no", std::ios::binary) << h << std::string(4000, 'x');
        std::string fm, info;
        int fd = open((T + "no").c_str(), O_RDONLY);
        CHECK(!decodeNative(fd, T + "dec", 0, 0, {}, fm, info), "not mp3");
        close(fd);
    }
}
/** Sweep 200 Hz to 2 kHz of 23 s made by another encoder: every sample has a known value, also at the joints. */
static void testPackets() {
    const std::string dir = std::string(__FILE__).substr(0, std::string(__FILE__).rfind('/')) + "/data/";
    struct C {
        const char *f, *format;
        int lead;
        float snr;
    };
    for (C c : {C{"sweep.m4a", "AAC", 0, 35}, C{"sweep.aac", "AAC", 1024, 35}, C{"sweep.ogg", "Opus", 0, 25}, C{"sweep.opus.mp4", "Opus", 0, 25}}) {
        Buf one;
        for (int threads : {1, 4}) {
            std::string fm, info;
            int fd = open((dir + c.f).c_str(), O_RDONLY);
            CHECK(decodePackets(fd, T + "dec", 0, 0, {}, fm, info, threads) && fm == c.format && info == "48000;1;0", "%s %s", c.f, info.c_str());
            close(fd);
            PcmFile q(T + "dec");
            const int64_t n = 23 * 48000;
            CHECK(q.frames() >= n && q.frames() < n + 2100, "%s: %lld frames", c.f, (long long)q.frames());
            Buf y;
            q.read(0, (size_t)q.frames(), y);
            for (int s = 1; s < 22; s++) {
                double e = 0;
                for (int i = 0; i < 48000; i++) {
                    double t = s + i / 48000.0, d = y.ch[0][(size_t)(s * 48000 + i + c.lead)] - 0.3 * std::sin(2 * kPi * (200 * t + 40 * t * t));
                    e += d * d / 48000;
                }
                float snr = powToDb(0.045) - powToDb(e);
                CHECK(snr > c.snr, "%s second %d: %.1f dB", c.f, s, snr);
            }
            if (threads == 1)
                one = y;
            else
                CHECK(one.ch == y.ch, "%s: depends on threads", c.f);
        }
    }
    // A length no frames exist for must not be believed.
    ExportOptions o;
    o.format = "mp3";
    o.sr = 48000;
    o.bits = 16;
    o.kbps = 128;
    o.ch = 1;
    auto t = std::make_shared<Timeline>(48000, 1);
    auto f = store(voice(1, 48000 * 3, 48000), 48000, "ln");
    t->setAsset(0, f, nullptr);
    t->setClips({{0, 0, f->frames(), 0, 0, 0}});
    ExportSource s(t, o, {});
    encodeFile(s, o, T + "l.mp3", {});
    int fd = open((T + "l.mp3").c_str(), O_RDWR);
    char h[400];
    CHECK(pread64(fd, h, 400, 0) == 400, "read");
    int at = -1;
    for (int i = 0; i < 390; i++)
        if (!std::memcmp(h + i, "Info", 4) || !std::memcmp(h + i, "Xing", 4)) at = i;
    CHECK(at > 0 && pwrite64(fd, "\x7F", 1, at + 8) == 1, "length tag");
    std::string fm, info;
    CHECK(decodeMp3(fd, T + "dec", 0, 0, {}, fm, info), "decode");
    close(fd);
    CHECK(PcmFile(T + "dec").frames() < 48000 * 4, "believed a false length");
}
static void testCodecs() {
    const int sr = 48000;
    Buf v = voice(2, sr * 3 + 77, sr);
    auto f = store(v, sr, "cd");
    auto t = std::make_shared<Timeline>(sr, 2);
    t->setAsset(0, f, nullptr);
    t->setClips({{0, 0, f->frames(), 0, 0, 0}});
    struct C {
        const char* f;
        int sr, bits, kbps, ch;
    };
    for (C c : std::vector<C>{{"wav", 48000, 24, 0, 2},
                              {"wav", 44100, 16, 0, 1},
                              {"wav", 48000, 32, 0, 2},
                              {"flac", 48000, 24, 0, 2},
                              {"flac", 44100, 16, 0, 1},
                              {"ogg", 48000, 0, 192, 2},
                              {"ogg", 22050, 0, 64, 1},
                              {"mp3", 48000, 0, 320, 2},
                              {"mp3", 44100, 0, 128, 1},
                              {"mp3", 22050, 0, 64, 1}}) {
        ExportOptions o;
        o.format = c.f;
        o.sr = c.sr;
        o.bits = c.bits;
        o.kbps = c.kbps;
        o.ch = c.ch;
        std::string p = T + "x." + c.f;
        ExportSource s(t, o, {});
        int64_t n = encodeFile(s, o, p, {});
        CHECK(n == s.total(), "%s frames", c.f);
        std::string fm, info;
        int fd = open(p.c_str(), O_RDONLY);
        CHECK(decodeNative(fd, T + "dec", 0, 0, {}, fm, info), "decode %s", c.f);
        close(fd);
        PcmFile d(T + "dec");
        CHECK(d.sr() == c.sr && d.channels() == c.ch && d.frames() == n, "%s %d/%d/%lld want %lld", c.f, d.sr(),
              d.channels(), (long long)d.frames(), (long long)n);
        if (c.sr == sr) {
            Buf y;
            d.read(0, (size_t)n, y);
            double e = 0;
            for (size_t i = 0; i < v.size(); i++) {
                double q = y.ch[0][i] - v.ch[0][i];
                e += q * q;
            }
            double snr = powToDb(power(v.ch[0])) - powToDb(e / v.size());
            CHECK(snr > (c.f[0] == 'o' ? 15 : c.f[0] == 'm' ? 25 : 95), "%s snr %.1f", c.f, snr);
        }
    }
    Buf hot = sine(1, sr, 1.8f, 440, sr);
    auto h = std::make_shared<Timeline>(sr, 1);
    h->setAsset(0, store(hot, sr, "hot"), nullptr);
    h->setClips({{0, 0, sr, 0, 0, 0}});
    ExportOptions o;
    o.bits = 16;
    ExportSource s(h, o, {});
    encodeFile(s, o, T + "x.wav", {});
    std::string a, b;
    int fd = open((T + "x.wav").c_str(), O_RDONLY);
    decodeNative(fd, T + "dec", 0, 0, {}, a, b);
    close(fd);
    PcmFile d(T + "dec");
    Buf y;
    d.read(0, sr, y);
    float m = 0;
    for (float x : y.ch[0]) m = std::max(m, std::fabs(x));
    CHECK(m < 0.995f, "export never clips: %.4f", m);
    std::ofstream(T + "junk") << "this is not audio at all, really";
    fd = open((T + "junk").c_str(), O_RDONLY);
    CHECK(!decodeNative(fd, T + "dec", 0, 0, {}, a, b), "junk refused");
    close(fd);
}
static std::string slurp(const std::string& p) {
    std::ifstream f(p, std::ios::binary);
    return std::string((std::istreambuf_iterator<char>(f)), {});
}
static void testAi(const std::string& d) {
    auto e = slurp(d + "/enc.onnx"), r = slurp(d + "/erb_dec.onnx"), q = slurp(d + "/df_dec.onnx");
    auto m = std::make_shared<DfnModel>(e.data(), e.size(), r.data(), r.size(), q.data(), q.size(), 2);
    for (int sr : {48000, 44100, 16000}) {
        size_t n = sr * 9 + 5;
        Buf v = voice(2, n, sr), w = noise(2, n, 0.004f), x = v;
        for (int c = 0; c < 2; c++)
            for (size_t i = 0; i < n; i++) x.ch[c][i] += w.ch[c][i];
        ChainContext cx;
        Analysis a;
        a.s.set("speechDb", -22);
        cx.analysis = &a;
        cx.dfn = m;
        Chain c(sr, 2, Params::parse("ai.on=1;ai.amount=60"), cx, false);
        Buf y = runChain(c, x, {8192, 100});
        CHECK(y.size() == n, "ai length sr %d: %zu want %zu", sr, y.size(), n);
        if (y.size() != n) continue;
        int l = lagOf(v.ch[0], y.ch[0], sr);
        CHECK(l == 0, "ai lag %d at %d", l, sr);
    }
    bool threw = false;
    try {
        DfnModel bad("xx", 2, "xx", 2, "xx", 2, 1);
    } catch (std::exception&) {
        threw = true;
    }
    CHECK(threw, "broken model is reported");
}
int main(int c, char** v) {
    std::string only = c > 2 ? v[2] : "";
    auto run = [&](const char* n, std::function<void()> f) {
        if (!only.empty() && only != n) return;
        try {
            f();
        } catch (std::exception& e) {
            fails++;
            printf("FAIL %s threw %s\n", n, e.what());
        }
        printf("%-10s done\n", n);
        fflush(stdout);
    };
    run("fft", testFft);
    run("resample", testResampler);
    run("denoise", testDenoise);
    run("levels", testLevels);
    run("humeq", testHumAndEq);
    run("timeline", testTimeline);
    run("recovery", testRecovery);
    run("codecs", testCodecs);
    run("mp3", testMp3);
    run("packets", testPackets);
    run("alignA", [] {
        testAlignment(48000, 2);
        testAlignment(16000, 1);
    });
    run("alignB", [] {
        testAlignment(44100, 1);
        testAlignment(8000, 1);
    });
    run("alignC", [] { testAlignment(96000, 1); });
    if (c > 1 && std::string(v[1]) != "-") run("ai", [&] { testAi(v[1]); });
    if (system(("rm -f " + T + "*").c_str())) {
    }
    printf("%d checks, %d failures\n", checks, fails);
    return fails != 0;
}
