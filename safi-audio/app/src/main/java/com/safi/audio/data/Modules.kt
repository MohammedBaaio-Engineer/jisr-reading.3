package com.safi.audio.data

/** One adjustable value of a processing module. [key] is the engine parameter name. */
data class Control(
    val key: String, val ar: String, val en: String,
    val min: Float, val max: Float, val def: Float, val unit: String = "٪",
    val choices: List<Triple<Float, String, String>>? = null, val toggle: Boolean = false, val step: Float = 1f,
)

data class ModuleSpec(val id: String, val ar: String, val en: String, val hintAr: String, val hintEn: String, val controls: List<Control>) {
    val onKey get() = "$id.on"
}

/** Processing parameters: sparse overrides on top of the defaults declared in [Modules]. */
typealias Params = Map<String, Float>

object Modules {
    private fun pct(key: String, ar: String, en: String, def: Float) = Control(key, ar, en, 0f, 100f, def)

    val all = listOf(
        ModuleSpec("nr", "إزالة الضوضاء", "Noise reduction", "معالجة طيفية تقليدية للضوضاء المستمرة", "Classic spectral processing for steady noise", listOf(
            pct("nr.amount", "شدة إزالة الضوضاء المستمرة", "Continuous noise strength", 58f),
            pct("nr.hiss", "هسيس الخلفية", "Background hiss", 0f),
            pct("nr.fan", "ضوضاء المروحة", "Fan noise", 0f),
            pct("nr.ac", "ضوضاء المكيف", "Air conditioning", 0f),
            pct("nr.static", "التشويش الساكن", "Static", 0f),
            pct("nr.env", "ضوضاء البيئة المتغيرة", "Changing environment", 0f),
            Control("nr.profile", "استخدام بصمة الضوضاء الملتقطة", "Use captured noise profile", 0f, 1f, 0f, "", toggle = true),
        )),
        ModuleSpec("ai", "تنقية الصوت بالذكاء الاصطناعي", "AI voice denoising", "نموذج DeepFilterNet3 يعمل داخل الجهاز", "DeepFilterNet3, running on this device", listOf(
            pct("ai.amount", "شدة العزل", "Isolation strength", 60f),
        )),
        ModuleSpec("rv", "تقليل الصدى والارتداد", "Echo and reverb", "يحد من صدى الغرفة دون تجفيف الصوت", "Tames the room without drying the voice", listOf(
            pct("rv.echo", "صدى الغرفة", "Room echo", 40f),
            pct("rv.amount", "الارتداد الصوتي", "Reverberation", 25f),
            pct("rv.focus", "التركيز على الصوت البشري", "Voice focus", 0f),
            pct("rv.clarity", "وضوح النطق", "Vocal clarity", 0f),
        )),
        ModuleSpec("hum", "إزالة طنين الكهرباء", "Electrical hum", "شبكة 50 أو 60 هرتز وتوافقياتها", "50/60 Hz mains and harmonics", listOf(
            pct("hum.amount", "شدة الإزالة", "Strength", 60f),
            Control("hum.freq", "تردد الشبكة", "Mains frequency", 0f, 60f, 0f, "", listOf(Triple(0f, "تلقائي", "Auto"), Triple(50f, "50 Hz", "50 Hz"), Triple(60f, "60 Hz", "60 Hz"))),
            Control("hum.harmonics", "عدد التوافقيات", "Harmonics", 1f, 20f, 8f, ""),
        )),
        ModuleSpec("rumble", "مرشح الترددات المنخفضة", "Rumble filter", "اهتزازات وأصوات أسفل نطاق الكلام", "Vibration below the voice range", listOf(
            Control("rumble.freq", "تردد القطع", "Cut-off", 40f, 160f, 70f, "Hz"),
        )),
        ModuleSpec("click", "إزالة النقرات والطقطقة", "Clicks and crackle", "إصلاح العينات التالفة وإعادة بنائها", "Rebuilds damaged samples", listOf(
            pct("click.click", "النقرات", "Clicks", 50f),
            pct("click.crackle", "الطقطقة المتتابعة", "Crackle", 0f),
            pct("click.pop", "الفرقعات", "Pops", 0f),
            pct("click.plosive", "انفجار الباء والبي", "Plosives", 0f),
            Control("click.declip", "إصلاح تشوه القص", "Repair clipping", 0f, 1f, 0f, "", toggle = true),
        )),
        ModuleSpec("eq", "المعادل الصوتي", "Equalizer", "معادل رسومي بعشرة نطاقات ومعادل بارامتري", "10-band graphic and parametric EQ", emptyList()),
        ModuleSpec("voice", "تحسين الصوت البشري", "Voice enhancement", "وضوح وحضور دون تغيير هوية المتحدث", "Clarity without changing the speaker", listOf(
            pct("voice.clarity", "وضوح الصوت", "Clarity", 30f),
            pct("voice.intel", "إبراز الحروف الخافتة", "Lift quiet consonants", 0f),
            pct("voice.presence", "حضور الصوت", "Presence", 0f),
            pct("voice.bright", "السطوع", "Brightness", 0f),
            pct("voice.balance", "تصحيح توازن الترددات", "Tonal balance", 30f),
        )),
        ModuleSpec("deess", "تلطيف حروف الصفير", "De-esser", "حدة السين والصاد والثاء والشين", "Harsh s, th and sh sounds", listOf(
            pct("deess.amount", "شدة التلطيف", "Strength", 50f),
            pct("deess.s", "س  ص  ث", "S / Th band", 100f),
            pct("deess.sh", "ش", "Sh band", 60f),
        )),
        ModuleSpec("breath", "التنفس وأصوات الفم", "Breath and mouth noise", "معطل افتراضيا، ويعمل بين الكلمات فقط", "Off by default; acts between words only", listOf(
            pct("breath.breath", "التنفس الزائد", "Breaths", 40f),
            pct("breath.mouth", "نقرات الفم", "Mouth clicks", 0f),
            pct("breath.lips", "أصوات الشفاه", "Lip smacks", 0f),
            pct("breath.handling", "احتكاك الجهاز واليد", "Handling noise", 0f),
        )),
        ModuleSpec("level", "موازنة مستوى الصوت", "Volume leveling", "يقرب الكلام الخافت من المرتفع تدريجيا", "Gradually evens quiet and loud speech", listOf(
            pct("level.amount", "شدة الموازنة", "Strength", 50f),
        )),
        ModuleSpec("comp", "الضاغط", "Compressor", "يضبط الفروق السريعة في الشدة", "Controls fast level changes", listOf(
            Control("comp.threshold", "العتبة", "Threshold", -50f, 0f, -20f, "dB"),
            Control("comp.ratio", "النسبة", "Ratio", 1f, 10f, 2.5f, ":1", step = 0.1f),
            Control("comp.attack", "زمن الاستجابة", "Attack", 1f, 100f, 10f, "ms"),
            Control("comp.release", "زمن التحرر", "Release", 20f, 1000f, 120f, "ms"),
            Control("comp.makeup", "تعويض المستوى", "Make-up", 0f, 18f, 0f, "dB", step = 0.5f),
        )),
        ModuleSpec("gain", "ضبط الكسب", "Gain", "رفع المستوى أو خفضه", "Raise or lower the level", listOf(
            Control("gain.db", "الكسب", "Gain", -24f, 24f, 0f, "dB", step = 0.5f),
        )),
        ModuleSpec("loud", "توحيد جهارة الصوت", "Loudness normalization", "وفق المعيار ITU-R BS.1770", "ITU-R BS.1770", listOf(
            Control("loud.target", "الجهارة المستهدفة", "Target", -30f, -9f, -16f, "LUFS", step = 0.5f),
        )),
        ModuleSpec("lim", "المحدد", "Limiter", "يمنع تجاوز الذروة الحقيقية", "Keeps true peaks under the ceiling", listOf(
            Control("lim.ceiling", "سقف الذروة", "Ceiling", -9f, 0f, -1f, "dBTP", step = 0.1f),
            Control("lim.release", "زمن التحرر", "Release", 20f, 500f, 80f, "ms"),
        )),
    )
    val byId = all.associateBy { it.id }
    val eqHz = listOf("31", "62", "125", "250", "500", "1k", "2k", "4k", "8k", "16k")

