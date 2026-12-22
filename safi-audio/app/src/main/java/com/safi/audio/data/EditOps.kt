package com.safi.audio.data

/** Pure clip-list arithmetic behind every editing tool. Positions are timeline frames; ranges are half open. */
object EditOps {
    fun total(c: List<Clip>) = c.sumOf { it.len }

    /** Clips covering [from, to), with fades kept only on edges that survive. */
    fun slice(c: List<Clip>, from: Long, to: Long): List<Clip> {
        val out = ArrayList<Clip>(); var at = 0L
        for (k in c) {
            val a = maxOf(from, at); val b = minOf(to, at + k.len)
            if (b > a) {
                val cutL = a - at; val cutR = at + k.len - b
                out += k.copy(start = k.start + cutL, len = b - a, fadeIn = (k.fadeIn - cutL).coerceIn(0, b - a).takeIf { cutL == 0L } ?: 0, fadeOut = k.fadeOut.coerceAtMost(b - a).takeIf { cutR == 0L } ?: 0)
            }
            at += k.len
        }
        return out
    }

    fun delete(c: List<Clip>, from: Long, to: Long) = slice(c, 0, from) + slice(c, to, total(c))
    fun insert(c: List<Clip>, at: Long, what: List<Clip>) = slice(c, 0, at) + what + slice(c, at, total(c))
    fun split(c: List<Clip>, at: Long) = if (at <= 0 || at >= total(c)) c else slice(c, 0, at) + slice(c, at, total(c))

    /** Removes several ranges at once (silence removal). */
    fun deleteAll(c: List<Clip>, ranges: List<LongRange>): List<Clip> {
        var out = c
        for (r in ranges.sortedByDescending { it.first }) out = delete(out, r.first, r.last + 1)
        return out
    }

    fun move(c: List<Clip>, index: Int, to: Int): List<Clip> = c.toMutableList().apply { add(to.coerceIn(0, size - 1), removeAt(index)) }

    /** Joins neighbours that are contiguous in the same recording and share a gain. */
    fun join(c: List<Clip>): List<Clip> {
        val out = ArrayList<Clip>()
        for (k in c) {
            val p = out.lastOrNull()
            if (p != null && p.asset == k.asset && p.end == k.start && p.gainDb == k.gainDb && p.fadeOut == 0L && k.fadeIn == 0L) out[out.lastIndex] = p.copy(len = p.len + k.len, fadeOut = k.fadeOut) else out += k
        }
        return out
    }

    /** Fades the start of the range up; the range must lie in one clip after splitting, otherwise the first piece is faded. */
    fun fadeIn(c: List<Clip>, from: Long, to: Long): List<Clip> {
        val mid = join(slice(c, from, to)); if (mid.isEmpty()) return c
        return slice(c, 0, from) + mid.mapIndexed { i, k -> if (i == 0) k.copy(fadeIn = k.len) else k } + slice(c, to, total(c))
    }

    fun fadeOut(c: List<Clip>, from: Long, to: Long): List<Clip> {
        val mid = join(slice(c, from, to)); if (mid.isEmpty()) return c
        return slice(c, 0, from) + mid.mapIndexed { i, k -> if (i == mid.lastIndex) k.copy(fadeOut = k.len) else k } + slice(c, to, total(c))
    }

    fun gain(c: List<Clip>, from: Long, to: Long, db: Float) = slice(c, 0, from) + slice(c, from, to).map { it.copy(gainDb = (it.gainDb + db).coerceIn(-48f, 24f)) } + slice(c, to, total(c))

    /** Clip index and timeline start for a position. */
    fun locate(c: List<Clip>, pos: Long): Pair<Int, Long> {
        var at = 0L
        c.forEachIndexed { i, k -> if (pos < at + k.len) return i to at; at += k.len }
        return c.lastIndex to (at - (c.lastOrNull()?.len ?: 0))
    }
}
