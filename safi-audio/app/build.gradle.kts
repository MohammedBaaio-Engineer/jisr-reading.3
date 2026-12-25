import java.util.Properties
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.roborazzi)
}

// Pass -Pabis=x86_64 for an emulator build.
val abis = (findProperty("abis") as String? ?: "arm64-v8a,armeabi-v7a").split(',')

// The ONNX Runtime AAR provides both the C API headers and the shared library the engine links against.
val ortAar: Configuration by configurations.creating { isTransitive = false }
val ortDir = layout.buildDirectory.dir("onnxruntime")
val unpackOrt by tasks.registering(Sync::class) { from({ ortAar.map(::zipTree) }) { include("headers/**", "jni/**") }; into(ortDir) }

// Release signing: keystore.properties (storeFile, storePassword, keyAlias, keyPassword). Without it the debug key is used.
val keys = rootProject.file("keystore.properties").takeIf { it.exists() }?.let { f -> Properties().apply { f.inputStream().use(::load) } }

android {
    namespace = "com.safi.audio"
    compileSdk = 36
    ndkVersion = "28.2.13676358"

    defaultConfig {
        applicationId = "com.safi.audio"
        minSdk = 26
        targetSdk = 36
        versionCode = 2
        versionName = "1.0.1"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        ndk { abiFilters += abis }
        externalNativeBuild {
            cmake {
                val ort = ortDir.get().asFile.path
                arguments += listOf("-DANDROID_STL=c++_shared", "-DCMAKE_BUILD_TYPE=Release", "-DORT_HEADERS=$ort/headers", "-DORT_ROOT=$ort/jni")
                targets += listOf("safi", "mp3lame")
            }
        }
    }
    sourceSets { getByName("test").java.srcDir("src/sharedTest/java"); getByName("androidTest").java.srcDir("src/sharedTest/java") }
    externalNativeBuild { cmake { path = file("../engine/CMakeLists.txt"); version = "3.31.6" } }
    signingConfigs { if (keys != null) create("release") { storeFile = rootProject.file(keys.getProperty("storeFile")); storePassword = keys.getProperty("storePassword"); keyAlias = keys.getProperty("keyAlias"); keyPassword = keys.getProperty("keyPassword") } }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.findByName("release") ?: signingConfigs.getByName("debug")
        }
    }
    buildFeatures { compose = true; buildConfig = true }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    // The models are read once into memory; keeping them uncompressed avoids a second copy.
    androidResources { noCompress += "onnx" }
    packaging { resources.excludes += "/META-INF/{AL2.0,LGPL2.1}"; jniLibs.useLegacyPackaging = true; jniLibs.pickFirsts += "**/libc++_shared.so"; jniLibs.excludes += "**/libonnxruntime4j_jni.so" }
    testOptions { unitTests { isIncludeAndroidResources = true; all { it.maxHeapSize = "3g"; it.systemProperty("robolectric.graphicsMode", "NATIVE"); it.systemProperty("robolectric.pixelCopyRenderMode", "hardware"); providers.gradleProperty("hostEngine").orNull?.let { d -> it.systemProperty("java.library.path", d); it.systemProperty("safi.engine", d) } } } }
    lint { abortOnError = true; checkReleaseBuilds = false }
}
kotlin { compilerOptions { jvmTarget.set(JvmTarget.JVM_17) } }
tasks.matching { it.name.startsWith("configureCMake") || it.name.startsWith("buildCMake") || it.name == "preBuild" }.configureEach { dependsOn(unpackOrt) }

dependencies {
    ortAar(libs.onnxruntime) { artifact { type = "aar" } }
    implementation(libs.onnxruntime)
    implementation(platform(libs.compose.bom))
    implementation(libs.compose.ui)
    implementation(libs.compose.material3)
    implementation(libs.compose.icons)
    implementation(libs.activity.compose)
    implementation(libs.lifecycle.viewmodel)
    implementation(libs.lifecycle.runtime)
    implementation(libs.core)
    implementation(libs.coroutines)
    testImplementation(libs.junit)
    testImplementation(libs.robolectric)
    testImplementation(libs.roborazzi)
    testImplementation(libs.roborazzi.compose)
    testImplementation(platform(libs.compose.bom))
    testImplementation(libs.compose.ui.test)
    debugImplementation(libs.compose.ui.test.manifest)
    androidTestImplementation(platform(libs.compose.bom))
    androidTestImplementation(libs.compose.ui.test)
    androidTestImplementation(libs.test.runner)
    androidTestImplementation(libs.test.junit)
}