    val eqMacros = listOf(
        db("eq.low", "الترددات المنخفضة", "Lows"), db("eq.mid", "الترددات المتوسطة", "Mids"), db("eq.high", "الترددات العالية", "Highs"),
        db("eq.presence", "حضور الصوت", "Presence"), db("eq.bright", "السطوع", "Brightness"), db("eq.warm", "الدفء", "Warmth"),
    )

    private fun db(k: String, ar: String, en: String) = Control(k, ar, en, -12f, 12f, 0f, "dB", step = 0.5f)

    val defaults: Params = buildMap {
        all.forEach { m -> put(m.onKey, 0f); m.controls.forEach { put(it.key, it.def) } }
        repeat(10) { put("eq.g$it", 0f) }
        eqMacros.forEach { put(it.key, 0f) }
        put("eq.mode", 0f)
        listOf(90f, 220f, 600f, 1800f, 4000f, 9000f).forEachIndexed { i, f ->
            put("peq$i.on", 0f); put("peq$i.type", if (i == 0) 3f else if (i == 5) 2f else 0f); put("peq$i.f", f); put("peq$i.q", 1f); put("peq$i.g", 0f)
        }
        // A new project is safe out of the box: nothing altered, peaks protected.
        put("lim.on", 1f)
    }

    /** Equalizer keys, reset together. */
    fun eqKeys(): List<String> = defaults.keys.filter { it.startsWith("eq.") || it.startsWith("peq") }

