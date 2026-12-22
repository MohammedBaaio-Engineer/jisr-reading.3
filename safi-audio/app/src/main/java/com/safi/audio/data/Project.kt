package com.safi.audio.data

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.UUID

/** An immutable recording inside a project. The original store is written once and never modified. */
data class Asset(
    val id: Int, val name: String, val format: String, val rate: Int, val channels: Int, val bits: Int, val size: Long,
    val frames: Long, val processed: Int = 0, val analysis: Params = emptyMap(), val report: Params = emptyMap(),
)

/** A window into a recording; the only thing editing ever changes. */
data class Clip(val asset: Int, val start: Long, val len: Long, val gainDb: Float = 0f, val fadeIn: Long = 0, val fadeOut: Long = 0) {
    val end get() = start + len
}

data class Edit(val ar: String, val en: String, val clips: List<Clip>)

data class Project(
    val id: String, val name: String, val created: Long, val modified: Long, val rate: Int, val channels: Int,
    val assets: List<Asset>, val history: List<Edit>, val cursor: Int,
    val params: Params = emptyMap(), val applied: Params? = null, val why: Params = emptyMap(),
    val hasProfile: Boolean = false, val pending: Boolean = false,
) {
    val clips get() = history[cursor].clips
    val frames get() = clips.sumOf { it.len }
    val processed get() = assets.any { it.processed > 0 }
    /** True when the audible result does not reflect the current settings. */
    val stale get() = applied != params || assets.any { it.processed == 0 }
    fun asset(id: Int) = assets.first { it.id == id }

    fun edit(ar: String, en: String, clips: List<Clip>): Project {
        val h = (history.take(cursor + 1) + Edit(ar, en, clips)).let { if (it.size > MAX_HISTORY) listOf(it.first()) + it.takeLast(MAX_HISTORY - 1) else it }
        return copy(history = h, cursor = h.lastIndex)
    }

    companion object { const val MAX_HISTORY = 200 }
}

data class ProjectSummary(val id: String, val name: String, val modified: Long, val seconds: Double, val processed: Boolean, val format: String, val bytes: Long)

/** Stores each project in its own folder: project.json (instructions) next to immutable audio stores. */
class ProjectStore(context: Context) {
    private val root = File(context.filesDir, "projects").apply { mkdirs() }

    fun dir(id: String) = File(root, id)
    fun original(p: String, a: Int) = File(dir(p), "a$a.pcm")
    fun processed(p: String, a: Asset): File? = if (a.processed > 0) File(dir(p), "a${a.id}.p${a.processed}.pcm") else null
    fun processed(p: String, a: Int, version: Int) = File(dir(p), "a$a.p$version.pcm")
    fun analysis(p: String, a: Int) = File(dir(p), "a$a.an")
    fun profile(p: String) = File(dir(p), "noise.profile")
    fun newId(): String = UUID.randomUUID().toString().take(8).also { dir(it).mkdirs() }

    @Synchronized fun save(p: Project) {
        val tmp = File(dir(p.id), "project.tmp")
        tmp.outputStream().use { it.write(toJson(p).toString().toByteArray()); it.fd.sync() }
        if (!tmp.renameTo(File(dir(p.id), "project.json"))) error("cannot save project")
    }

    @Synchronized fun load(id: String): Project = fromJson(JSONObject(File(dir(id), "project.json").readText()))

    fun list(): List<ProjectSummary> = root.listFiles().orEmpty().mapNotNull { d ->
        runCatching {
            val p = load(d.name)
            ProjectSummary(p.id, p.name, p.modified, p.frames.toDouble() / p.rate, p.processed, p.assets.first().format, d.listFiles().orEmpty().sumOf { it.length() })
        }.getOrNull()
    }.sortedByDescending { it.modified }

    fun delete(id: String) { dir(id).deleteRecursively() }

