package com.safi.audio.data

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue

/** Interface language. Reading [tr] inside a composable subscribes it to language changes. */
object Lang {
    var arabic by mutableStateOf(true)
}

fun tr(ar: String, en: String): String = if (Lang.arabic) ar else en