    data class Preset(val ar: String, val en: String, val values: Params)

    private fun g(vararg v: Float) = v.withIndex().associate { "eq.g${it.index}" to it.value }
    val eqPresets = listOf(
        Preset("صوت بشري واضح", "Clear voice", g(-6f, -3f, -1f, -2f, -1f, 0f, 1.5f, 3f, 1.5f, 0f)),
        Preset("تعليق صوتي", "Voice-over", g(-6f, -1f, 2f, 0f, -1.5f, 0f, 1f, 2.5f, 2f, 1f)),
        Preset("تسجيل محاضرات", "Lecture", g(-9f, -6f, -2f, -2.5f, 0f, 1f, 2.5f, 3f, 1f, -1f)),
        Preset("تسجيل اجتماعات", "Meeting", g(-10f, -8f, -3f, -2f, 0f, 1.5f, 3f, 2.5f, 0f, -2f)),
        Preset("صوت إذاعي", "Broadcast", g(-4f, 1f, 3f, 0.5f, -2f, -0.5f, 1f, 3f, 2.5f, 1.5f)),
        Preset("صوت طبيعي", "Natural", g(0f, 0f, 0f, 0f, 0f, 0f, 0f, 0f, 0f, 0f)),
    )
    val nrLevels = listOf(Triple(33f, "خفيف", "Light"), Triple(58f, "متوسط", "Medium"), Triple(90f, "قوي", "Strong"))

    /** Level presets for spoken word. */
    val speechPresets = listOf(
        Preset("بودكاست", "Podcast", mapOf("level.on" to 1f, "level.amount" to 45f, "comp.on" to 1f, "comp.threshold" to -22f, "comp.ratio" to 2.5f, "comp.attack" to 10f, "comp.release" to 140f, "comp.makeup" to 0f, "loud.on" to 1f, "loud.target" to -16f, "lim.on" to 1f, "lim.ceiling" to -1f)),
        Preset("بث إذاعي EBU R128", "Broadcast EBU R128", mapOf("level.on" to 1f, "level.amount" to 40f, "comp.on" to 1f, "comp.threshold" to -20f, "comp.ratio" to 2f, "comp.attack" to 15f, "comp.release" to 180f, "comp.makeup" to 0f, "loud.on" to 1f, "loud.target" to -23f, "lim.on" to 1f, "lim.ceiling" to -1f)),
        Preset("كتاب صوتي", "Audiobook", mapOf("level.on" to 1f, "level.amount" to 60f, "comp.on" to 1f, "comp.threshold" to -24f, "comp.ratio" to 2f, "comp.attack" to 12f, "comp.release" to 200f, "comp.makeup" to 0f, "loud.on" to 1f, "loud.target" to -19f, "lim.on" to 1f, "lim.ceiling" to -3f)),
        Preset("منصات الفيديو", "Video platforms", mapOf("level.on" to 1f, "level.amount" to 50f, "comp.on" to 1f, "comp.threshold" to -22f, "comp.ratio" to 3f, "comp.attack" to 8f, "comp.release" to 120f, "comp.makeup" to 0f, "loud.on" to 1f, "loud.target" to -14f, "lim.on" to 1f, "lim.ceiling" to -1f)),
    )
}

fun Params.value(key: String): Float = this[key] ?: Modules.defaults[key] ?: 0f
fun Params.isOn(id: String): Boolean = value("$id.on") > 0.5f

/** Full parameter string for the engine; disabled modules are left out. */
fun Params.encode(): String = (Modules.defaults + this).entries.joinToString(";") { "${it.key}=${it.value}" }
fun decodeParams(s: String?): Params = s.orEmpty().split(';').mapNotNull {
    val i = it.indexOf('='); if (i <= 0) null else it.substring(i + 1).toFloatOrNull()?.let { v -> it.substring(0, i) to v }
}.toMap()
