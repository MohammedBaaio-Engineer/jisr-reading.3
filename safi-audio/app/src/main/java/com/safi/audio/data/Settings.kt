package com.safi.audio.data

import android.content.Context
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue

enum class ThemeMode { System, Dark, Light }
enum class Quality { High, Light }
enum class Performance { Saver, Balanced, Max }

/** User preferences, observable from Compose and persisted immediately. */
class Settings(context: Context) {
    private val sp = context.getSharedPreferences("settings", Context.MODE_PRIVATE)

    private inline fun <reified T : Enum<T>> enum(key: String, def: T) = enumValues<T>().firstOrNull { it.name == sp.getString(key, null) } ?: def

    var arabic by mutableStateOf(sp.getBoolean("arabic", true)); private set
    var theme by mutableStateOf(enum("theme", ThemeMode.Dark)); private set
    var format by mutableStateOf(sp.getString("format", "wav")!!); private set
    var rate by mutableStateOf(sp.getInt("rate", 48000)); private set
    var kbps by mutableStateOf(sp.getInt("kbps", 320)); private set
    /** Tree URI of the default export folder, or null to ask every time. */
    var folder by mutableStateOf(sp.getString("folder", null)); private set
    var nrAmount by mutableStateOf(sp.getFloat("nr", 58f)); private set
    var quality by mutableStateOf(enum("quality", Quality.High)); private set
    var performance by mutableStateOf(enum("perf", Performance.Balanced)); private set

    init { Lang.arabic = arabic }

    fun updateLanguage(ar: Boolean) { arabic = ar; Lang.arabic = ar; sp.edit().putBoolean("arabic", ar).apply() }
    fun updateTheme(v: ThemeMode) { theme = v; sp.edit().putString("theme", v.name).apply() }
    fun updateFormat(v: String) { format = v; sp.edit().putString("format", v).apply() }
    fun updateRate(v: Int) { rate = v; sp.edit().putInt("rate", v).apply() }
    fun updateKbps(v: Int) { kbps = v; sp.edit().putInt("kbps", v).apply() }
    fun updateFolder(v: String?) { folder = v; sp.edit().putString("folder", v).apply() }
    fun updateNr(v: Float) { nrAmount = v; sp.edit().putFloat("nr", v).apply() }
    fun updateQuality(v: Quality) { quality = v; sp.edit().putString("quality", v.name).apply() }
    fun updatePerformance(v: Performance) { performance = v; sp.edit().putString("perf", v.name).apply() }

    val aiThreads: Int get() {
        val cores = Runtime.getRuntime().availableProcessors()
        return when (performance) { Performance.Saver -> 1; Performance.Balanced -> (cores / 2).coerceIn(1, 4); Performance.Max -> (cores - 1).coerceIn(1, 6) }
    }
}
