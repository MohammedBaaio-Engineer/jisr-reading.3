#include "pieces.h"
#include "pcm.h"
#include <sys/stat.h>
#include <unistd.h>
#define MINIMP3_FLOAT_OUTPUT
#define MINIMP3_IMPLEMENTATION
#define MINIMP3_NO_STDIO
#include "../third_party/minimp3/minimp3_ex.h"
namespace safi {
namespace {
struct FdIo {
    int fd;
    uint64_t pos = 0;
    mp3dec_io_t io{};
    explicit FdIo(int f) : fd(f) {
        io.read = [](void* b, size_t n, void* u) {
            auto& s = *(FdIo*)u;
            size_t got = 0;
            while (got < n) {
                ssize_t r = pread64(s.fd, (char*)b + got, n - got, (int64_t)(s.pos + got));
                if (r <= 0) break;
                got += (size_t)r;
            }
            s.pos += got;
            return got;
        };
        io.seek = [](uint64_t p, void* u) {
            ((FdIo*)u)->pos = p;
            return 0;
        };
        io.read_data = io.seek_data = this;
    }
    FdIo(const FdIo&) = delete;
};
/** A decoder with its own file position and input buffer; clones share the frame index of the first one. */
struct Mp3 {
    FdIo io;
    mp3dec_ex_t d{};
    std::vector<uint8_t> in;
    bool owner = false;
    explicit Mp3(int fd) : io(fd) { owner = mp3dec_ex_open_cb(&d, &io.io, MP3D_SEEK_TO_SAMPLE) == 0; }
    Mp3(int fd, const Mp3& o) : io(fd), d(o.d), in(o.d.file.size) {
        d.io = &io.io;
        d.file.buffer = in.data();
    }
    ~Mp3() {
        if (owner) mp3dec_ex_close(&d);
    }
};
/** Only streams that begin with an MPEG audio frame, after any ID3 tags and padding; anything else is left to the platform. */
bool startsAsMp3(int fd) {
    int64_t p = 0;
    uint8_t h[10];
    while (pread64(fd, h, 10, p) == 10 && !std::memcmp(h, "ID3", 3))
        p += 10 + ((h[6] & 127) << 21 | (h[7] & 127) << 14 | (h[8] & 127) << 7 | (h[9] & 127)) + (h[5] & 16 ? 10 : 0);
    std::vector<uint8_t> b(65536);
    ssize_t n = pread64(fd, b.data(), b.size(), p), i = 0;
    while (i < n && !b[i]) i++;
    return i + 4 <= n && b[i] == 0xFF && hdr_valid(&b[i]);
}
}  // namespace

bool decodeMp3(int fd, const std::string& out, int rate, int ch, const Progress& pr, std::string& format, std::string& info,
               int threads) {
    if (!startsAsMp3(fd)) return false;
    Mp3 first(fd);
    if (!first.owner || !first.d.info.hz || first.d.info.channels < 1) return false;
    if (pr && !pr(0)) throw Cancelled();
    // Seeking to a sample builds the frame index when the file's own header made it unnecessary for the length.
    if (mp3dec_ex_seek(&first.d, (uint64_t)first.d.info.channels) || !first.d.index.num_frames) return false;
    const int sr = first.d.info.hz, c = first.d.info.channels;
    // The length written in the file is trusted only as far as there are frames for it.
    const auto& idx = first.d.index;
    const int64_t there = (int64_t)(idx.frames[idx.num_frames - 1].sample / c) + 1152 - first.d.start_delay / c;
    const int64_t total = std::min((int64_t)(first.d.samples / c), there), chunk = (int64_t)sr * 10;
    const int jobs = (int)((total + chunk - 1) / chunk);
    if (total <= 0) return false;
    PcmWriter w(out, sr, c, 24, 0, rate, ch);

    auto worker = [&] {
        auto dec = std::make_shared<Mp3>(fd, first);
        return [&, dec](int j, Vec& x) {
            const int64_t from = j * chunk, n = std::min(chunk, total - from);
            // Frames too damaged to decode stay silent, so that everything after them keeps its place.
            x.assign((size_t)(n * c), 0.f);
            if (mp3dec_ex_seek(&dec->d, (uint64_t)(from * c))) return false;
            mp3dec_ex_read(&dec->d, x.data(), x.size());
            return dec->d.last_error != MP3D_E_DECODE;
        };
    };
    if (!decodePieces(jobs, threads, c, worker, w, pr)) return false;
    w.finish();
    format = first.d.info.layer == 3 ? "MP3" : "MP2";
    info = std::to_string(sr) + ";" + std::to_string(c) + ";0";
    return true;
}
}  // namespace safi
