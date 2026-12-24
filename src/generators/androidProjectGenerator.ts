import JSZip from 'jszip';
import {
  APP_META,
  CHANGELOG_RELEASES,
  HA_BATTERY_YAML,
  HomeFrameConfig,
  MANUAL_SECTIONS,
} from '../data/versionAndManual';

function escapeKotlinString(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\$/g, '\\$')
    .replace(/\n/g, '\\n');
}

export function generateChangelogMarkdown(): string {
  const lines: string[] = [
    `# ${APP_META.name} — Verziótörténet (Changelog)`,
    '',
    'Minden módosításkor növeljük a `versionName` és a `versionCode` értéket, és az offline kézikönyv is együtt frissül az alkalmazással.',
    '',
  ];

  for (const rel of CHANGELOG_RELEASES) {
    lines.push(`## v${rel.versionName} (build ${rel.versionCode}) — ${rel.date}`);
    lines.push('');
    lines.push(rel.summary);
    lines.push('');
    for (const change of rel.changes) {
      lines.push(`- ${change}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

function generateAppManualKt(): string {
  const changelogCode = CHANGELOG_RELEASES.map(
    (rel) => `        ReleaseNote(
            version = "v${escapeKotlinString(rel.versionName)}",
            buildCode = ${rel.versionCode},
            date = "${escapeKotlinString(rel.date)}",
            summary = "${escapeKotlinString(rel.summary)}",
            changes = listOf(
${rel.changes.map((c) => `                "${escapeKotlinString(c)}"`).join(',\n')}
            )
        )`
  ).join(',\n');

  const sectionsCode = MANUAL_SECTIONS.map(
    (sec) => `        ManualSection(
            title = "${escapeKotlinString(sec.title)}",
            intro = "${escapeKotlinString(sec.intro)}",
            items = listOf(
${sec.items
  .map(
    (item) =>
      `                ManualItem("${escapeKotlinString(item.title)}", "${escapeKotlinString(item.detail)}")`
  )
  .join(',\n')}
            )
        )`
  ).join(',\n');

  return `package ${APP_META.applicationId}

/**
 * Automatikusan verziókövetett beépített magyar felhasználói kézikönyv.
 * Minden verzióléptetéskor a BuildConfig.VERSION_NAME / VERSION_CODE értékkel együtt frissül.
 */
object AppManual {
    data class ReleaseNote(
        val version: String,
        val buildCode: Int,
        val date: String,
        val summary: String,
        val changes: List<String>
    )

    data class ManualItem(
        val title: String,
        val detail: String
    )

    data class ManualSection(
        val title: String,
        val intro: String,
        val items: List<ManualItem>
    )

    val releaseNotes: List<ReleaseNote> = listOf(
${changelogCode}
    )

    val sections: List<ManualSection> = listOf(
${sectionsCode}
    )

    val batteryAutomationYaml: String = "${escapeKotlinString(HA_BATTERY_YAML)}"
}
`;
}

export function generateAndroidProjectFiles(config: HomeFrameConfig): Record<string, string> {
  const pkg = APP_META.applicationId;
  const pkgPath = pkg.replace(/\./g, '/');
  const apkBaseName = `${APP_META.name}-v${APP_META.versionName}`;

  const files: Record<string, string> = {};

  files['settings.gradle.kts'] = `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "${APP_META.name}"
include(":app")
`;

  files['build.gradle.kts'] = `plugins {
    id("com.android.application") version "8.5.2" apply false
    id("org.jetbrains.kotlin.android") version "2.0.0" apply false
}
`;

  files['gradle.properties'] = `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
android.nonTransitiveRClass=true
kotlin.code.style=official
`;

  files['app/proguard-rules.pro'] = `# HomeFrame ProGuard szabályok
-keep class ${pkg}.** { *; }
`;

  files['app/build.gradle.kts'] = `import java.io.File

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "${pkg}"
    compileSdk = ${APP_META.targetSdk}

    defaultConfig {
        applicationId = "${pkg}"
        minSdk = ${APP_META.minSdk}
        targetSdk = ${APP_META.targetSdk}
        versionCode = ${APP_META.versionCode}
        versionName = "${APP_META.versionName}"
    }

    val keystorePath = System.getenv("KEYSTORE_PATH")
    val hasReleaseKeystore = !keystorePath.isNullOrBlank() && File(keystorePath).exists()

    signingConfigs {
        if (hasReleaseKeystore) {
            create("release") {
                storeFile = File(keystorePath!!)
                storePassword = System.getenv("KEYSTORE_PASSWORD") ?: ""
                keyAlias = System.getenv("KEY_ALIAS") ?: ""
                keyPassword = System.getenv("KEY_PASSWORD") ?: ""
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            signingConfig = if (hasReleaseKeystore) {
                signingConfigs.getByName("release")
            } else {
                signingConfigs.getByName("debug")
            }
        }
        debug {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        buildConfig = true
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.webkit:webkit:1.11.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.4")

    // Alacsony erőforrásigényű elülső kamerás mozgásérzékelés (opcionális kapcsoló)
    val cameraXVersion = "1.3.4"
    implementation("androidx.camera:camera-core:$cameraXVersion")
    implementation("androidx.camera:camera-camera2:$cameraXVersion")
    implementation("androidx.camera:camera-lifecycle:$cameraXVersion")
}
`;

  files['app/src/main/AndroidManifest.xml'] = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
    <uses-permission android:name="android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS" />
    <uses-permission android:name="android.permission.CAMERA" />

    <!-- Kamera nem kötelező, így kamera nélküli Android eszközökre is telepíthető -->
    <uses-feature
        android:name="android.hardware.camera"
        android:required="false" />

    <application
        android:allowBackup="true"
        android:hardwareAccelerated="true"
        android:icon="@mipmap/ic_launcher"
        android:label="@string/app_name"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@style/Theme.HomeFrame"
        android:usesCleartextTraffic="true">

        <activity
            android:name=".MainActivity"
            android:configChanges="orientation|screenSize|keyboardHidden|smallestScreenSize|screenLayout"
            android:exported="true"
            android:launchMode="singleTask">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <!-- Opcionális Kezdőlap (Kiosk Launcher) mód: élőben ki-be kapcsolható a rejtett menüben -->
        <activity-alias
            android:name=".KioskHomeLauncher"
            android:enabled="false"
            android:exported="true"
            android:targetActivity=".MainActivity">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.HOME" />
                <category android:name="android.intent.category.DEFAULT" />
            </intent-filter>
        </activity-alias>

        <receiver
            android:name=".BootReceiver"
            android:enabled="true"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.LOCKED_BOOT_COMPLETED" />
                <action android:name="android.intent.action.QUICKBOOT_POWERON" />
                <action android:name="com.htc.intent.action.QUICKBOOT_POWERON" />
            </intent-filter>
        </receiver>
    </application>

</manifest>
`;

  // Adaptive Icon (#1: Fali Keret & Okosház)
  files['app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml'] = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
    <monochrome android:drawable="@drawable/ic_launcher_monochrome" />
</adaptive-icon>
`;

  files['app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml'] = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
    <monochrome android:drawable="@drawable/ic_launcher_monochrome" />
</adaptive-icon>
`;

  files['app/src/main/res/drawable/ic_launcher_background.xml'] = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#0F172A"
        android:pathData="M0,0h108v108h-108z" />
    <path
        android:fillColor="#16233B"
        android:pathData="M0,0 L108,0 L108,58 Q54,40 0,58 Z" />
</vector>
`;

  files['app/src/main/res/drawable/ic_launcher_foreground.xml'] = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <!-- Fali tablet külső keret (HA Sky kék) -->
    <path
        android:fillColor="#00000000"
        android:pathData="M29,34 L79,34 A7,7 0 0,1 86,41 L86,67 A7,7 0 0,1 79,74 L29,74 A7,7 0 0,1 22,67 L22,41 A7,7 0 0,1 29,34 Z"
        android:strokeWidth="4.2"
        android:strokeColor="#38BDF8"
        android:strokeLineJoin="round" />

    <!-- Belső kijelző felület -->
    <path
        android:fillColor="#1E293B"
        android:pathData="M30.5,38 L77.5,38 A3.5,3.5 0 0,1 81,41.5 L81,66.5 A3.5,3.5 0 0,1 77.5,70 L30.5,70 A3.5,3.5 0 0,1 27,66.5 L27,41.5 A3.5,3.5 0 0,1 30.5,38 Z" />

    <!-- Minimalista okosház sziluett -->
    <path
        android:fillColor="#F8FAFC"
        android:pathData="M54,43 L67,53.5 L64.4,53.5 L64.4,65 L43.6,65 L43.6,53.5 L41,53.5 Z" />

    <!-- Ház belső sötét kivágás -->
    <path
        android:fillColor="#0F172A"
        android:pathData="M48,55.5 L60,55.5 L60,65 L48,65 Z" />

    <!-- Meleg borostyán aktív lámpa / élet-pont -->
    <path
        android:fillColor="#F59E0B"
        android:pathData="M54,57.2 A3.2,3.2 0 1,0 54,63.6 A3.2,3.2 0 1,0 54,57.2 Z" />
</vector>
`;

  files['app/src/main/res/drawable/ic_launcher_monochrome.xml'] = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#00000000"
        android:pathData="M29,34 L79,34 A7,7 0 0,1 86,41 L86,67 A7,7 0 0,1 79,74 L29,74 A7,7 0 0,1 22,67 L22,41 A7,7 0 0,1 29,34 Z"
        android:strokeWidth="4.2"
        android:strokeColor="#FFFFFF" />
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M54,43 L67,53.5 L64.4,53.5 L64.4,65 L43.6,65 L43.6,53.5 L41,53.5 Z" />
</vector>
`;

  files['app/src/main/res/values/strings.xml'] = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">${APP_META.name}</string>
</resources>
`;

  files['app/src/main/res/values/colors.xml'] = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="hf_bg">#0B1220</color>
    <color name="hf_surface">#111827</color>
    <color name="hf_accent">#38BDF8</color>
    <color name="hf_amber">#F59E0B</color>
</resources>
`;

  files['app/src/main/res/values/themes.xml'] = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="Theme.HomeFrame" parent="Theme.Material3.Dark.NoActionBar">
        <item name="android:windowBackground">@color/hf_bg</item>
        <item name="android:statusBarColor">@android:color/transparent</item>
        <item name="android:navigationBarColor">@android:color/transparent</item>
        <item name="colorPrimary">@color/hf_accent</item>
    </style>
</resources>
`;

  // Prefs.kt — pre-seeded with the user's chosen defaults from HomeFrame Studio
  files[`app/src/main/java/${pkgPath}/Prefs.kt`] = `package ${pkg}

import android.content.Context
import android.content.SharedPreferences

class Prefs(context: Context) {
    private val sp: SharedPreferences =
        context.getSharedPreferences("homeframe_prefs", Context.MODE_PRIVATE)

    var haUrl: String
        get() = sp.getString("ha_url", "${escapeKotlinString(config.haUrl)}") ?: "${escapeKotlinString(config.haUrl)}"
        set(value) = sp.edit().putString("ha_url", value.trim()).apply()

    var immersiveMode: Boolean
        get() = sp.getBoolean("immersive_mode", ${config.immersiveMode})
        set(value) = sp.edit().putBoolean("immersive_mode", value).apply()

    var keepScreenOn: Boolean
        get() = sp.getBoolean("keep_screen_on", ${config.keepScreenOn})
        set(value) = sp.edit().putBoolean("keep_screen_on", value).apply()

    var autoStartOnBoot: Boolean
        get() = sp.getBoolean("auto_start_on_boot", ${config.autoStartOnBoot})
        set(value) = sp.edit().putBoolean("auto_start_on_boot", value).apply()

    var kioskLauncherMode: Boolean
        get() = sp.getBoolean("kiosk_launcher_mode", ${config.kioskLauncherMode})
        set(value) = sp.edit().putBoolean("kiosk_launcher_mode", value).apply()

    var watchdogEnabled: Boolean
        get() = sp.getBoolean("watchdog_enabled", ${config.watchdogEnabled})
        set(value) = sp.edit().putBoolean("watchdog_enabled", value).apply()

    var watchdogTimeoutSec: Int
        get() = sp.getInt("watchdog_timeout_sec", ${config.watchdogTimeoutSec})
        set(value) = sp.edit().putInt("watchdog_timeout_sec", value.coerceIn(5, 120)).apply()

    var hideHaHeader: Boolean
        get() = sp.getBoolean("hide_ha_header", sp.getBoolean("hide_ha_chrome", ${config.hideHaHeader}))
        set(value) = sp.edit().putBoolean("hide_ha_header", value).apply()

    var hideHaSidebar: Boolean
        get() = sp.getBoolean("hide_ha_sidebar", sp.getBoolean("hide_ha_chrome", ${config.hideHaSidebar}))
        set(value) = sp.edit().putBoolean("hide_ha_sidebar", value).apply()

    var nightDimEnabled: Boolean
        get() = sp.getBoolean("night_dim_enabled", ${config.nightDimEnabled})
        set(value) = sp.edit().putBoolean("night_dim_enabled", value).apply()

    var nightStartHour: Int
        get() = sp.getInt("night_start_hour", ${config.nightStartHour})
        set(value) = sp.edit().putInt("night_start_hour", value.coerceIn(0, 23)).apply()

    var nightEndHour: Int
        get() = sp.getInt("night_end_hour", ${config.nightEndHour})
        set(value) = sp.edit().putInt("night_end_hour", value.coerceIn(0, 23)).apply()

    var dayBrightness: Int
        get() = sp.getInt("day_brightness", ${config.dayBrightness})
        set(value) = sp.edit().putInt("day_brightness", value.coerceIn(5, 100)).apply()

    var nightBrightness: Int
        get() = sp.getInt("night_brightness", ${config.nightBrightness})
        set(value) = sp.edit().putInt("night_brightness", value.coerceIn(1, 50)).apply()

    var screensaverEnabled: Boolean
        get() = sp.getBoolean("screensaver_enabled", ${config.screensaverEnabled})
        set(value) = sp.edit().putBoolean("screensaver_enabled", value).apply()

    var screensaverMinutes: Int
        get() = sp.getInt("screensaver_minutes", ${config.screensaverMinutes})
        set(value) = sp.edit().putInt("screensaver_minutes", value.coerceIn(1, 120)).apply()

    var motionWakeEnabled: Boolean
        get() = sp.getBoolean("motion_wake_enabled", ${config.motionWakeEnabled})
        set(value) = sp.edit().putBoolean("motion_wake_enabled", value).apply()

    var motionSensitivity: Int
        get() = sp.getInt("motion_sensitivity", ${config.motionSensitivity})
        set(value) = sp.edit().putInt("motion_sensitivity", value.coerceIn(10, 95)).apply()

    var batteryWebhookEnabled: Boolean
        get() = sp.getBoolean("battery_webhook_enabled", ${config.batteryWebhookEnabled})
        set(value) = sp.edit().putBoolean("battery_webhook_enabled", value).apply()

    var batteryWebhookUrl: String
        get() = sp.getString("battery_webhook_url", "${escapeKotlinString(config.batteryWebhookUrl)}")
            ?: "${escapeKotlinString(config.batteryWebhookUrl)}"
        set(value) = sp.edit().putString("battery_webhook_url", value.trim()).apply()

    var batteryIntervalMin: Int
        get() = sp.getInt("battery_interval_min", ${config.batteryIntervalMin})
        set(value) = sp.edit().putInt("battery_interval_min", value.coerceIn(1, 60)).apply()

    var pinEnabled: Boolean
        get() = sp.getBoolean("pin_enabled", ${config.pinEnabled})
        set(value) = sp.edit().putBoolean("pin_enabled", value).apply()

    var pinCode: String
        get() = sp.getString("pin_code", "${escapeKotlinString(config.pinCode)}") ?: "1234"
        set(value) = sp.edit().putString("pin_code", value.trim().ifEmpty { "1234" }).apply()
}
`;

  files[`app/src/main/java/${pkgPath}/AppManual.kt`] = generateAppManualKt();

  files[`app/src/main/java/${pkgPath}/BootReceiver.kt`] = `package ${pkg}

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Handler
import android.os.Looper

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: return
        if (
            action == Intent.ACTION_BOOT_COMPLETED ||
            action == Intent.ACTION_LOCKED_BOOT_COMPLETED ||
            action == "android.intent.action.QUICKBOOT_POWERON" ||
            action == "com.htc.intent.action.QUICKBOOT_POWERON"
        ) {
            val prefs = try {
                Prefs(context)
            } catch (_: Exception) {
                // Direct Boot során a tároló még zárolt lehet
                return
            }
            if (!prefs.autoStartOnBoot) return

            val appContext = context.applicationContext
            val pendingResult = goAsync()
            // 3 mp kímélő késleltetés, hogy a BMAX rendszer és a Wi-Fi nyugodtan betöltsön
            Handler(Looper.getMainLooper()).postDelayed({
                try {
                    val launchIntent = Intent(appContext, MainActivity::class.java).apply {
                        addFlags(
                            Intent.FLAG_ACTIVITY_NEW_TASK or
                                Intent.FLAG_ACTIVITY_CLEAR_TOP or
                                Intent.FLAG_ACTIVITY_SINGLE_TOP
                        )
                    }
                    appContext.startActivity(launchIntent)
                } catch (_: Exception) {
                    // Android 10+ háttérindítási korlátozás (megoldás: Más appok felett engedély vagy Kezdőlap mód)
                } finally {
                    pendingResult.finish()
                }
            }, 3000L)
        }
    }
}
`;

  files[`app/src/main/java/${pkgPath}/BatteryReporter.kt`] = `package ${pkg}

import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.BatteryManager
import android.os.Build
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

object BatteryReporter {
    private val executor = Executors.newSingleThreadExecutor()

    data class BatteryState(val level: Int, val charging: Boolean)

    fun readBatteryState(context: Context): BatteryState {
        val intent = context.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        val level = intent?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
        val scale = intent?.getIntExtra(BatteryManager.EXTRA_SCALE, 100) ?: 100
        val status = intent?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) ?: -1
        val pct = if (level >= 0 && scale > 0) (level * 100) / scale else -1
        val isCharging = status == BatteryManager.BATTERY_STATUS_CHARGING ||
            status == BatteryManager.BATTERY_STATUS_FULL
        return BatteryState(pct, isCharging)
    }

    fun sendToWebhook(context: Context, webhookUrl: String) {
        if (webhookUrl.isBlank()) return
        val state = readBatteryState(context)
        if (state.level < 0) return

        executor.execute {
            try {
                val url = URL(webhookUrl)
                val conn = (url.openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    connectTimeout = 5000
                    readTimeout = 5000
                    doOutput = true
                    setRequestProperty("Content-Type", "application/json; charset=UTF-8")
                }
                val payload = """
                    {
                      "battery": ${'$'}{state.level},
                      "charging": ${'$'}{state.charging},
                      "app": "${APP_META.name}",
                      "version": "${'$'}{BuildConfig.VERSION_NAME}",
                      "device": "${'$'}{Build.MANUFACTURER} ${'$'}{Build.MODEL}"
                    }
                """.trimIndent()
                OutputStreamWriter(conn.outputStream, Charsets.UTF_8).use { writer ->
                    writer.write(payload)
                    writer.flush()
                }
                conn.responseCode
                conn.disconnect()
            } catch (_: Exception) {
                // Csendes újrapróbálkozás a következő időzített ciklusban
            }
        }
    }
}
`;

  files[`app/src/main/java/${pkgPath}/MotionDetector.kt`] = `package ${pkg}

import android.content.Context
import android.util.Size
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.core.content.ContextCompat
import androidx.lifecycle.LifecycleOwner
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import kotlin.math.abs

/**
 * Alacsony CPU-igényű elülső kamerás mozgásérzékelő (luma különbség elemzés ~2 fps-sel).
 * Kifejezetten belépő szintű fali tabletekre (pl. BMAX I9 Plus) optimalizálva.
 */
class MotionDetector(
    private val context: Context,
    private val lifecycleOwner: LifecycleOwner,
    private val onMotionDetected: () -> Unit
) {
    private var cameraProvider: ProcessCameraProvider? = null
    private val analysisExecutor: ExecutorService = Executors.newSingleThreadExecutor()
    private var previousSample: IntArray? = null
    private var lastAnalyzedMs: Long = 0L
    @Volatile
    var sensitivity: Int = 55

    fun start() {
        val future = ProcessCameraProvider.getInstance(context)
        future.addListener({
            try {
                val provider = future.get()
                cameraProvider = provider
                val analysis = ImageAnalysis.Builder()
                    .setTargetResolution(Size(160, 120))
                    .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                    .build()

                analysis.setAnalyzer(analysisExecutor) { image ->
                    analyzeFrame(image)
                }

                provider.unbindAll()
                val selector = if (provider.hasCamera(CameraSelector.DEFAULT_FRONT_CAMERA)) {
                    CameraSelector.DEFAULT_FRONT_CAMERA
                } else {
                    CameraSelector.DEFAULT_BACK_CAMERA
                }
                provider.bindToLifecycle(lifecycleOwner, selector, analysis)
            } catch (_: Exception) {
                // Kamera nem elérhető vagy nincs engedély
            }
        }, ContextCompat.getMainExecutor(context))
    }

    fun stop() {
        try {
            cameraProvider?.unbindAll()
        } catch (_: Exception) {
        }
        previousSample = null
    }

    fun release() {
        stop()
        analysisExecutor.shutdown()
    }

    private fun analyzeFrame(image: ImageProxy) {
        try {
            val now = System.currentTimeMillis()
            if (now - lastAnalyzedMs < 500L) return
            lastAnalyzedMs = now

            val buffer = image.planes[0].buffer
            val remaining = buffer.remaining()
            if (remaining <= 0) return

            val step = (remaining / 64).coerceAtLeast(1)
            val sampleCount = (remaining / step).coerceAtMost(64)
            val current = IntArray(sampleCount)
            for (i in 0 until sampleCount) {
                current[i] = buffer.get(i * step).toInt() and 0xFF
            }

            val prev = previousSample
            previousSample = current
            if (prev != null && prev.size == current.size) {
                var diffSum = 0
                for (i in current.indices) {
                    diffSum += abs(current[i] - prev[i])
                }
                val avgDiff = diffSum.toFloat() / current.size
                // Magasabb érzékenység = kisebb küszöbérték (kb. 6..38 tartomány)
                val threshold = 42f - (sensitivity * 0.36f)
                if (avgDiff > threshold) {
                    onMotionDetected()
                }
            }
        } finally {
            image.close()
        }
    }
}
`;

  files[`app/src/main/java/${pkgPath}/ManualDialog.kt`] = `package ${pkg}

import android.app.AlertDialog
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.view.Gravity
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast

object ManualDialog {
    fun show(context: Context) {
        val density = context.resources.displayMetrics.density
        fun dp(value: Int) = (value * density).toInt()

        val root = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#0B1220"))
            setPadding(dp(20), dp(20), dp(20), dp(20))
        }

        val header = TextView(context).apply {
            text = "${APP_META.name} Kézikönyv & Újdonságok"
            setTextColor(Color.WHITE)
            textSize = 20f
            setTypeface(typeface, Typeface.BOLD)
        }
        val subtitle = TextView(context).apply {
            text = "Aktuális verzió: v${'$'}{BuildConfig.VERSION_NAME} (build ${'$'}{BuildConfig.VERSION_CODE}) · Offline dokumentáció"
            setTextColor(Color.parseColor("#94A3B8"))
            textSize = 13f
            setPadding(0, dp(4), 0, dp(16))
        }
        root.addView(header)
        root.addView(subtitle)

        // 1. Verziótörténet szekció
        addSectionHeader(context, root, "Verziótörténet", ::dp)
        for (rel in AppManual.releaseNotes) {
            val card = createCard(context, ::dp)
            card.addView(TextView(context).apply {
                text = "${'$'}{rel.version} · ${'$'}{rel.date}"
                setTextColor(Color.parseColor("#38BDF8"))
                textSize = 15f
                setTypeface(typeface, Typeface.BOLD)
            })
            card.addView(TextView(context).apply {
                text = rel.summary
                setTextColor(Color.parseColor("#E2E8F0"))
                textSize = 13f
                setPadding(0, dp(4), 0, dp(8))
            })
            for (change in rel.changes) {
                card.addView(TextView(context).apply {
                    text = "• ${'$'}change"
                    setTextColor(Color.parseColor("#CBD5E1"))
                    textSize = 13f
                    setPadding(0, dp(2), 0, dp(2))
                })
            }
            root.addView(card)
        }

        // 2. Kézikönyv szekciók
        for (section in AppManual.sections) {
            addSectionHeader(context, root, section.title, ::dp)
            root.addView(TextView(context).apply {
                text = section.intro
                setTextColor(Color.parseColor("#94A3B8"))
                textSize = 13f
                setPadding(0, 0, 0, dp(8))
            })
            val card = createCard(context, ::dp)
            section.items.forEachIndexed { idx, item ->
                card.addView(TextView(context).apply {
                    text = item.title
                    setTextColor(Color.WHITE)
                    textSize = 14f
                    setTypeface(typeface, Typeface.BOLD)
                    setPadding(0, if (idx == 0) 0 else dp(10), 0, dp(2))
                })
                card.addView(TextView(context).apply {
                    text = item.detail
                    setTextColor(Color.parseColor("#CBD5E1"))
                    textSize = 13f
                })
            }
            root.addView(card)
        }

        // 3. Home Assistant 20-80% Webhook YAML példa
        addSectionHeader(context, root, "Home Assistant 20%–80% akkuvédelem YAML", ::dp)
        val yamlCard = createCard(context, ::dp)
        yamlCard.addView(TextView(context).apply {
            text = AppManual.batteryAutomationYaml
            setTextColor(Color.parseColor("#BAE6FD"))
            textSize = 11.5f
            typeface = Typeface.MONOSPACE
        })
        val copyBtn = Button(context).apply {
            text = "YAML másolása vágólapra"
            setTextColor(Color.parseColor("#0B1220"))
            setBackgroundColor(Color.parseColor("#38BDF8"))
            setOnClickListener {
                val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                cm.setPrimaryClip(ClipData.newPlainText("HomeFrame YAML", AppManual.batteryAutomationYaml))
                Toast.makeText(context, "YAML vágólapra másolva", Toast.LENGTH_SHORT).show()
            }
        }
        yamlCard.addView(copyBtn, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { topMargin = dp(12) })
        root.addView(yamlCard)

        val scroll = ScrollView(context).apply {
            addView(root)
        }

        val dialog = AlertDialog.Builder(context)
            .setView(scroll)
            .setPositiveButton("Bezárás", null)
            .create()

        dialog.show()
        dialog.window?.setLayout(
            (context.resources.displayMetrics.widthPixels * 0.90).toInt(),
            (context.resources.displayMetrics.heightPixels * 0.88).toInt()
        )
    }

    private fun addSectionHeader(
        context: Context,
        parent: LinearLayout,
        title: String,
        dp: (Int) -> Int
    ) {
        parent.addView(TextView(context).apply {
            text = title
            setTextColor(Color.WHITE)
            textSize = 16f
            setTypeface(typeface, Typeface.BOLD)
            setPadding(0, dp(16), 0, dp(6))
        })
    }

    private fun createCard(context: Context, dp: (Int) -> Int): LinearLayout {
        val bg = GradientDrawable().apply {
            setColor(Color.parseColor("#111827"))
            cornerRadius = dp(12).toFloat()
            setStroke(dp(1), Color.parseColor("#1E293B"))
        }
        return LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            background = bg
            setPadding(dp(16), dp(14), dp(16), dp(14))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply {
                bottomMargin = dp(10)
                gravity = Gravity.CENTER_HORIZONTAL
            }
        }
    }
}
`;

  files[`app/src/main/java/${pkgPath}/SettingsDialog.kt`] = `package ${pkg}

import android.app.AlertDialog
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import android.text.InputType
import android.view.Gravity
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.SeekBar
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.widget.SwitchCompat
import androidx.webkit.WebViewCompat

object SettingsDialog {
    interface Callbacks {
        fun onSettingsSaved()
        fun onReloadRequested()
        fun onClearCacheRequested()
        fun onTestScreensaverRequested()
        fun onExitRequested()
    }

    fun show(context: Context, prefs: Prefs, callbacks: Callbacks) {
        val density = context.resources.displayMetrics.density
        fun dp(value: Int) = (value * density).toInt()

        val root = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#0B1220"))
            setPadding(dp(20), dp(20), dp(20), dp(20))
        }

        // Fejléc + Kézikönyv gomb + kiemelt verziójelző
        val topRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        val titleBlock = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        titleBlock.addView(TextView(context).apply {
            text = "${APP_META.name} Rejtett Menü"
            setTextColor(Color.WHITE)
            textSize = 20f
            setTypeface(typeface, Typeface.BOLD)
        })
        val battery = BatteryReporter.readBatteryState(context)
        val batteryLabel = if (battery.level >= 0) "${'$'}{battery.level}%${'$'}{if (battery.charging) " (töltés)" else ""}" else "—"
        titleBlock.addView(TextView(context).apply {
            text = "Verzió: v${'$'}{BuildConfig.VERSION_NAME} (build ${'$'}{BuildConfig.VERSION_CODE})"
            setTextColor(Color.parseColor("#38BDF8"))
            textSize = 14f
            typeface = Typeface.MONOSPACE
            setTypeface(typeface, Typeface.BOLD)
            setPadding(0, dp(4), 0, 0)
        })
        titleBlock.addView(TextView(context).apply {
            text = "Akku: ${'$'}batteryLabel · ${'$'}{Build.MANUFACTURER} ${'$'}{Build.MODEL}"
            setTextColor(Color.parseColor("#94A3B8"))
            textSize = 12f
            setPadding(0, dp(2), 0, 0)
        })
        val manualBtn = Button(context).apply {
            text = "Kézikönyv"
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.parseColor("#1E293B"))
            setOnClickListener { ManualDialog.show(context) }
        }
        topRow.addView(titleBlock)
        topRow.addView(manualBtn)
        root.addView(topRow)

        // 1. Kapcsolat szekció
        addSectionTitle(context, root, "Home Assistant kapcsolat", ::dp)
        val urlInput = addTextField(context, root, "Home Assistant URL", prefs.haUrl, InputType.TYPE_TEXT_VARIATION_URI, ::dp)

        val quickRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, dp(4), 0, dp(12))
        }
        val reloadBtn = Button(context).apply {
            text = "Újratöltés"
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.parseColor("#1E293B"))
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply { marginEnd = dp(8) }
        }
        val clearCacheBtn = Button(context).apply {
            text = "Cache törlése"
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.parseColor("#1E293B"))
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        quickRow.addView(reloadBtn)
        quickRow.addView(clearCacheBtn)
        root.addView(quickRow)

        // 2. Kiosk kapcsolók
        addSectionTitle(context, root, "Kiosk és megbízhatóság", ::dp)
        val swImmersive = addSwitchRow(context, root, "Teljes képernyős (Immersive) mód", "Állapotsáv és navigációs gombok elrejtése", prefs.immersiveMode, ::dp)
        val swKeepOn = addSwitchRow(context, root, "Kijelző folyamatos ébrentartása", "A tablet nem zár le tétlenség esetén", prefs.keepScreenOn, ::dp)
        val swBoot = addSwitchRow(context, root, "Automatikus indulás bootkor", "Áramszünet után 3 mp késleltetéssel elindul", prefs.autoStartOnBoot, ::dp)
        val swLauncher = addSwitchRow(context, root, "Kezdőlap (Kiosk Launcher) mód", "Legbiztosabb Android 12 boot: alapértelmezett kezdőképernyő", prefs.kioskLauncherMode, ::dp)

        // Android 10–15 boot-engedély állapot és 1-kattintásos gombok
        val canOverlay = Settings.canDrawOverlays(context)
        val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
        val ignoringBattery = pm.isIgnoringBatteryOptimizations(context.packageName)
        val homeIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
        val defaultHomePkg = context.packageManager
            .resolveActivity(homeIntent, PackageManager.MATCH_DEFAULT_ONLY)
            ?.activityInfo?.packageName
        val isDefaultHome = defaultHomePkg == context.packageName

        val bootCardBg = GradientDrawable().apply {
            setColor(Color.parseColor("#111827"))
            cornerRadius = dp(10).toFloat()
            setStroke(dp(1), Color.parseColor(if (canOverlay || isDefaultHome) "#14532D" else "#78350F"))
        }
        val bootCard = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            background = bootCardBg
            setPadding(dp(14), dp(12), dp(14), dp(12))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { bottomMargin = dp(10) }
        }
        bootCard.addView(TextView(context).apply {
            text = "Android 12+ automatikus indulás ellenőrzés"
            setTextColor(Color.WHITE)
            textSize = 13f
            setTypeface(typeface, Typeface.BOLD)
        })
        bootCard.addView(TextView(context).apply {
            text = "Más appok felett: ${'$'}{if (canOverlay) "✓ Engedélyezve" else "✗ Hiányzik (boot-hoz szükséges)"}  ·  Akku: ${'$'}{if (ignoringBattery) "✓ Korlátlan" else "✗ Optimalizált"}  ·  Kezdőlap: ${'$'}{if (isDefaultHome) "✓ HomeFrame" else "Eredeti"}"
            setTextColor(if (canOverlay || isDefaultHome) Color.parseColor("#6EE7B7") else Color.parseColor("#FBBF24"))
            textSize = 11.5f
            setPadding(0, dp(4), 0, dp(10))
        })
        val bootBtnRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
        }
        val overlayBtn = Button(context).apply {
            text = if (canOverlay) "Más appok ✓" else "Más appok engedély"
            textSize = 11.5f
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.parseColor("#1E293B"))
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply { marginEnd = dp(6) }
            setOnClickListener {
                try {
                    val intent = Intent(
                        Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                        Uri.parse("package:${'$'}{context.packageName}")
                    ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    context.startActivity(intent)
                } catch (_: Exception) {
                    Toast.makeText(context, "Nyisd meg: Beállítások → Alkalmazások → Megjelenítés más appok felett", Toast.LENGTH_LONG).show()
                }
            }
        }
        val batteryOptBtn = Button(context).apply {
            text = if (ignoringBattery) "Akku ✓" else "Akku: Korlátlan"
            textSize = 11.5f
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.parseColor("#1E293B"))
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply { marginEnd = dp(6) }
            setOnClickListener {
                try {
                    val intent = Intent(
                        Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                        Uri.parse("package:${'$'}{context.packageName}")
                    ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    context.startActivity(intent)
                } catch (_: Exception) {
                    try {
                        context.startActivity(
                            Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
                                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        )
                    } catch (_: Exception) {
                        Toast.makeText(context, "Beállítások → Alkalmazások → HomeFrame → Akkumulátor → Korlátlan", Toast.LENGTH_LONG).show()
                    }
                }
            }
        }
        val homePickerBtn = Button(context).apply {
            text = if (isDefaultHome) "Kezdőlap ✓" else "Kezdőlap választás"
            textSize = 11.5f
            setTextColor(Color.parseColor("#0B1220"))
            setBackgroundColor(Color.parseColor("#38BDF8"))
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
            setOnClickListener {
                prefs.kioskLauncherMode = true
                swLauncher.isChecked = true
                try {
                    val component = ComponentName(context, "${'$'}{context.packageName}.KioskHomeLauncher")
                    context.packageManager.setComponentEnabledSetting(
                        component,
                        PackageManager.COMPONENT_ENABLED_STATE_ENABLED,
                        PackageManager.DONT_KILL_APP
                    )
                    context.startActivity(
                        Intent(Settings.ACTION_HOME_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    )
                } catch (_: Exception) {
                    Toast.makeText(context, "Beállítások → Alapértelmezett alkalmazások → Kezdőlap → HomeFrame", Toast.LENGTH_LONG).show()
                }
            }
        }
        bootBtnRow.addView(overlayBtn)
        bootBtnRow.addView(batteryOptBtn)
        bootBtnRow.addView(homePickerBtn)
        bootCard.addView(bootBtnRow)
        root.addView(bootCard)

        val swHideHeader = addSwitchRow(context, root, "HA felső fejléc elrejtése", "Eltünteti a HA felső sávját (mély Shadow DOM)", prefs.hideHaHeader, ::dp)
        val swHideSidebar = addSwitchRow(context, root, "HA bal oldalsáv elrejtése", "Eltünteti a HA oldalsó menüjét és menügombját", prefs.hideHaSidebar, ::dp)
        val swWatchdog = addSwitchRow(context, root, "Watchdog (öngyógyítás)", "Hálózati vagy HA hiba esetén újratöltés", prefs.watchdogEnabled, ::dp)
        val watchdogInput = addTextField(context, root, "Watchdog újrapróbálkozás (mp)", prefs.watchdogTimeoutSec.toString(), InputType.TYPE_CLASS_NUMBER, ::dp)

        // 3. Kijelző, fényerő és képernyőkímélő
        addSectionTitle(context, root, "Fényerő és képernyőkímélő", ::dp)
        val swNightDim = addSwitchRow(context, root, "Éjszakai fényerő-ütemezés", "Automatikus halványítás éjszakára", prefs.nightDimEnabled, ::dp)
        val nightStartInput = addTextField(context, root, "Éjszakai mód kezdete (óra, 0–23)", prefs.nightStartHour.toString(), InputType.TYPE_CLASS_NUMBER, ::dp)
        val nightEndInput = addTextField(context, root, "Éjszakai mód vége (óra, 0–23)", prefs.nightEndHour.toString(), InputType.TYPE_CLASS_NUMBER, ::dp)
        val dayBrightSeek = addSliderRow(context, root, "Nappali fényerő", prefs.dayBrightness, 100, "%", ::dp)
        val nightBrightSeek = addSliderRow(context, root, "Éjszakai fényerő", prefs.nightBrightness, 50, "%", ::dp)

        val swScreensaver = addSwitchRow(context, root, "Képernyőkímélő óra mód", "Tétlenség után sötét digitális óra", prefs.screensaverEnabled, ::dp)
        val saverMinInput = addTextField(context, root, "Képernyőkímélő késleltetés (perc)", prefs.screensaverMinutes.toString(), InputType.TYPE_CLASS_NUMBER, ::dp)

        val swMotion = addSwitchRow(context, root, "Elülső kamerás mozgásérzékelés", "Mozgásra felébreszti a képernyőkímélőt", prefs.motionWakeEnabled, ::dp)
        val motionSensSeek = addSliderRow(context, root, "Mozgás érzékenység", prefs.motionSensitivity, 95, "%", ::dp)

        val testSaverBtn = Button(context).apply {
            text = "Képernyőkímélő kipróbálása most"
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.parseColor("#1E293B"))
        }
        root.addView(testSaverBtn, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { topMargin = dp(4); bottomMargin = dp(8) })

        // 4. Akku-védelem & PIN
        addSectionTitle(context, root, "Akkumulátor-védelem és PIN", ::dp)
        val swBattery = addSwitchRow(context, root, "Akkumulátor-jelentés (HA Webhook)", "20%–80% töltésvezérléshez küldi a töltöttséget", prefs.batteryWebhookEnabled, ::dp)
        val webhookInput = addTextField(context, root, "Webhook URL", prefs.batteryWebhookUrl, InputType.TYPE_TEXT_VARIATION_URI, ::dp)
        val intervalInput = addTextField(context, root, "Küldési időköz (perc)", prefs.batteryIntervalMin.toString(), InputType.TYPE_CLASS_NUMBER, ::dp)

        val swPin = addSwitchRow(context, root, "PIN-kód védelem a menühöz", "4 számjegyű kód megnyitáskor", prefs.pinEnabled, ::dp)
        val pinInput = addTextField(context, root, "PIN-kód", prefs.pinCode, InputType.TYPE_CLASS_NUMBER, ::dp)

        // 5. Verzió és eszköz információ
        addSectionTitle(context, root, "Verzió és eszköz", ::dp)
        val versionCardBg = GradientDrawable().apply {
            setColor(Color.parseColor("#111827"))
            cornerRadius = dp(10).toFloat()
            setStroke(dp(1), Color.parseColor("#1E3A5F"))
        }
        val versionCard = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            background = versionCardBg
            setPadding(dp(14), dp(12), dp(14), dp(12))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { bottomMargin = dp(8) }
        }
        versionCard.addView(TextView(context).apply {
            text = "${APP_META.name} v${'$'}{BuildConfig.VERSION_NAME} (build ${'$'}{BuildConfig.VERSION_CODE})"
            setTextColor(Color.parseColor("#38BDF8"))
            textSize = 15f
            typeface = Typeface.MONOSPACE
            setTypeface(typeface, Typeface.BOLD)
        })
        versionCard.addView(TextView(context).apply {
            text = "Kiadás dátuma: ${APP_META.releaseDate}"
            setTextColor(Color.parseColor("#CBD5E1"))
            textSize = 12.5f
            setPadding(0, dp(4), 0, 0)
        })
        versionCard.addView(TextView(context).apply {
            text = "Eszköz: ${'$'}{Build.MANUFACTURER} ${'$'}{Build.MODEL} · Android ${'$'}{Build.VERSION.RELEASE}"
            setTextColor(Color.parseColor("#94A3B8"))
            textSize = 12.5f
            setPadding(0, dp(2), 0, 0)
        })
        val webViewPkg = WebViewCompat.getCurrentWebViewPackage(context)
        val webViewVer = webViewPkg?.versionName ?: "Ismeretlen"
        val webViewMajor = webViewVer.substringBefore('.').toIntOrNull() ?: 999
        versionCard.addView(TextView(context).apply {
            text = "WebView motor: ${'$'}webViewVer"
            setTextColor(if (webViewMajor < 115) Color.parseColor("#F59E0B") else Color.parseColor("#94A3B8"))
            textSize = 12.5f
            setPadding(0, dp(2), 0, 0)
        })
        if (webViewMajor < 115) {
            versionCard.addView(TextView(context).apply {
                text = "Tipp: Frissítsd a Play Áruházban az Android System WebView appot a gyors kameraképhez!"
                setTextColor(Color.parseColor("#FBBF24"))
                textSize = 11.5f
                setPadding(0, dp(4), 0, 0)
            })
        }
        versionCard.addView(TextView(context).apply {
            text = "Akkumulátor: ${'$'}batteryLabel"
            setTextColor(Color.parseColor("#94A3B8"))
            textSize = 12.5f
            setPadding(0, dp(2), 0, 0)
        })
        root.addView(versionCard)

        // Alsó műveleti gombok
        val footerRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, dp(12), 0, 0)
        }
        val exitBtn = Button(context).apply {
            text = "Kilépés"
            setTextColor(Color.parseColor("#FCA5A5"))
            setBackgroundColor(Color.parseColor("#3B1219"))
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply { marginEnd = dp(8) }
        }
        val saveBtn = Button(context).apply {
            text = "Mentés és alkalmazás"
            setTextColor(Color.parseColor("#0B1220"))
            setBackgroundColor(Color.parseColor("#38BDF8"))
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1.5f)
        }
        footerRow.addView(exitBtn)
        footerRow.addView(saveBtn)
        root.addView(footerRow)

        val scroll = ScrollView(context).apply { addView(root) }
        val dialog = AlertDialog.Builder(context)
            .setView(scroll)
            .create()

        reloadBtn.setOnClickListener {
            dialog.dismiss()
            callbacks.onReloadRequested()
        }
        clearCacheBtn.setOnClickListener {
            dialog.dismiss()
            callbacks.onClearCacheRequested()
        }
        testSaverBtn.setOnClickListener {
            dialog.dismiss()
            callbacks.onTestScreensaverRequested()
        }
        exitBtn.setOnClickListener {
            dialog.dismiss()
            callbacks.onExitRequested()
        }
        saveBtn.setOnClickListener {
            prefs.haUrl = urlInput.text.toString().trim().ifEmpty { prefs.haUrl }
            prefs.immersiveMode = swImmersive.isChecked
            prefs.keepScreenOn = swKeepOn.isChecked
            prefs.autoStartOnBoot = swBoot.isChecked
            prefs.kioskLauncherMode = swLauncher.isChecked
            prefs.hideHaHeader = swHideHeader.isChecked
            prefs.hideHaSidebar = swHideSidebar.isChecked
            prefs.watchdogEnabled = swWatchdog.isChecked
            prefs.watchdogTimeoutSec = watchdogInput.text.toString().toIntOrNull() ?: prefs.watchdogTimeoutSec
            prefs.nightDimEnabled = swNightDim.isChecked
            prefs.nightStartHour = nightStartInput.text.toString().toIntOrNull() ?: prefs.nightStartHour
            prefs.nightEndHour = nightEndInput.text.toString().toIntOrNull() ?: prefs.nightEndHour
            prefs.dayBrightness = dayBrightSeek.progress.coerceAtLeast(5)
            prefs.nightBrightness = nightBrightSeek.progress.coerceAtLeast(1)
            prefs.screensaverEnabled = swScreensaver.isChecked
            prefs.screensaverMinutes = saverMinInput.text.toString().toIntOrNull() ?: prefs.screensaverMinutes
            prefs.motionWakeEnabled = swMotion.isChecked
            prefs.motionSensitivity = motionSensSeek.progress.coerceAtLeast(10)
            prefs.batteryWebhookEnabled = swBattery.isChecked
            prefs.batteryWebhookUrl = webhookInput.text.toString().trim()
            prefs.batteryIntervalMin = intervalInput.text.toString().toIntOrNull() ?: prefs.batteryIntervalMin
            prefs.pinEnabled = swPin.isChecked
            prefs.pinCode = pinInput.text.toString().trim().ifEmpty { "1234" }

            dialog.dismiss()
            callbacks.onSettingsSaved()
        }

        dialog.show()
        dialog.window?.setLayout(
            (context.resources.displayMetrics.widthPixels * 0.90).toInt(),
            (context.resources.displayMetrics.heightPixels * 0.88).toInt()
        )
    }

    private fun addSectionTitle(context: Context, parent: LinearLayout, title: String, dp: (Int) -> Int) {
        parent.addView(TextView(context).apply {
            text = title
            setTextColor(Color.parseColor("#38BDF8"))
            textSize = 14f
            setTypeface(typeface, Typeface.BOLD)
            setPadding(0, dp(16), 0, dp(6))
        })
    }

    private fun addTextField(
        context: Context,
        parent: LinearLayout,
        label: String,
        initial: String,
        inputType: Int,
        dp: (Int) -> Int
    ): EditText {
        parent.addView(TextView(context).apply {
            text = label
            setTextColor(Color.parseColor("#CBD5E1"))
            textSize = 12.5f
            setPadding(0, dp(4), 0, dp(4))
        })
        val bg = GradientDrawable().apply {
            setColor(Color.parseColor("#111827"))
            cornerRadius = dp(8).toFloat()
            setStroke(dp(1), Color.parseColor("#334155"))
        }
        val edit = EditText(context).apply {
            setText(initial)
            setTextColor(Color.WHITE)
            setHintTextColor(Color.parseColor("#64748B"))
            this.inputType = inputType
            background = bg
            setPadding(dp(12), dp(10), dp(12), dp(10))
            textSize = 14f
        }
        parent.addView(edit, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { bottomMargin = dp(8) })
        return edit
    }

    private fun addSwitchRow(
        context: Context,
        parent: LinearLayout,
        title: String,
        subtitle: String,
        checked: Boolean,
        dp: (Int) -> Int
    ): SwitchCompat {
        val bg = GradientDrawable().apply {
            setColor(Color.parseColor("#111827"))
            cornerRadius = dp(10).toFloat()
            setStroke(dp(1), Color.parseColor("#1E293B"))
        }
        val row = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            background = bg
            setPadding(dp(14), dp(12), dp(14), dp(12))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { bottomMargin = dp(8) }
        }
        val textCol = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        textCol.addView(TextView(context).apply {
            text = title
            setTextColor(Color.WHITE)
            textSize = 14f
            setTypeface(typeface, Typeface.BOLD)
        })
        textCol.addView(TextView(context).apply {
            text = subtitle
            setTextColor(Color.parseColor("#94A3B8"))
            textSize = 12f
        })
        val sw = SwitchCompat(context).apply {
            isChecked = checked
        }
        row.addView(textCol)
        row.addView(sw)
        parent.addView(row)
        return sw
    }

    private fun addSliderRow(
        context: Context,
        parent: LinearLayout,
        label: String,
        initial: Int,
        maxVal: Int,
        unit: String,
        dp: (Int) -> Int
    ): SeekBar {
        val labelView = TextView(context).apply {
            text = "${'$'}label: ${'$'}initial${'$'}unit"
            setTextColor(Color.parseColor("#CBD5E1"))
            textSize = 13f
            setPadding(0, dp(4), 0, dp(2))
        }
        val seek = SeekBar(context).apply {
            max = maxVal
            progress = initial
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(s: SeekBar?, progress: Int, fromUser: Boolean) {
                    labelView.text = "${'$'}label: ${'$'}progress${'$'}unit"
                }
                override fun onStartTrackingTouch(s: SeekBar?) {}
                override fun onStopTrackingTouch(s: SeekBar?) {}
            })
        }
        parent.addView(labelView)
        parent.addView(seek, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { bottomMargin = dp(8) })
        return seek
    }
}
`;

  files[`app/src/main/java/${pkgPath}/MainActivity.kt`] = `package ${pkg}

import android.Manifest
import android.annotation.SuppressLint
import android.app.AlertDialog
import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Typeface
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.text.InputType
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

class MainActivity : AppCompatActivity() {

    private lateinit var prefs: Prefs
    private lateinit var webView: WebView
    private lateinit var watchdogBanner: TextView
    private lateinit var screensaverLayer: LinearLayout
    private lateinit var saverClockText: TextView
    private lateinit var saverDateText: TextView

    private val handler = Handler(Looper.getMainLooper())
    private var motionDetector: MotionDetector? = null
    private var connectivityManager: ConnectivityManager? = null
    private var networkCallbackRegistered = false

    private var cornerTapCount = 0
    private var lastCornerTapMs = 0L
    private var lastLoadedUrl = ""
    private var lastInteractionMs = System.currentTimeMillis()
    private var watchdogPending = false

    private val networkCallback = object : ConnectivityManager.NetworkCallback() {
        override fun onAvailable(network: Network) {
            runOnUiThread {
                // Boot vagy Wi-Fi szakadás után amint megjön a hálózat, azonnal újratölt
                if (watchdogPending) {
                    handler.removeCallbacks(watchdogReloadTask)
                    watchdogPending = false
                    watchdogBanner.visibility = View.GONE
                    webView.loadUrl(prefs.haUrl)
                }
            }
        }
    }

    private val minuteTicker = object : Runnable {
        override fun run() {
            applyBrightnessSchedule()
            updateScreensaverClock()
            checkScreensaverIdle()
            handler.postDelayed(this, 15_000L)
        }
    }

    private val batteryTicker = object : Runnable {
        override fun run() {
            if (prefs.batteryWebhookEnabled && prefs.batteryWebhookUrl.isNotBlank()) {
                BatteryReporter.sendToWebhook(this@MainActivity, prefs.batteryWebhookUrl)
            }
            val delayMs = prefs.batteryIntervalMin.coerceAtLeast(1) * 60_000L
            handler.postDelayed(this, delayMs)
        }
    }

    private val watchdogReloadTask = Runnable {
        watchdogPending = false
        watchdogBanner.visibility = View.GONE
        webView.loadUrl(prefs.haUrl)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs = Prefs(this)
        connectivityManager = getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager

        buildLayout()
        configureWebView()
        applyAllSettings(reloadIfUrlChanged = true)

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (screensaverLayer.visibility == View.VISIBLE) {
                    wakeFromScreensaver()
                } else if (webView.canGoBack()) {
                    webView.goBack()
                }
            }
        })
    }

    override fun onResume() {
        super.onResume()
        webView.onResume()
        webView.resumeTimers()
        applyImmersiveMode()
        applyBrightnessSchedule()
        registerWifiWatcher()
        handler.removeCallbacks(minuteTicker)
        handler.post(minuteTicker)
        handler.removeCallbacks(batteryTicker)
        handler.postDelayed(batteryTicker, 5_000L)
        syncMotionDetector()
    }

    override fun onPause() {
        super.onPause()
        unregisterWifiWatcher()
        handler.removeCallbacks(minuteTicker)
        handler.removeCallbacks(batteryTicker)
        handler.removeCallbacks(watchdogReloadTask)
        motionDetector?.stop()
    }

    override fun onDestroy() {
        super.onDestroy()
        unregisterWifiWatcher()
        motionDetector?.release()
        webView.destroy()
    }

    private fun registerWifiWatcher() {
        if (networkCallbackRegistered) return
        try {
            val req = NetworkRequest.Builder()
                .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                .build()
            connectivityManager?.registerNetworkCallback(req, networkCallback)
            networkCallbackRegistered = true
        } catch (_: Exception) {
        }
    }

    private fun unregisterWifiWatcher() {
        if (!networkCallbackRegistered) return
        try {
            connectivityManager?.unregisterNetworkCallback(networkCallback)
        } catch (_: Exception) {
        }
        networkCallbackRegistered = false
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) {
            applyImmersiveMode()
        }
    }

    override fun dispatchTouchEvent(ev: MotionEvent?): Boolean {
        if (ev?.action == MotionEvent.ACTION_DOWN) {
            lastInteractionMs = System.currentTimeMillis()
            if (screensaverLayer.visibility == View.VISIBLE) {
                wakeFromScreensaver()
                return true
            }
        }
        return super.dispatchTouchEvent(ev)
    }

    private fun buildLayout() {
        val density = resources.displayMetrics.density
        fun dp(v: Int) = (v * density).toInt()

        val root = FrameLayout(this).apply {
            setBackgroundColor(Color.parseColor("#0B1220"))
        }

        webView = WebView(this)
        root.addView(webView, FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ))

        // Watchdog állapotjelző sáv (csak hiba esetén jelenik meg)
        watchdogBanner = TextView(this).apply {
            visibility = View.GONE
            setBackgroundColor(Color.parseColor("#CC7C2D12"))
            setTextColor(Color.WHITE)
            textSize = 14f
            gravity = Gravity.CENTER
            setPadding(dp(16), dp(10), dp(16), dp(10))
        }
        root.addView(watchdogBanner, FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.WRAP_CONTENT,
            Gravity.BOTTOM
        ))

        // Képernyőkímélő óra réteg
        screensaverLayer = LinearLayout(this).apply {
            visibility = View.GONE
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.parseColor("#05070B"))
            isClickable = true
            setOnClickListener { wakeFromScreensaver() }
        }
        saverClockText = TextView(this).apply {
            setTextColor(Color.parseColor("#E2E8F0"))
            textSize = 72f
            typeface = Typeface.MONOSPACE
            gravity = Gravity.CENTER
        }
        saverDateText = TextView(this).apply {
            setTextColor(Color.parseColor("#64748B"))
            textSize = 18f
            gravity = Gravity.CENTER
            setPadding(0, dp(8), 0, 0)
        }
        val saverHint = TextView(this).apply {
            text = "Érintsd meg a képernyőt a visszatéréshez"
            setTextColor(Color.parseColor("#334155"))
            textSize = 13f
            gravity = Gravity.CENTER
            setPadding(0, dp(36), 0, 0)
        }
        screensaverLayer.addView(saverClockText)
        screensaverLayer.addView(saverDateText)
        screensaverLayer.addView(saverHint)
        root.addView(screensaverLayer, FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ))

        // Láthatatlan bal felső 5× érintéses hotspot a rejtett menühöz
        val secretHotspot = View(this).apply {
            setBackgroundColor(Color.TRANSPARENT)
            setOnClickListener { handleSecretCornerTap() }
        }
        root.addView(secretHotspot, FrameLayout.LayoutParams(dp(96), dp(96), Gravity.TOP or Gravity.START))

        setContentView(root)
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView() {
        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true)

        // Hardveres GPU réteg a zökkenőmentes, alacsony késleltetésű élőképhez
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowContentAccess = true
            mediaPlaybackRequiresUserGesture = false
            mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
            useWideViewPort = true
            loadWithOverviewMode = true
            builtInZoomControls = false
            displayZoomControls = false
            cacheMode = WebSettings.LOAD_DEFAULT
            // Chrome-kompatibilis User-Agent, hogy a HA WebRTC élőképet küldjön 15 mp-es HLS helyett
            userAgentString = userAgentString
                .replace("; wv)", ")")
                .replace("Version/4.0 ", "")
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest) {
                runOnUiThread {
                    val allowed = request.resources.filter {
                        it == PermissionRequest.RESOURCE_PROTECTED_MEDIA_ID
                    }.toTypedArray()
                    if (allowed.isNotEmpty()) {
                        request.grant(allowed)
                    } else {
                        request.deny()
                    }
                }
            }
        }
        webView.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                watchdogBanner.visibility = View.GONE
                applyHaChromeSettings()
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                super.onReceivedError(view, request, error)
                if (request?.isForMainFrame == true) {
                    scheduleWatchdogReload()
                }
            }
        }
    }

    private fun applyHaChromeSettings() {
        val js = """
            (function() {
              window.__hfHideHeader = ${'$'}{prefs.hideHaHeader};
              window.__hfHideSidebar = ${'$'}{prefs.hideHaSidebar};

              function upsertStyle(root, id, css, enabled) {
                if (!root) return;
                var existing = root.getElementById ? root.getElementById(id) : root.querySelector('#' + id);
                if (enabled) {
                  if (!existing) {
                    var st = document.createElement('style');
                    st.id = id;
                    st.textContent = css;
                    root.appendChild(st);
                  }
                } else if (existing) {
                  existing.remove();
                }
              }

              function getHuiRootFast(mainRoot) {
                if (!mainRoot) return null;
                var resolver = mainRoot.querySelector('partial-panel-resolver');
                var panel = resolver && resolver.querySelector('ha-panel-lovelace');
                if (panel && panel.shadowRoot) {
                  var direct = panel.shadowRoot.querySelector('hui-root');
                  if (direct) return direct;
                }
                return null;
              }

              function applyHomeFrameChrome() {
                try {
                  var hideHeader = !!window.__hfHideHeader;
                  var hideSidebar = !!window.__hfHideSidebar;

                  var ha = document.querySelector('home-assistant');
                  var main = ha && ha.shadowRoot && ha.shadowRoot.querySelector('home-assistant-main');
                  var mainRoot = main && main.shadowRoot;
                  var drawer = mainRoot && mainRoot.querySelector('ha-drawer');
                  var drawerRoot = drawer && drawer.shadowRoot;

                  upsertStyle(
                    mainRoot,
                    'hf-hide-sidebar',
                    'ha-sidebar { display: none !important; } ha-drawer { --mdc-drawer-width: 0px !important; }',
                    hideSidebar
                  );
                  upsertStyle(
                    drawerRoot,
                    'hf-hide-drawer',
                    '.mdc-drawer { display: none !important; width: 0px !important; } .mdc-drawer-app-content { margin-left: 0px !important; padding-left: 0px !important; }',
                    hideSidebar
                  );

                  var huiRoot = getHuiRootFast(mainRoot);
                  if (huiRoot) {
                    var huiSr = huiRoot.shadowRoot;
                    upsertStyle(
                      huiSr,
                      'hf-hide-header',
                      '.header, app-header, .toolbar { display: none !important; height: 0px !important; } #view { min-height: 100vh !important; padding-top: 0px !important; margin-top: 0px !important; } :host { --header-height: 0px !important; }',
                      hideHeader
                    );
                    if (hideHeader) {
                      huiRoot.style.setProperty('--header-height', '0px');
                    } else {
                      huiRoot.style.removeProperty('--header-height');
                    }
                    upsertStyle(
                      huiSr,
                      'hf-hide-menu-btn',
                      'ha-menu-button { display: none !important; }',
                      hideSidebar
                    );
                  }
                } catch (e) {}
              }

              applyHomeFrameChrome();

              var needWatcher = !!window.__hfHideHeader || !!window.__hfHideSidebar;
              if (needWatcher && !window.__hfChromeTimer) {
                window.__hfChromeTimer = setInterval(applyHomeFrameChrome, 2000);
              } else if (!needWatcher && window.__hfChromeTimer) {
                clearInterval(window.__hfChromeTimer);
                window.__hfChromeTimer = null;
              }

              if (!window.__hfLocBound) {
                window.__hfLocBound = true;
                window.addEventListener('location-changed', function() {
                  setTimeout(applyHomeFrameChrome, 250);
                });
              }
            })();
        """.trimIndent()
        webView.evaluateJavascript(js, null)
    }

    private fun scheduleWatchdogReload() {
        if (!prefs.watchdogEnabled || watchdogPending) return
        watchdogPending = true
        val sec = prefs.watchdogTimeoutSec.coerceIn(5, 120)
        watchdogBanner.text = "A Home Assistant nem elérhető — újrapróbálkozás ${'$'}sec mp múlva..."
        watchdogBanner.visibility = View.VISIBLE
        handler.removeCallbacks(watchdogReloadTask)
        handler.postDelayed(watchdogReloadTask, sec * 1000L)
    }

    private fun handleSecretCornerTap() {
        val now = System.currentTimeMillis()
        if (now - lastCornerTapMs > 2500L) {
            cornerTapCount = 0
        }
        lastCornerTapMs = now
        cornerTapCount++

        if (cornerTapCount >= 5) {
            cornerTapCount = 0
            if (prefs.pinEnabled) {
                promptPinAndOpenSettings()
            } else {
                openSettingsDialog()
            }
        }
    }

    private fun promptPinAndOpenSettings() {
        val input = EditText(this).apply {
            inputType = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_VARIATION_PASSWORD
            hint = "4 számjegyű PIN"
        }
        AlertDialog.Builder(this)
            .setTitle("${APP_META.name} PIN-kód")
            .setView(input)
            .setNegativeButton("Mégse", null)
            .setPositiveButton("Belépés") { _, _ ->
                if (input.text.toString() == prefs.pinCode) {
                    openSettingsDialog()
                } else {
                    Toast.makeText(this, "Hibás PIN-kód", Toast.LENGTH_SHORT).show()
                }
            }
            .show()
    }

    private fun openSettingsDialog() {
        SettingsDialog.show(this, prefs, object : SettingsDialog.Callbacks {
            override fun onSettingsSaved() {
                applyAllSettings(reloadIfUrlChanged = true)
                Toast.makeText(this@MainActivity, "Beállítások mentve", Toast.LENGTH_SHORT).show()
            }

            override fun onReloadRequested() {
                webView.loadUrl(prefs.haUrl)
            }

            override fun onClearCacheRequested() {
                webView.clearCache(true)
                webView.loadUrl(prefs.haUrl)
                Toast.makeText(this@MainActivity, "Gyorsítótár törölve", Toast.LENGTH_SHORT).show()
            }

            override fun onTestScreensaverRequested() {
                enterScreensaver()
            }

            override fun onExitRequested() {
                finishAffinity()
            }
        })
    }

    private fun applyAllSettings(reloadIfUrlChanged: Boolean) {
        applyImmersiveMode()
        if (prefs.keepScreenOn) {
            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        } else {
            window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }
        syncKioskLauncherAlias()
        applyBrightnessSchedule()
        syncMotionDetector()

        if (reloadIfUrlChanged && prefs.haUrl != lastLoadedUrl) {
            lastLoadedUrl = prefs.haUrl
            webView.loadUrl(prefs.haUrl)
        } else {
            applyHaChromeSettings()
        }
    }

    private fun syncKioskLauncherAlias() {
        try {
            val component = ComponentName(this, "${'$'}packageName.KioskHomeLauncher")
            val targetState = if (prefs.kioskLauncherMode) {
                PackageManager.COMPONENT_ENABLED_STATE_ENABLED
            } else {
                PackageManager.COMPONENT_ENABLED_STATE_DISABLED
            }
            if (packageManager.getComponentEnabledSetting(component) != targetState) {
                packageManager.setComponentEnabledSetting(
                    component,
                    targetState,
                    PackageManager.DONT_KILL_APP
                )
            }
        } catch (_: Exception) {
        }
    }

    private fun applyImmersiveMode() {
        WindowCompat.setDecorFitsSystemWindows(window, !prefs.immersiveMode)
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        if (prefs.immersiveMode) {
            controller.hide(WindowInsetsCompat.Type.systemBars())
            controller.systemBarsBehavior =
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        } else {
            controller.show(WindowInsetsCompat.Type.systemBars())
        }
    }

    private fun isNightNow(): Boolean {
        val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
        val start = prefs.nightStartHour
        val end = prefs.nightEndHour
        return if (start < end) {
            hour in start until end
        } else {
            hour >= start || hour < end
        }
    }

    private fun applyBrightnessSchedule() {
        val lp = window.attributes
        if (prefs.nightDimEnabled) {
            val pct = if (isNightNow()) prefs.nightBrightness else prefs.dayBrightness
            lp.screenBrightness = (pct / 100f).coerceIn(0.01f, 1.0f)
        } else {
            lp.screenBrightness = WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE
        }
        window.attributes = lp
    }

    private fun updateScreensaverClock() {
        val now = Date()
        saverClockText.text = SimpleDateFormat("HH:mm", Locale.forLanguageTag("hu")).format(now)
        saverDateText.text = SimpleDateFormat("yyyy. MMMM d., EEEE", Locale.forLanguageTag("hu")).format(now)
    }

    private fun checkScreensaverIdle() {
        if (!prefs.screensaverEnabled || screensaverLayer.visibility == View.VISIBLE) return
        val idleMs = System.currentTimeMillis() - lastInteractionMs
        if (idleMs >= prefs.screensaverMinutes.coerceAtLeast(1) * 60_000L) {
            enterScreensaver()
        }
    }

    private fun enterScreensaver() {
        updateScreensaverClock()
        screensaverLayer.visibility = View.VISIBLE
        val lp = window.attributes
        lp.screenBrightness = (prefs.nightBrightness / 100f).coerceIn(0.01f, 0.25f)
        window.attributes = lp
    }

    private fun wakeFromScreensaver() {
        lastInteractionMs = System.currentTimeMillis()
        if (screensaverLayer.visibility == View.VISIBLE) {
            screensaverLayer.visibility = View.GONE
            applyBrightnessSchedule()
        }
    }

    private fun syncMotionDetector() {
        if (!prefs.motionWakeEnabled) {
            motionDetector?.stop()
            return
        }
        val granted = ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) ==
            PackageManager.PERMISSION_GRANTED
        if (!granted) {
            ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.CAMERA), 101)
            return
        }
        if (motionDetector == null) {
            motionDetector = MotionDetector(this, this) {
                runOnUiThread { wakeFromScreensaver() }
            }
        }
        motionDetector?.sensitivity = prefs.motionSensitivity
        motionDetector?.start()
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == 101 && grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED) {
            syncMotionDetector()
        }
    }
}
`;

  // GitHub Actions APK Builder — zero Android Studio required!
  files['.github/workflows/build-apk.yml'] = `name: Build ${APP_META.name} APK

on:
  push:
    branches: [ main, master ]
    tags: [ 'v*' ]
  workflow_dispatch:

jobs:
  build-apk:
    runs-on: ubuntu-latest

    steps:
      - name: Forráskód letöltése
        uses: actions/checkout@v4

      - name: Java 17 beállítása
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'

      - name: Gradle 8.7 előkészítése
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.7'

      - name: Saját aláíró kulcs (GitHub Secret)
        env:
          KEYSTORE_BASE64: \${{ secrets.KEYSTORE_BASE64 }}
        run: |
          if [ -n "$KEYSTORE_BASE64" ]; then
            printf '%s' "$KEYSTORE_BASE64" | tr -d '\\n\\r ' | base64 -d > app/release.keystore
            echo "KEYSTORE_PATH=$GITHUB_WORKSPACE/app/release.keystore" >> "$GITHUB_ENV"
            echo ">>> Aláírás: Saját fix kulcs (KEYSTORE_BASE64) — zökkenőmentes frissítés aktív!"
          else
            echo ">>> Aláírás: Ideiglenes debug kulcs (a frissítéshez állítsd be a 4 GitHub Secretet)."
          fi

      - name: ${apkBaseName}.apk fordítása
        env:
          KEYSTORE_PASSWORD: \${{ secrets.KEYSTORE_PASSWORD }}
          KEY_ALIAS: \${{ secrets.KEY_ALIAS }}
          KEY_PASSWORD: \${{ secrets.KEY_PASSWORD }}
        run: gradle assembleRelease --no-daemon

      - name: APK átnevezése verziószámmal
        run: |
          mkdir -p dist
          cp app/build/outputs/apk/release/app-release*.apk dist/${apkBaseName}.apk

      - name: ${apkBaseName}.apk feltöltése (letölthető Artifact)
        uses: actions/upload-artifact@v4
        with:
          name: ${apkBaseName}
          path: dist/${apkBaseName}.apk
          retention-days: 90
`;

  files['.github/workflows/generate-keystore.yml'] = `name: ${APP_META.name} Aláíró Kulcs Generálása (egyszeri)

on:
  workflow_dispatch:

permissions:
  contents: read

jobs:
  generate-keystore:
    runs-on: ubuntu-latest

    steps:
      - name: Java 17 beállítása (keytool)
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'

      - name: Saját fix Android aláíró kulcs létrehozása
        run: |
          mkdir -p keystore-out
          PASS=$(openssl rand -base64 24 | tr -dc 'A-Za-z0-9' | head -c 20)
          ALIAS="homeframe"

          keytool -genkeypair -v \\
            -keystore keystore-out/homeframe-release.keystore \\
            -storetype PKCS12 \\
            -alias "$ALIAS" \\
            -keyalg RSA \\
            -keysize 2048 \\
            -validity 10000 \\
            -storepass "$PASS" \\
            -keypass "$PASS" \\
            -dname "CN=HomeFrame, OU=SmartHome, O=HomeFrame, L=Budapest, C=HU"

          B64=$(base64 -w 0 keystore-out/homeframe-release.keystore)

          cat <<EOF > keystore-out/GITHUB_SECRETS.txt
          =========================================================
          HOMEFRAME — GITHUB SECRETS BEÁLLÍTÁS (EGYSZERI TEENDŐ)
          =========================================================
          Másold be ezt a 4 értéket a GitHub repódba:
          Settings -> Secrets and variables -> Actions -> New repository secret

          1) Name:   KEY_ALIAS
             Secret: $ALIAS

          2) Name:   KEYSTORE_PASSWORD
             Secret: $PASS

          3) Name:   KEY_PASSWORD
             Secret: $PASS

          4) Name:   KEYSTORE_BASE64
             Secret:
          $B64
          =========================================================
          EOF

      - name: Kulcs és bemásolható Secrets fájl feltöltése (1 napig elérhető)
        uses: actions/upload-artifact@v4
        with:
          name: homeframe-signing-secrets
          path: keystore-out/
          retention-days: 1
`;

  files['CHANGELOG.md'] = generateChangelogMarkdown();

  files['README.md'] = `# ${APP_META.name} v${APP_META.versionName}

Dedikált Android fali tablet kiosk alkalmazás Home Assistant dashboardhoz (Android 8.0–15, BMAX I9 Plus és minden más Android tablet).

## Fő funkciók (v${APP_META.versionName})
- Valódi teljes képernyős (Immersive) mód helyi \`http://\` Home Assistant szerverhez is
- Android 12–15 biztos automatikus indulás bootkor (Más appok felett engedély + opcionális Kezdőlap/Launcher mód + azonnali Wi-Fi figyelő)
- Rejtett admin menü a bal felső sarok 5× gyors megérintésével (opcionális PIN védelemmel és kiemelt verziójelzővel)
- Külön kapcsolható HA felső fejléc és bal oldalsáv elrejtés
- Hardveres videó-gyorsítás és Chrome-kompatibilis WebRTC kamerakép
- Watchdog automatikus újracsatlakozás, éjszakai fényerő-ütemezés, sötét óra képernyőkímélő
- Opcionális elülső kamerás mozgásérzékelés és 20%–80% akku-védelmi HA Webhook
- Beépített, verziókövetett magyar felhasználói kézikönyv offline

## Törlés nélküli APK frissítések (egyszeri 1-kattintásos kulcsgenerálás)
1. A GitHubon nyisd meg az **Actions** fület → bal oldalon kattints a **HomeFrame Aláíró Kulcs Generálása (egyszeri)** elemre → **Run workflow**.
2. 30 másodperc múlva töltsd le a \`homeframe-signing-secrets\` Artifact fájlt, és nyisd meg belőle a \`GITHUB_SECRETS.txt\` fájlt.
3. A GitHub repóban (*Settings → Secrets and variables → Actions → New repository secret*) add hozzá a 4 értéket:
   - \`KEY_ALIAS\`
   - \`KEYSTORE_PASSWORD\`
   - \`KEY_PASSWORD\`
   - \`KEYSTORE_BASE64\`
4. Töröld a \`homeframe-signing-secrets\` Artifactot a biztonság kedvéért, majd futtasd a **Build HomeFrame APK** munkafolyamatot!
`;

  return files;
}

export async function downloadAndroidProjectZip(config: HomeFrameConfig): Promise<string> {
  const files = generateAndroidProjectFiles(config);
  const zip = new JSZip();
  const rootFolderName = `${APP_META.name}-v${APP_META.versionName}`;
  const folder = zip.folder(rootFolderName);

  if (folder) {
    for (const [relativePath, content] of Object.entries(files)) {
      folder.file(relativePath, content);
    }
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const fileName = `${rootFolderName}-Android.zip`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return fileName;
}
