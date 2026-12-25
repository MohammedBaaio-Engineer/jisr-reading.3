#pragma once
#include <condition_variable>
#include <functional>
#include <mutex>
#include <thread>
#include <vector>
namespace safi {
/** Threads worth using for one job: the caller included, one core left for the rest of the phone. */
inline int usefulThreads() {
    int n = (int)std::thread::hardware_concurrency() - 1;
    return n < 1 ? 1 : n > 6 ? 6 : n;
}
/** A fixed crew of threads that runs numbered tasks and returns when all are done. */
class Crew {
public:
    explicit Crew(int threads = usefulThreads()) {
        for (int i = 1; i < threads; i++) t_.emplace_back([this, i] { loop(i); });
    }
    ~Crew() {
        {
            std::lock_guard<std::mutex> l(m_);
            quit_ = true;
        }
        go_.notify_all();
        for (auto& x : t_) x.join();
    }
    Crew(const Crew&) = delete;
    int size() const { return (int)t_.size() + 1; }
    /** f(task, thread) for every task in [0, n); tasks must not throw. */
    void run(int n, const std::function<void(int, int)>& f) {
        std::unique_lock<std::mutex> l(m_);
        f_ = &f;
        n_ = n;
        next_ = 0;
        left_ = n;
        go_.notify_all();
        work(l, 0);
        done_.wait(l, [&] { return left_ == 0; });
        n_ = 0;
        f_ = nullptr;
    }

private:
    void work(std::unique_lock<std::mutex>& l, int who) {
        while (next_ < n_) {
            int k = next_++;
            auto* f = f_;
            l.unlock();
            (*f)(k, who);
            l.lock();
            if (--left_ == 0) done_.notify_all();
        }
    }
    void loop(int who) {
        std::unique_lock<std::mutex> l(m_);
        while (true) {
            go_.wait(l, [&] { return quit_ || next_ < n_; });
            if (quit_) return;
            work(l, who);
        }
    }
    std::mutex m_;
    std::condition_variable go_, done_;
    std::vector<std::thread> t_;
    const std::function<void(int, int)>* f_ = nullptr;
    int n_ = 0, next_ = 0, left_ = 0;
    bool quit_ = false;
};
}  // namespace safi
