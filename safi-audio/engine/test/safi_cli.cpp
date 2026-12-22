// Desktop driver for the same engine that ships in the app: used for listening and measurements.
#include <fcntl.h>
#include <unistd.h>
#include <chrono>
#include <fstream>
#include <iostream>
#include "timeline.h"
using namespace safi;
static std::string slurp(const std::string& p) {
    std::ifstream f(p, std::ios::binary);
    return std::string((std::istreambuf_iterator<char>(f)), {});
}
int main(int c, char** v) {
    if (c < 4) {
        std::cerr << "safi_cli in.(wav|flac|ogg) out.wav params|auto|autodsp [modelDir] [noiseFrom:noiseTo]\n";
        return 2;
    }
    try {
        std::string tmp = std::string(v[2]) + ".work", fmt, info;
        int fd = open(v[1], O_RDONLY);
        if (!decodeNative(fd, tmp, 0, 0, {}, fmt, info)) throw std::runtime_error("unsupported input");
        close(fd);
        auto in = std::make_shared<PcmFile>(tmp);
        auto t0 = std::chrono::steady_clock::now();
        auto el = [&] {
            double s = std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count();
            t0 = std::chrono::steady_clock::now();
            return s;
        };
        Analysis a = analyse(*in, {});
        std::cout << "analysis " << a.s.str() << "\n";
        double ta = el();
        std::shared_ptr<DfnModel> m;
        std::string mode = v[3];
        if (c > 4 && std::string(v[4]) != "-") {
            std::string d = v[4];
            auto e = slurp(d + "/enc.onnx"), r = slurp(d + "/erb_dec.onnx"), f = slurp(d + "/df_dec.onnx");
            m = std::make_shared<DfnModel>(e.data(), e.size(), r.data(), r.size(), f.data(), f.size(), 2);
        }
        Params p = mode == "auto"      ? autoSettings(a, m != nullptr)
                   : mode == "autodsp" ? autoSettings(a, false)
                                       : Params::parse(mode);
        std::cout << "params " << p.str() << "\n";
        Vec prof;
        if (c > 5) {
            double x, y;
            sscanf(v[5], "%lf:%lf", &x, &y);
            prof = captureProfile(*in, (int64_t)(x * in->sr()), (int64_t)(y * in->sr()));
        }
        ChainContext cx;
        cx.analysis = &a;
        cx.dfn = m;
        cx.profile = &prof;
        std::string o = tmp + "2";
        el();
        auto r = renderFile(*in, o, tmp + "3", p, cx, mode.rfind("auto", 0) == 0, {});
        double tr = el();
        double dur = (double)in->frames() / in->sr();
        std::cout << "report " << r.str() << "\nspeed analysis " << dur / ta << "x render " << dur / tr << "x\n";
        auto pf = std::make_shared<PcmFile>(o);
        auto tl = std::make_shared<Timeline>(in->sr(), in->channels());
        tl->setAsset(0, in, pf);
        tl->setClips({Clip{0, 0, in->frames()}});
        ExportOptions eo;
        eo.sr = in->sr();
        eo.bits = 32;
        ExportSource s(tl, eo, {});
        encodeFile(s, eo, v[2], {});
        for (auto x : {"", "2", "3"}) {
            unlink((tmp + x).c_str());
            unlink((tmp + x + ".pk").c_str());
        }
    } catch (std::exception& e) {
        std::cerr << "error: " << e.what() << "\n";
        return 1;
    }
}
