package com.safi.audio

import android.app.Application
import android.content.Context
import com.safi.audio.data.ProjectStore
import com.safi.audio.data.Settings
import com.safi.audio.engine.AiModel
import com.safi.audio.engine.Exporter
import com.safi.audio.engine.Importer
import com.safi.audio.engine.Player
import com.safi.audio.engine.Recorder
import com.safi.audio.work.Jobs

/** Process-wide services. Constructed lazily so that opening the app stays fast. */
class SafiApp : Application() {
    val settings by lazy { Settings(this) }
    val store by lazy { ProjectStore(this) }
    val importer by lazy { Importer(this) }
    val exporter by lazy { Exporter(this) }
    val player by lazy { Player(this) }
    val recorder by lazy { Recorder() }
    val ai by lazy { AiModel(this) }
    val jobs by lazy { Jobs(this) }

    companion object { fun of(c: Context) = c.applicationContext as SafiApp }
}
