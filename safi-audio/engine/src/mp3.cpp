#include "parallel.h"
#include "pcm.h"
#include <sys/stat.h>
#include <unistd.h>
#include <map>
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
    const int64_t total = (int64_t)(first.d.samples / c), chunk = (int64_t)sr * 10;
    const int jobs = (int)((total + chunk - 1) / chunk);
    if (total <= 0) return false;
    if (threads <= 0) threads = usefulThreads();
    threads = std::min(threads, jobs);
    PcmWriter w(out, sr, c, 24, 0, rate, ch);

    std::mutex m;
    std::condition_variable cv;
    std::map<int, Vec> ready;
    int next = 0, written = 0;
    bool stop = false, bad = false;
    auto work = [&] {
        try {
            Mp3 dec(fd, first);
            while (true) {
                int j;
                {
                    std::unique_lock<std::mutex> l(m);
                    cv.wait(l, [&] { return stop || next >= jobs || next < written + threads + 2; });
                    if (stop || next >= jobs) return;
                    j = next++;
                }
                const int64_t from = j * chunk, n = std::min(chunk, total - from);
                // Frames too damaged to decode stay silent, so that everything after them keeps its place.
                Vec x((size_t)(n * c), 0.f);
                bool ok = mp3dec_ex_seek(&dec.d, (uint64_t)(from * c)) == 0;
                if (ok) mp3dec_ex_read(&dec.d, x.data(), x.size());
                ok = ok && dec.d.last_error != MP3D_E_DECODE;
                std::lock_guard<std::mutex> l(m);
                if (!ok) bad = stop = true;
                ready[j] = std::move(x);
                cv.notify_all();
            }
        } catch (...) {
            std::lock_guard<std::mutex> l(m);
            bad = stop = true;
            cv.notify_all();
        }
    };
    struct Pool {
        std::vector<std::thread> t;
        std::function<void()> halt;
        ~Pool() {
            halt();
            for (auto& x : t) x.join();
        }
    } pool;
    pool.halt = [&] {
        std::lock_guard<std::mutex> l(m);
        stop = true;
        cv.notify_all();
    };
    for (int i = 0; i < threads; i++) pool.t.emplace_back(work);
    Buf b(c);
    for (int j = 0; j < jobs; j++) {
        Vec x;
        {
            std::unique_lock<std::mutex> l(m);
            cv.wait(l, [&] { return bad || ready.count(j); });
            if (bad) return false;
            x = std::move(ready[j]);
            ready.erase(j);
        }
        const size_t n = x.size() / c;
        b.clear();
        b.resize(n);
        for (int k = 0; k < c; k++)
            for (size_t i = 0; i < n; i++) b.ch[k][i] = x[i * c + k];
        w.write(b);
        {
            std::lock_guard<std::mutex> l(m);
            written = j + 1;
        }
        cv.notify_all();
        if (pr && !pr((float)(j + 1) / jobs)) throw Cancelled();
    }
    w.finish();
    format = first.d.info.layer == 3 ? "MP3" : "MP2";
    info = std::to_string(sr) + ";" + std::to_string(c) + ";0";
    return true;
}
}  // namespace safi
