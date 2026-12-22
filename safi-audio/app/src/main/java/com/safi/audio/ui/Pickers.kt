package com.safi.audio.ui

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContract
import androidx.compose.runtime.Composable

/** Places the system file browser can open at. The user picks single files; no storage permission is involved. */
enum class Place(val ar: String, val en: String, val doc: String?) {
    Anywhere("تصفح الملفات", "Browse files", null), Downloads("التنزيلات", "Downloads", "primary:Download"), Documents("المستندات", "Documents", "primary:Documents"),
    Music("مجلد الصوت", "Music", "primary:Music"), Recordings("التسجيلات", "Recordings", "primary:Recordings"),
}
data class PickRequest(val video: Boolean = false, val place: Place = Place.Anywhere)

private class PickMedia : ActivityResultContract<PickRequest, Uri?>() {
    override fun createIntent(context: Context, input: PickRequest) = Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION).apply {
        if (input.video) setType("video/*") else { setType("*/*"); putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("audio/*", "application/ogg", "application/x-flac", "video/*")) }
        input.place.doc?.let { putExtra(DocumentsContract.EXTRA_INITIAL_URI, DocumentsContract.buildDocumentUri("com.android.externalstorage.documents", it)) }
    }
    override fun parseResult(resultCode: Int, intent: Intent?) = intent?.data.takeIf { resultCode == Activity.RESULT_OK }
}
private class CreateFile : ActivityResultContract<Pair<String, String>, Uri?>() {
    override fun createIntent(context: Context, input: Pair<String, String>) = Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(input.first).putExtra(Intent.EXTRA_TITLE, input.second)
    override fun parseResult(resultCode: Int, intent: Intent?) = intent?.data.takeIf { resultCode == Activity.RESULT_OK }
}

@Composable
fun rememberPicker(onPick: (Uri) -> Unit, onMissing: () -> Unit): (PickRequest) -> Unit {
    val l = rememberLauncherForActivityResult(PickMedia()) { it?.let(onPick) }
    return { r -> runCatching { l.launch(r) }.onFailure { onMissing() } }
}
@Composable
fun rememberCreator(onPick: (Uri) -> Unit, onMissing: () -> Unit): (mime: String, name: String) -> Unit {
    val l = rememberLauncherForActivityResult(CreateFile()) { it?.let(onPick) }
    return { m, n -> runCatching { l.launch(m to n) }.onFailure { onMissing() } }
}
