package com.safi.audio

import com.safi.audio.data.*
import org.junit.Assert.*
import org.junit.Test
import java.util.Random

class EditOpsTest {
    /** Plays a clip list symbolically: every output frame as (asset, source frame). */
    private fun flat(c: List<Clip>) = c.flatMap { k -> (0 until k.len).map { k.asset to k.start + it } }
    private val base = listOf(Clip(0, 0, 40), Clip(1, 5, 20), Clip(0, 60, 30))

    @Test fun `random edits match the same edits on a plain list`() {
        val r = Random(7)
        repeat(3000) {
            var c = base; var m = flat(c)
            repeat(8) {
                val n = m.size; if (n < 4) return@repeat
                val a = r.nextInt(n); val b = a + 1 + r.nextInt(n - a)
                when (r.nextInt(6)) {
                    0 -> { c = EditOps.slice(c, a.toLong(), b.toLong()); m = m.subList(a, b) }
                    1 -> { c = EditOps.delete(c, a.toLong(), b.toLong()); m = m.subList(0, a) + m.subList(b, n) }
                    2 -> { val what = EditOps.slice(c, a.toLong(), b.toLong()); val at = r.nextInt(n + 1); c = EditOps.insert(c, at.toLong(), what); m = m.subList(0, at) + m.subList(a, b) + m.subList(at, n) }
                    3 -> c = EditOps.split(c, a.toLong())
                    4 -> c = EditOps.join(c)
                    5 -> { c = EditOps.fadeIn(c, a.toLong(), b.toLong()); c = EditOps.fadeOut(c, a.toLong(), b.toLong()) }
                }
                assertEquals(m, flat(c)); assertTrue(c.all { it.len > 0 && it.fadeIn in 0..it.len && it.fadeOut in 0..it.len })
            }
        }
    }

    @Test fun `silence ranges are removed together`() {
        val c = EditOps.deleteAll(base, listOf(5L until 10L, 38L until 45L, 80L until 90L))
        val m = flat(base).filterIndexed { i, _ -> i !in 5 until 10 && i !in 38 until 45 && i !in 80 until 90 }
        assertEquals(m, flat(c))
    }

    @Test fun `moving clips keeps every frame`() { val c = EditOps.move(base, 0, 2); assertEquals(listOf(1, 0, 0), c.map { it.asset }); assertEquals(90, EditOps.total(c)) }

    @Test fun `new edits drop the redo branch and history stays bounded`() {
        var p = Project("x", "n", 0, 0, 48000, 1, listOf(Asset(0, "a", "WAV", 48000, 1, 16, 0, 1000)), listOf(Edit("", "", listOf(Clip(0, 0, 1000)))), 0)
        repeat(300) { p = p.edit("$it", "$it", listOf(Clip(0, 0, 999L - it))) }
        assertEquals(Project.MAX_HISTORY, p.history.size); assertEquals(1000, p.history.first().clips[0].len); assertEquals(p.history.lastIndex, p.cursor)
        val q = p.copy(cursor = 10).edit("z", "z", listOf(Clip(0, 0, 5))); assertEquals(12, q.history.size)
    }

    @Test fun `parameters survive encoding`() {
        val p = mapOf("nr.on" to 1f, "nr.amount" to 33.5f, "eq.g3" to -4.5f)
        val d = decodeParams(p.encode()); p.forEach { (k, v) -> assertEquals(v, d[k]) }; assertEquals(0f, d["breath.on"]); assertEquals(1f, d["lim.on"])
        assertTrue(Modules.all.filter { it.id != "lim" }.none { emptyMap<String, Float>().isOn(it.id) })
    }

    @Test fun `times are parsed and printed with milliseconds`() {
        assertEquals(83.456, com.safi.audio.ui.parseTime("01:23.456")!!, 1e-9); assertEquals(3723.5, com.safi.audio.ui.parseTime("1:02:03.5")!!, 1e-9); assertEquals(75.25, com.safi.audio.ui.parseTime("٧٥٫٢٥")!!, 1e-9)
        assertNull(com.safi.audio.ui.parseTime("1:75")); assertNull(com.safi.audio.ui.parseTime("abc")); assertEquals("01:23.456", com.safi.audio.ui.timecode((83.456 * 48000).toLong() + 1, 48000))
    }
}