    fun duplicate(id: String, name: String): Project {
        val to = newId()
        try {
            dir(id).listFiles().orEmpty().filter { it.name != "project.json" && it.name != "project.tmp" }.forEach { it.copyTo(File(dir(to), it.name), true) }
            val now = System.currentTimeMillis()
            return load(id).copy(id = to, name = name, created = now, modified = now, pending = false).also(::save)
        } catch (e: Throwable) { delete(to); throw e }
    }

    /** Removes files no project version refers to (interrupted jobs, superseded renders). */
    fun sweep(keep: String? = null): Long {
        var freed = 0L
        root.listFiles().orEmpty().filter { it.name != keep }.forEach { d ->
            val p = runCatching { load(d.name) }.getOrNull()
            if (p == null) { freed += d.walk().sumOf { if (it.isFile) it.length() else 0 }; d.deleteRecursively(); return@forEach }
            val wanted = p.assets.flatMap { a -> listOfNotNull("a${a.id}.pcm", "a${a.id}.an", processed(p.id, a)?.name) }.flatMap { listOf(it, "$it.pk") } + listOf("project.json", "noise.profile")
            d.listFiles().orEmpty().filter { it.name !in wanted }.forEach { freed += it.length(); it.delete() }
        }
        return freed
    }

    fun totalBytes() = root.walk().filter { it.isFile }.sumOf { it.length() }

    companion object {
        private fun params(p: Params) = JSONObject().apply { p.forEach { (k, v) -> put(k, v.toDouble()) } }
        private fun params(o: JSONObject?): Params = o?.keys()?.asSequence()?.associateWith { o.getDouble(it).toFloat() } ?: emptyMap()
        private fun <T> JSONArray.map(f: (JSONObject) -> T) = (0 until length()).map { f(getJSONObject(it)) }

        fun toJson(p: Project) = JSONObject().apply {
            put("v", 1); put("id", p.id); put("name", p.name); put("created", p.created); put("modified", p.modified); put("rate", p.rate); put("channels", p.channels)
            put("assets", JSONArray(p.assets.map { a -> JSONObject().apply {
                put("id", a.id); put("name", a.name); put("format", a.format); put("rate", a.rate); put("channels", a.channels); put("bits", a.bits); put("size", a.size); put("frames", a.frames); put("processed", a.processed); put("analysis", params(a.analysis)); put("report", params(a.report)) } }))
            put("history", JSONArray(p.history.map { e -> JSONObject().apply {
                put("ar", e.ar); put("en", e.en)
                put("clips", JSONArray(e.clips.map { c -> JSONObject().apply { put("a", c.asset); put("s", c.start); put("n", c.len); put("g", c.gainDb.toDouble()); put("fi", c.fadeIn); put("fo", c.fadeOut) } })) } }))
            put("cursor", p.cursor); put("params", params(p.params)); p.applied?.let { put("applied", params(it)) }; put("why", params(p.why)); put("profile", p.hasProfile); put("pending", p.pending)
        }

        fun fromJson(o: JSONObject): Project {
            val history = o.getJSONArray("history").map { e -> Edit(e.getString("ar"), e.getString("en"), e.getJSONArray("clips").map { c -> Clip(c.getInt("a"), c.getLong("s"), c.getLong("n"), c.getDouble("g").toFloat(), c.getLong("fi"), c.getLong("fo")) }) }
            return Project(
                o.getString("id"), o.getString("name"), o.getLong("created"), o.getLong("modified"), o.getInt("rate"), o.getInt("channels"),
                o.getJSONArray("assets").map { a -> Asset(a.getInt("id"), a.getString("name"), a.getString("format"), a.getInt("rate"), a.getInt("channels"), a.getInt("bits"), a.getLong("size"), a.getLong("frames"), a.getInt("processed"), params(a.optJSONObject("analysis")), params(a.optJSONObject("report"))) },
                history, o.getInt("cursor").coerceIn(history.indices), params(o.optJSONObject("params")), o.optJSONObject("applied")?.let { params(it) }, params(o.optJSONObject("why")), o.optBoolean("profile"), o.optBoolean("pending"),
            )
        }
    }
}
