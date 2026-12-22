package com.safi.audio.work

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import com.safi.audio.MainActivity
import com.safi.audio.R
import com.safi.audio.data.tr
import com.safi.audio.engine.NativeProgress
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.concurrent.CancellationException

data class JobState(val title: String, val progress: Float, val startedAt: Long, val stage: String = "")

/** Runs one long operation at a time, outside any screen's lifetime, under a foreground service. */
class Jobs(private val context: Context) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private val flow = MutableStateFlow<JobState?>(null)
    val state: StateFlow<JobState?> = flow
    @Volatile private var cancelled = false
    private var job: Job? = null

    inner class Scope {
        /** Maps a sub-operation onto [from, to] of the overall bar. */
        fun part(from: Float, to: Float, stage: String): NativeProgress {
            flow.value = flow.value?.copy(stage = stage)
            return NativeProgress { p -> flow.value = flow.value?.copy(progress = from + (to - from) * p.coerceIn(0f, 1f)); !cancelled }
        }
        fun check() { if (cancelled) throw CancellationException() }
    }

    val busy get() = flow.value != null

    /** [onDone] receives null on success, on the main thread. Cancellation is reported as [CancellationException]. */
    fun run(title: String, work: suspend Scope.() -> Unit, onDone: (Throwable?) -> Unit) {
        if (busy) return
        cancelled = false; flow.value = JobState(title, 0f, System.currentTimeMillis())
        JobService.start(context, false)
        job = scope.launch {
            val lock = context.getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "safi:job")
            lock.acquire(6 * 60 * 60 * 1000L)
            val err = try { Scope().work(); null } catch (e: Throwable) { e } finally { if (lock.isHeld) lock.release() }
            withContext(Dispatchers.Main) { flow.value = null; onDone(err) }
        }
    }

    fun cancel() { cancelled = true }
}

/** Keeps the process alive while a job or a recording runs, and shows real progress in the notification. */
class JobService : Service() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private var recording = false

    override fun onBind(i: Intent?): IBinder? = null

    override fun onStartCommand(i: Intent?, flags: Int, id: Int): Int {
        val app = com.safi.audio.SafiApp.of(this)
        if (i?.action == ACTION_CANCEL) { app.jobs.cancel(); return START_NOT_STICKY }
        recording = i?.getBooleanExtra("rec", false) ?: false
        val nm = getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(CHANNEL, tr("المعالجة والتسجيل", "Processing and recording"), NotificationManager.IMPORTANCE_LOW))
        val type = when {
            recording -> ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
            Build.VERSION.SDK_INT >= 35 -> ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROCESSING
            Build.VERSION.SDK_INT >= 29 -> ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC
            else -> 0
        }
        try { ServiceCompat.startForeground(this, 1, build(tr("جارٍ العمل", "Working"), 0, !recording), type) } catch (e: Exception) { stopSelf(); return START_NOT_STICKY }
        scope.launch {
            if (recording) app.recorder.state.collectLatest { s -> if (!s.active) stopSelf() else { nm.notify(1, build(tr("جارٍ التسجيل", "Recording"), -1, false)); kotlinx.coroutines.awaitCancellation() } }
            else {
                var last = -1
                app.jobs.state.collect { s -> if (s == null) stopSelf() else { val p = (s.progress * 100).toInt(); if (p != last) { last = p; nm.notify(1, build(s.title, p, true)) } } }
            }
        }
        return START_NOT_STICKY
    }

    /** Android 15+ limits how long background processing may run; stop cleanly rather than crash. */
    override fun onTimeout(startId: Int, fgsType: Int) { com.safi.audio.SafiApp.of(this).jobs.cancel(); stopSelf() }

    override fun onDestroy() { scope.coroutineContext[Job]?.cancel(); super.onDestroy() }

    private fun build(title: String, percent: Int, cancellable: Boolean): Notification {
        val open = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE)
        val b = NotificationCompat.Builder(this, CHANNEL).setSmallIcon(R.drawable.ic_stat).setContentTitle(title).setContentIntent(open).setOngoing(true).setOnlyAlertOnce(true)
        if (percent >= 0) b.setProgress(100, percent, false).setContentText("$percent%")
        if (cancellable) b.addAction(0, tr("إلغاء", "Cancel"), PendingIntent.getService(this, 1, Intent(this, JobService::class.java).setAction(ACTION_CANCEL), PendingIntent.FLAG_IMMUTABLE))
        return b.build()
    }

    companion object {
        private const val CHANNEL = "work"
        private const val ACTION_CANCEL = "cancel"
        fun start(c: Context, recording: Boolean) { runCatching { ContextCompat.startForegroundService(c, Intent(c, JobService::class.java).putExtra("rec", recording)) } }
    }
}
