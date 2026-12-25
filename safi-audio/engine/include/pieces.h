#pragma once
#include <map>
#include "parallel.h"
#include "pcm.h"
namespace safi {
/**
 * Decodes numbered pieces of a file on several threads and writes them in order. make() is called once per thread and
 * returns f(piece, samples) -> bool, which fills interleaved samples; false or an exception ends the whole run with false.
 */
template <class Make>
bool decodePieces(int jobs, int threads, int c, const Make& make, PcmWriter& w, const Progress& pr) {
    if (threads <= 0) threads = usefulThreads();
    threads = std::min(threads, jobs);
    std::mutex m;
    std::condition_variable cv;
    std::map<int, Vec> ready;
    int next = 0, written = 0;
    bool stop = false, bad = false;
    auto work = [&] {
        try {
            auto f = make();
            while (true) {
                int j;
                {
                    std::unique_lock<std::mutex> l(m);
                    cv.wait(l, [&] { return stop || next >= jobs || next < written + threads + 2; });
                    if (stop || next >= jobs) return;
                    j = next++;
                }
                Vec x;
                const bool ok = f(j, x);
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
    return true;
}
}  // namespace safi
