#include "engine.h"
#include <numeric>
#include "parallel.h"
namespace safi {
float thirdHz(int i) { return 1000.f * std::pow(2.f, (i - 12) / 3.f); }

static float pct(Vec v, float p) {
    if (v.empty()) return -120;
    size_t i = std::min(v.size() - 1, (size_t)(p * v.size()));
    std::nth_element(v.begin(), v.begin() + i, v.end());
    return v[i];
}

void Analysis::save(const std::string& path) const {
    FILE* f = fopen(path.c_str(), "wb");
    if (!f) throw std::runtime_error("cannot write analysis");
    auto wr = [&](const void* p, uint32_t n, size_t sz) {
        fwrite(&n, 4, 1, f);
        fwrite(p, sz, n, f);
    };
    std::string t = s.str();
    fwrite("SAFIANL2", 8, 1, f);
    wr(t.data(), (uint32_t)t.size(), 1);
    wr(noisePsd.data(), (uint32_t)noisePsd.size(), 4);
    wr(ltas.data(), (uint32_t)ltas.size(), 4);
    wr(humDb.data(), (uint32_t)humDb.size(), 4);
    if (fclose(f)) throw std::runtime_error("cannot write analysis");
}
Analysis Analysis::load(const std::string& path) {
    FILE* f = fopen(path.c_str(), "rb");
    if (!f) throw std::runtime_error("no analysis");
    char m[8];
    bool ok = fread(m, 8, 1, f) == 1 && !std::memcmp(m, "SAFIANL2", 8);
    auto len = [&] {
        uint32_t n = 0;
        if (fread(&n, 4, 1, f) != 1 || n > 100000) {
            ok = false;
            n = 0;
        }
        return n;
    };
    Analysis a;
    std::string t(ok ? len() : 0, 0);
    if (ok && !t.empty()) ok = fread(&t[0], 1, t.size(), f) == t.size();
    a.s = Params::parse(t);
    for (Vec* v : {&a.noisePsd, &a.ltas, &a.humDb}) {
        if (!ok) break;
        v->resize(len());
        if (!v->empty()) ok = fread(v->data(), 4, v->size(), f) == v->size();
    }
    fclose(f);
    if (!ok) throw std::runtime_error("analysis is damaged");
    return a;
}

namespace {
struct Spectrum {
    int n, hop, bins;
    RealFft fft;
    Vec win, t;
    std::vector<cpx> y;
    explicit Spectrum(int sr) : n(stftSize(sr)), hop(n / 4), bins(n / 2 + 1), fft(n), win(n), t(n), y(bins) {
        for (int i = 0; i < n; i++) win[i] = (float)std::sqrt(0.5 - 0.5 * std::cos(2 * kPi * i / n));
    }
    void power(const Buf& b, size_t pos, Vec& p) {
        std::fill(p.begin(), p.end(), 0.f);
        for (auto& c : b.ch) {
            for (int i = 0; i < n; i++) t[i] = c[pos + i] * win[i];
            fft.forward(t.data(), y.data());
            for (int k = 0; k < bins; k++) p[k] += std::norm(y[k]);
        }
    }
};

void detectHum(PcmFile& f, int64_t from, int64_t to, Analysis& a) {
    const int sr = f.sr(), N = sr >= 32000 ? 65536 : sr >= 16000 ? 32768 : 16384;
    const double hz = (double)sr / N;
    const int maxB = std::min(N / 2, (int)(1100 / hz));
    a.humDb.assign(16, 0.f);
    if (to - from < N) return;
    int W = (int)std::min<int64_t>(48, std::max<int64_t>(1, 2 * (to - from) / N - 1));
    RealFft fft(N);
    Vec x(N);
    std::vector<cpx> y(N / 2 + 1);
    std::vector<Vec> sp(maxB, Vec());
    Buf b;
    for (int w = 0; w < W; w++) {
        f.read(from + (W > 1 ? (to - from - N) * w / (W - 1) : 0), N, b);
        double e = 0;
        for (int i = 0; i < N; i++) {
            float s = 0;
            for (auto& c : b.ch) s += c[i];
            e += s * s;
            x[i] = s * (float)(0.42 - 0.5 * std::cos(2 * kPi * i / N) + 0.08 * std::cos(4 * kPi * i / N));
        }
        if (e < 1e-8 * N) continue;
        fft.forward(x.data(), y.data());
        for (int k = 0; k < maxB; k++) sp[k].push_back(powToDb(std::norm(y[k])));
    }
    if (sp[0].empty()) return;
    Vec m(maxB);
    for (int k = 0; k < maxB; k++) m[k] = pct(sp[k], 0.3f);
    auto line = [&](double fr) {
        int c = (int)std::lround(fr / hz), r = std::max(2, (int)std::ceil(0.35 / hz));
        if (c + 40 >= maxB) return 0.f;
        float pk = -300;
        for (int k = c - 1; k <= c + 1; k++) pk = std::max(pk, m[k]);
        Vec s;
        int far = (int)(14 / hz);
        for (int k = std::max(1, c - far); k <= std::min(maxB - 1, c + far); k++)
            if (std::abs(k - c) > r + (int)(2 / hz)) s.push_back(m[k]);
        return pk - pct(s, 0.6f);
    };
    float best = 0;
    double bf = 0;
    for (double base : {50.0, 60.0})
        for (double d = -0.8; d <= 0.8; d += 0.05) {
            float s = 0;
            for (int h = 1; h <= 8; h++) s += clampv(line((base + d) * h) - 5, 0.f, 25.f) * (h == 1 ? 1.3f : 1);
            if (s > best) {
                best = s;
                bf = base + d;
            }
        }
    int strong = 0;
    float mx = 0;
    for (int h = 1; h <= 16; h++) {
        a.humDb[h - 1] = bf > 0 ? std::max(0.f, line(bf * h)) : 0;
        if (h <= 8 && a.humDb[h - 1] > 10) strong++;
        mx = std::max(mx, a.humDb[h - 1]);
    }
    bool hum = strong >= 2 || a.humDb[0] > 16 || a.humDb[1] > 18;
    a.s.set("hum", hum);
    a.s.set("humHz", hum ? (float)bf : 0);
    a.s.set("humDb", hum ? mx : 0);
}

float estimateT60(const Vec& env, float floorDb, float hopS) {
    // Free decays after speech offsets cannot be faster than the room.
    Vec slopes;
    const int n = (int)env.size();
    for (int i = 1; i + 6 < n; i++) {
        if (!(env[i] >= env[i - 1] && env[i] > env[i + 1]) || env[i] < floorDb + 12) continue;
        int j = i;
        while (j + 1 < n && env[j + 1] < env[j] + 0.4f && env[j + 1] > floorDb + 1.5f) j++;
        int a = i + 1, len = j - a + 1;
        if (len < 6 || env[a] - env[j] < 7) continue;
        double sx = 0, sy = 0, sxx = 0, sxy = 0;
        for (int k = a; k <= j; k++) {
            double x = (k - a) * hopS;
            sx += x;
            sy += env[k];
            sxx += x * x;
            sxy += x * env[k];
        }
        double sl = (len * sxy - sx * sy) / (len * sxx - sx * sx);
        if (sl < -10) slopes.push_back((float)-sl);
        i = j;
    }
    if (slopes.size() < 4) return 0;
    return clampv(60 / pct(slopes, 0.7f), 0.08f, 3.f);
}
}  // namespace

Vec captureProfile(PcmFile& f, int64_t from, int64_t to) {
    Spectrum s(f.sr());
    if (to - from < std::max<int64_t>(s.n * 2, f.sr() / 2)) throw std::runtime_error("selection too short");
    Vec p(s.bins), acc(s.bins, 0.f);
    Buf b;
    int n = 0;
    to = std::min(to, from + (int64_t)f.sr() * 60);
    for (int64_t q = from; q + s.n <= to; q += s.hop) {
        f.read(q, s.n, b);
        s.power(b, 0, p);
        for (int k = 0; k < s.bins; k++) acc[k] += p[k];
        n++;
    }
    for (auto& v : acc) v /= n;
    Vec o = acc;
    for (int k = 1; k + 1 < s.bins; k++) o[k] = 0.25f * acc[k - 1] + 0.5f * acc[k] + 0.25f * acc[k + 1];
    return o;
}

Analysis analyse(PcmFile& f, const Progress& pr, int64_t from, int64_t to) {
    to = std::min(to, f.frames());
    const int sr = f.sr(), ch = f.channels();
    Spectrum sp(sr);
    Analysis a;
    const float binHz = (float)sr / sp.n;
    const double norm = 2.0 / ((double)sp.n * sp.n * 0.5) / ch;  // summed bins -> mean square per channel
    constexpr int H = 170;
    std::vector<uint32_t> hist((size_t)sp.bins * H, 0);
    std::vector<double> sum(sp.bins, 0), sumAct(sp.bins, 0);
    int64_t nAct = 0;
    LoudnessMeter lm(sr, ch);
    Vec tot, mid, sib, low;
    Vec sm(sp.bins, 0.f);
    float runMax = -120;
    const size_t block = 1 << 18;
    Crew crew;
    std::vector<Spectrum> spectra(crew.size(), sp);
    std::vector<Vec> ps;
    std::vector<float> dbs;
    std::vector<char> active;
    Buf b(ch), r;
    int64_t pos = from;
    std::vector<int> run(ch, 0);
    std::vector<float> prev(ch, 0.f);
    float peak = 0;
    int64_t flat = 0, flatRuns = 0;
    float flatLv = 0;
    double dc = 0;
    auto band = [&](float lo, float hi) {
        return std::make_pair(std::max(1, (int)(lo / binHz)), std::min(sp.bins - 1, (int)(hi / binHz)));
    };
    auto bM = band(300, 4000), bS = band(5000, 10000), bL = band(20, 75);
    auto psum = [&](const Vec& p, std::pair<int, int> q) {
        double s = 0;
        for (int k = q.first; k <= q.second; k++) s += p[k];
        return s;
    };
    auto clipping = [&] {
        for (int c = 0; c < ch; c++)
            for (float x : r.ch[c]) {
                dc += x;
                float m = std::fabs(x);
                peak = std::max(peak, m);
                // Clipping: three or more practically identical samples at the running maximum.
                if (m > 0.2f && m >= peak * 0.985f && std::fabs(x - prev[c]) < 0.004f * peak) {
                    if (++run[c] == 2) {
                        flatRuns++;
                        if (m > flatLv * 1.02f) {
                            flatLv = m;
                            flatRuns = 1;
                        }
                    }
                    if (run[c] >= 2) flat++;
                } else
                    run[c] = 0;
                prev[c] = x;
            }
    };
    // Whole decibels above -120, clamped to [0, H): a rough logarithm corrected against exact limits.
    std::vector<float> limit(H + 1);
    for (int h = 0; h <= H; h++) limit[h] = (float)std::pow(10.0, (h - 120) / 10.0);
    auto level = [&](float x) {
        uint32_t u;
        std::memcpy(&u, &x, 4);
        const float m = (float)(u & 0x7FFFFF) / 8388608.f, l2 = (float)((int)(u >> 23) - 127) + m * (1.3465f - 0.3465f * m);
        int h = clampv((int)(l2 * 3.0103f + 120), 0, H - 1);
        while (h > 0 && x < limit[h]) h--;
        while (h < H - 1 && x >= limit[h + 1]) h++;
        return h;
    };
    // The spectra of a block are independent of each other, and so are the statistics of different bins.
    // Everything that depends on order stays in order, so the result is the same on any number of cores.
    constexpr int kFrames = 16, kBins = 64;
    while (pos < to) {
        size_t n = (size_t)std::min<int64_t>(block, to - pos);
        f.read(pos, n, r);
        pos += (int64_t)n;
        b.append(r);
        const int fr = b.size() >= (size_t)sp.n ? (int)((b.size() - sp.n) / sp.hop) + 1 : 0;
        if ((int)ps.size() < fr) ps.resize(fr, Vec(sp.bins));
        dbs.resize(fr);
        active.resize(fr);
        crew.run(2 + (fr + kFrames - 1) / kFrames, [&](int task, int who) {
            if (task == 0) return lm.add(r);
            if (task == 1) return clipping();
            for (int i = (task - 2) * kFrames; i < std::min(fr, (task - 1) * kFrames); i++)
                spectra[who].power(b, (size_t)i * sp.hop, ps[i]);
        });
        for (int i = 0; i < fr; i++) {
            const Vec& p = ps[i];
            double t = 0;
            for (int k = 1; k < sp.bins; k++) t += p[k];
            float db = dbs[i] = powToDb(t * norm);
            tot.push_back(db);
            mid.push_back(powToDb(psum(p, bM) * norm));
            sib.push_back(powToDb(psum(p, bS) * norm));
            low.push_back(powToDb(psum(p, bL) * norm));
            runMax = std::max(db, runMax - 0.02f);
            active[i] = db > runMax - 22;
            nAct += active[i];
        }
        crew.run((sp.bins + kBins - 1) / kBins, [&](int task, int) {
            const int k0 = task * kBins, k1 = std::min(sp.bins, k0 + kBins);
            for (int i = 0; i < fr; i++) {
                const float* p = ps[i].data();
                for (int k = k0; k < k1; k++) {
                    sm[k] += 0.3f * (p[k] - sm[k]);
                    sum[k] += p[k];
                    if (active[i]) sumAct[k] += p[k];
                }
                if (dbs[i] > -95)
                    for (int k = k0; k < k1; k++) hist[(size_t)k * H + level(sm[k])]++;
            }
        });
        b.dropFront((size_t)fr * sp.hop);
        if (pr && !pr(0.8f * (float)(pos - from) / (to - from))) throw Cancelled();
    }
    // Noise spectrum: low percentile of the smoothed periodogram, bias-corrected to the mean.
    a.noisePsd.resize(sp.bins);
    const float frac = 0.12f;
    for (int k = 0; k < sp.bins; k++) {
        uint64_t c = 0, n = 0;
        for (int h = 0; h < H; h++) n += hist[(size_t)k * H + h];
        int h = 0;
        for (; h < H; h++) {
            c += hist[(size_t)k * H + h];
            if (c >= frac * n) break;
        }
        a.noisePsd[k] = n ? (float)std::pow(10.0, (h - 120 + 0.5 + 2.6) / 10) : 1e-11f * sp.n;
    }
    Vec raw = a.noisePsd;
    for (int k = 1; k + 1 < sp.bins; k++) a.noisePsd[k] = 0.25f * raw[k - 1] + 0.5f * raw[k] + 0.25f * raw[k + 1];
    Vec live;
    for (float d : tot)
        if (d > -95) live.push_back(d);
    float floorDb = pct(live, 0.10f);
    double nf = 0;
    for (int k = 1; k < sp.bins; k++) nf += a.noisePsd[k];
    floorDb = std::max(-96.f, std::min(floorDb + 1, powToDb(nf * norm) + 1.5f));
    float hi = pct(live, 0.95f);
    double se = 0;
    int sn = 0, act = 0;
    for (float d : live)
        if (d > hi - 15 && d > floorDb + 6) {
            se += std::pow(10.0, d / 10);
            sn++;
        }
    for (float d : live)
        if (d > std::max(floorDb + 9, hi - 30)) act++;
    float speech = sn ? powToDb(se / sn) : hi;
    auto& s = a.s;
    // SNR inside the voice band, where masking matters.
    float mFloor = pct(mid, 0.10f), mHi = pct(mid, 0.93f), snr = clampv(mHi - mFloor, 0.f, 70.f);
    a.ltas.assign(kThirds, -100.f);
    for (int i = 0; i < kThirds; i++) {
        float fc = thirdHz(i);
        if (fc * 1.12f > sr / 2.f) continue;
        double e = 0;
        auto q =
            std::make_pair(std::max(1, (int)std::lround(fc / 1.1225f / binHz)), (int)std::lround(fc * 1.1225f / binHz));
        int cnt = 0;
        for (int k = q.first; k <= std::max(q.first, q.second) && k < sp.bins; k++) {
            e += std::max(0.0, sumAct[k] / std::max<int64_t>(nAct, 1) - a.noisePsd[k]);
            cnt++;
        }
        a.ltas[i] = powToDb(e / std::max(cnt, 1) * (fc * 0.2316f / binHz) * norm);
    }
    Vec sibHot;
    for (size_t i = 0; i < sib.size(); i++)
        if (sib[i] > mid[i] - 3 && sib[i] > speech - 25) sibHot.push_back(sib[i] - speech);
    double hiN = 0;
    auto bH = band(4500, sr * 0.45f);
    for (int k = bH.first; k <= bH.second; k++) hiN += a.noisePsd[k];
    double lo = 0;
    for (int k = bL.first; k <= bL.second; k++) lo += a.noisePsd[k];
    double all = 0, up = 0;
    for (int k = 1; k < sp.bins; k++) all += sum[k];
    {
        double acc = 0;
        int k = 1;
        for (; k < sp.bins; k++) {
            acc += sum[k];
            if (acc > 0.9995 * all) break;
        }
        up = k * binHz;
    }
    s.set("lufs", lm.integrated());
    s.set("truePeak", lm.truePeakDb());
    s.set("peak", lm.samplePeakDb());
    s.set("speechDb", speech);
    s.set("floorDb", floorDb);
    s.set("snr", snr);
    s.set("activePct", live.empty() ? 0 : 100.f * act / live.size());
    s.set("rumbleDb", powToDb(lo * norm));
    s.set("hissDb", powToDb(hiN * norm));
    s.set("bandwidth", (float)up);
    s.set("sibDb", sibHot.size() > 5 ? pct(sibHot, 0.9f) : -40.f);
    s.set("dc", (float)(dc / std::max<int64_t>(1, (to - from) * ch)));
    float minutes = (float)(to - from) / sr / 60;
    bool clipped = flatRuns >= std::max(4.f, 3 * minutes) && flatLv > 0.985f * peak * 0.98f;
    s.set("clipped", clipped);
    s.set("clipRuns", clipped ? (float)flatRuns : 0);
    s.set("clipLevel", clipped ? flatLv : 1.5f);
    s.set("t60", estimateT60(mid, std::max(mFloor, mHi - 45), (float)sp.hop / sr));
    detectHum(f, from, to, a);
    if (pr && !pr(0.9f)) throw Cancelled();
    {  // Click density on up to 40 s spread over the recording.
        ClickOptions o;
        o.click = 40;
        int parts = 5;
        int64_t len = std::min<int64_t>((to - from) / parts, sr * 8);
        int64_t ev = 0, tn = 0;
        if (len > sr / 4) {
            std::vector<int64_t> found(parts, 0);
            crew.run(parts, [&](int i, int) {
                ClickRepair cr(sr, ch, o);
                Buf x, y(ch);
                f.read(from + (to - from - len) * i / std::max(1, parts - 1), (size_t)len, x);
                cr.process(x, y);
                cr.flush(y);
                found[i] = cr.events();
            });
            for (int64_t e : found) ev += e;
            tn = len * parts;
        }
        s.set("clicks", tn ? (float)ev * 60 * sr / tn / ch : 0);
    }
    float q = clampv(snr / 40, 0.f, 1.f) * 60 + clampv(1 - (s.get("t60") - 0.25f) / 0.8f, 0.f, 1.f) * 25 +
              (clipped ? 0 : 8) + clampv((float)up / 8000, 0.f, 1.f) * 7;
    s.set("clarity", q);
    if (pr) pr(1);
    return a;
}

Params autoSettings(const Analysis& a, bool ai) {
    const auto& s = a.s;
    Params p;
    const float snr = s.get("snr"), speech = s.get("speechDb"), nyq = s.get("bandwidth");
    if (s.on("clipped")) {
        p.set("click.on", 1);
        p.set("click.declip", 1);
        p.set("why.declip", s.get("clipRuns"));
    }
    if (s.get("clicks") > 45) {
        p.set("click.on", 1);
        p.set("click.click", 45);
        p.set("click.crackle", s.get("clicks") > 150 ? 40 : 0);
        p.set("why.click", s.get("clicks"));
    }
    if (s.on("hum")) {
        p.set("hum.on", 1);
        p.set("hum.amount", clampv(s.get("humDb") * 2.2f, 40.f, 90.f));
        p.set("why.hum", s.get("humHz"));
    }
    float rumble = s.get("rumbleDb");
    if (rumble > speech - 30 || std::fabs(s.get("dc")) > 0.003f) {
        p.set("rumble.on", 1);
        p.set("rumble.freq", rumble > speech - 18 ? 80 : 65);
        p.set("why.rumble", rumble);
    }
    if (snr < 42) {
        p.set("why.noise", snr);
        if (ai && snr < 36) {
            p.set("ai.on", 1);
            p.set("ai.amount", clampv(74 - snr * 1.1f, 40.f, 72.f));
        } else {
            p.set("nr.on", 1);
            p.set("nr.amount", snr > 32 ? 32 : snr > 22 ? 48 : 60);
            if (s.get("hissDb") > s.get("floorDb") - 5) p.set("nr.hiss", 35);
            if (rumble > s.get("floorDb") - 6) p.set("nr.fan", 30);
        }
    }
    float t = s.get("t60");
    if (t > 0.38f && snr > 18) {
        p.set("rv.on", 1);
        p.set("rv.echo", clampv((t - 0.3f) * 300, 25.f, 70.f));
        p.set("rv.amount", clampv((t - 0.3f) * 170, 12.f, 45.f));
        p.set("why.reverb", t);
    }
    if (s.get("sibDb") > -7) {
        p.set("deess.on", 1);
        p.set("deess.amount", clampv(30 + (s.get("sibDb") + 7) * 5, 30.f, 60.f));
        p.set("why.sib", s.get("sibDb"));
    }
    // Dull or boomy recordings get a gentle tilt towards the average speech spectrum.
    auto avg = [&](int i0, int i1) {
        float m = 0;
        for (int i = i0; i <= i1; i++) m += a.ltas[i];
        return m / (i1 - i0 + 1);
    };
    float dull = (avg(9, 13) - avg(16, 19)) - 10.5f;
    if (nyq > 5000 && dull > 6.5f) {
        p.set("voice.on", 1);
        p.set("voice.balance", clampv(dull * 4, 20.f, 50.f));
        p.set("voice.clarity", 20);
        p.set("why.dull", dull);
    }
    float l = s.get("lufs");
    if (l > -69 && std::fabs(l + 16) > 2) {
        p.set("loud.on", 1);
        p.set("loud.target", -16);
        p.set("why.loud", l);
    }
    p.set("lim.on", 1);
    p.set("lim.ceiling", -1);
    return p;
}
}  // namespace safi
