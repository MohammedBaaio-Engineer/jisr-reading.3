#include "timeline.h"
namespace safi {
void Timeline::setAsset(int id, std::shared_ptr<PcmFile> o, std::shared_ptr<PcmFile> p) {
    if (o->sr() != sr_ || o->channels() != ch_) throw std::runtime_error("recording does not match the project format");
    if (p && (p->frames() != o->frames() || p->channels() != ch_))
        throw std::runtime_error("processed audio is out of sync");
    a_[id] = {std::move(o), std::move(p)};
}
void Timeline::setClips(std::vector<Clip> c) {
    at_.assign(1, 0);
    total_ = 0;
    c_.clear();
    for (auto& k : c) {
        auto i = a_.find(k.asset);
        if (i == a_.end()) throw std::runtime_error("clip refers to a missing recording");
        if (k.start < 0 || k.len <= 0 || k.start + k.len > i->second.first->frames())
            throw std::runtime_error("clip outside its recording");
        k.fadeIn = clampv<int64_t>(k.fadeIn, 0, k.len);
        k.fadeOut = clampv<int64_t>(k.fadeOut, 0, k.len);
        c_.push_back(k);
        total_ += k.len;
        at_.push_back(total_);
    }
}
const PcmFile* Timeline::file(int asset, int variant) const {
    auto& p = a_.at(asset);
    return variant && p.second ? p.second.get() : p.first.get();
}
size_t Timeline::find(int64_t pos) const {
    return (size_t)(std::upper_bound(at_.begin(), at_.end(), pos) - at_.begin()) - 1;
}
void Timeline::read(int64_t pos, size_t n, int variant, Buf& out) const {
    out = Buf(ch_, n);
    int64_t end = std::min<int64_t>(pos + (int64_t)n, total_), p = std::max<int64_t>(pos, 0);
    Buf b(ch_);
    const int64_t seam = std::max(1, sr_ / 400);
    while (p < end) {
        size_t i = find(p);
        const Clip& c = c_[i];
        int64_t off = p - at_[i];
        size_t m = (size_t)std::min<int64_t>(end - p, c.len - off);
        file(c.asset, variant)->read(c.start + off, m, b);
        // 2.5 ms edge ramps only where the join is a real cut, so that edits never click.
        bool joinL = i == 0 ? c.start == 0
                            : c_[i - 1].asset == c.asset && c_[i - 1].start + c_[i - 1].len == c.start &&
                                  c_[i - 1].gainDb == c.gainDb;
        bool joinR = i + 1 == c_.size() ? c.start + c.len == file(c.asset, 0)->frames()
                                        : c_[i + 1].asset == c.asset && c.start + c.len == c_[i + 1].start &&
                                              c_[i + 1].gainDb == c.gainDb;
        const int64_t sm = std::min(seam, c.len / 2);
        const float g = dbToLin(c.gainDb);
        for (int q = 0; q < ch_; q++) {
            float* d = out.ch[q].data() + (p - pos);
            for (size_t j = 0; j < m; j++) d[j] = b.ch[q][j] * g;
        }
        auto ramp = [&](int64_t len, bool left, bool smooth) {
            if (len <= 0) return;
            int64_t a = left ? 0 : c.len - len, e = left ? len : c.len;
            for (int64_t t = std::max(a, off); t < std::min(e, off + (int64_t)m); t++) {
                float x = left ? (t + 0.5f) / len : (c.len - t - 0.5f) / len;
                float v = smooth ? 0.5f - 0.5f * std::cos((float)kPi * x) : x;
                for (int q = 0; q < ch_; q++) out.ch[q][(size_t)(p - pos + t - off)] *= v;
            }
        };
        ramp(c.fadeIn, true, true);
        ramp(c.fadeOut, false, true);
        if (!joinL && c.fadeIn < sm) ramp(sm, true, false);
        if (!joinR && c.fadeOut < sm) ramp(sm, false, false);
        p += (int64_t)m;
    }
}
void Timeline::peaks(double start, double fpc, int cols, int variant, int16_t* mm) const {
    std::fill(mm, mm + 2 * cols, (int16_t)0);
    int x = 0;
    while (x < cols) {
        double p = start + x * fpc;
        if (p < 0) {
            x++;
            continue;
        }
        if (p >= total_) break;
        size_t i = find((int64_t)p);
        const Clip& c = c_[i];
        int x1 = x + 1;
        while (x1 < cols && start + x1 * fpc < at_[i + 1]) x1++;
        file(c.asset, variant)->peaks(c.start + (p - at_[i]), fpc, x1 - x, mm + 2 * x);
        const float g = dbToLin(c.gainDb);
        for (int k = x; k < x1; k++) {
            double t = start + (k + 0.5) * fpc - at_[i];
            float f = g;
            if (t < c.fadeIn) f *= 0.5f - 0.5f * std::cos((float)(kPi * std::max(t, 0.0) / c.fadeIn));
            if (c.len - t < c.fadeOut) f *= 0.5f - 0.5f * std::cos((float)(kPi * std::max(c.len - t, 0.0) / c.fadeOut));
            if (f != 1)
                for (int q = 0; q < 2; q++) mm[2 * k + q] = (int16_t)clampv(mm[2 * k + q] * f, -32767.f, 32767.f);
        }
        x = x1;
    }
}
std::vector<int64_t> Timeline::silences(int64_t from, int64_t to, float thr, int minMs, int keepMs, int variant,
                                        const Progress& pr) const {
    from = std::max<int64_t>(from, 0);
    to = std::min(to, total_);
    const int h = sr_ / 100;
    std::vector<int64_t> r;
    int64_t run = -1;
    Buf b;
    const float th = (float)std::pow(10.0, thr / 10);
    const int64_t keep = (int64_t)keepMs * sr_ / 1000, mn = (int64_t)minMs * sr_ / 1000;
    auto close = [&](int64_t e) {
        if (run >= 0 && e - run >= mn) {
            int64_t a = run > from ? run + keep : run, z = e < to ? e - keep : e;
            if (z - a > h) {
                r.push_back(a);
                r.push_back(z);
            }
        }
        run = -1;
    };
    for (int64_t p = from; p < to; p += h * 100) {
        read(p, (size_t)std::min<int64_t>(h * 100, to - p), variant, b);
        for (size_t i = 0; i < b.size(); i += h) {
            double e = 0;
            size_t m = std::min(b.size(), i + h);
            for (auto& c : b.ch) {
                double q = 0;
                for (size_t j = i; j < m; j++) q += c[j] * c[j];
                e = std::max(e, q / (m - i));
            }
            if (e < th) {
                if (run < 0) run = p + (int64_t)i;
            } else
                close(p + (int64_t)i);
        }
        if (pr && !pr((float)(p - from) / (to - from))) throw Cancelled();
    }
    close(to);
    return r;
}

ExportSource::ExportSource(std::shared_ptr<Timeline> t, ExportOptions o, const Progress& pr) : t_(std::move(t)), o_(o) {
    end_ = o.to < 0 ? t_->frames() : std::min(o.to, t_->frames());
    pos_ = o_.from = clampv<int64_t>(o.from, 0, end_);
    ch_ = o.ch > 0 ? o.ch : t_->channels();
    if (o_.sr <= 0) o_.sr = t_->sr();
    total_ = Resampler::outLength(end_ - pos_, t_->sr(), o_.sr);
    auto fresh = [&] {
        rs_.reset();
        if (o_.sr != t_->sr()) rs_ = std::make_unique<Resampler>(t_->sr(), o_.sr, ch_);
        pos_ = o_.from;
        ended_ = false;
    };
    // First pass measures the exact programme that will be encoded, so gain and limiting are applied only if needed.
    fresh();
    LoudnessMeter m(o_.sr, ch_);
    Buf b(ch_);
    while (true) {
        b.clear();
        bool more = next(b);
        m.add(b);
        if (pr && !pr(progress())) throw Cancelled();
        if (!more) break;
    }
    float g = 0;
    if (o_.normalise && m.integrated() > -69) g = clampv(o_.targetLufs - m.integrated(), -30.f, 30.f);
    float ceil = o_.normalise ? o_.ceilingDb : std::min(-0.1f, std::max(o_.ceilingDb, -0.1f));
    fresh();
    if (m.truePeakDb() + g > (o_.normalise ? ceil : 0.0f) && !(m.samplePeakDb() + g <= 0 && !o_.normalise))
        lim_ = std::make_unique<TruePeakLimiter>(o_.sr, ch_, ceil, 80, g);
    else if (g != 0)
        gain_ = std::make_unique<Gain>(g);
}
void ExportSource::pull(Buf& b) {
    size_t n = (size_t)std::min<int64_t>(16384, end_ - pos_);
    Buf r;
    t_->read(pos_, n, o_.variant, r);
    pos_ += (int64_t)n;
    const int tc = t_->channels();
    b = Buf(ch_, n);
    for (size_t i = 0; i < n; i++)
        if (tc == ch_)
            for (int c = 0; c < ch_; c++) b.ch[c][i] = r.ch[c][i];
        else if (ch_ == 1)
            b.ch[0][i] = 0.5f * (r.ch[0][i] + r.ch[1][i]);
        else
            for (auto& c : b.ch) c[i] = r.ch[0][i];
}
bool ExportSource::next(Buf& out) {
    if (ended_) return false;
    Buf b(ch_);
    if (pos_ < end_) pull(b);
    bool last = pos_ >= end_;
    if (last) ended_ = true;
    if (rs_) {
        Buf y(ch_);
        rs_->process(b, y);
        if (last) rs_->flush(y);
        b = std::move(y);
    }
    if (gain_) {
        Buf y(ch_);
        gain_->process(b, y);
        b = std::move(y);
    }
    if (lim_) {
        Buf y(ch_);
        lim_->process(b, y);
        if (last) lim_->flush(y);
        b = std::move(y);
    }
    out.append(b);
    return !last;
}
}  // namespace safi
