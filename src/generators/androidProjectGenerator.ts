import JSZip from 'jszip';
import {
  APP_META,
  CHANGELOG_RELEASES,
  HA_BATTERY_YAML,
  HA_DOORBELL_YAML,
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

    val doorbellAutomationYaml: String = "${escapeKotlinString(HA_DOORBELL_YAML)}"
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
    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />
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
            android:launchMode="singleTask"
            android:showWhenLocked="true"
            android:turnScreenOn="true">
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

        <provider
            android:name="androidx.core.content.FileProvider"
            android:authorities="\${applicationId}.fileprovider"
            android:exported="false"
            android:grantUriPermissions="true">
            <meta-data
                android:name="android.support.FILE_PROVIDER_PATHS"
                android:resource="@xml/file_paths" />
        </provider>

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

  files['app/src/main/res/xml/file_paths.xml'] = `<?xml version="1.0" encoding="utf-8"?>
<paths>
    <cache-path name="updates" path="updates/" />
</paths>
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
import org.json.JSONObject

class Prefs(context: Context) {
    private val sp: SharedPreferences =
        context.getSharedPreferences("homeframe_prefs", Context.MODE_PRIVATE)

    var tabletName: String
        get() = sp.getString("tablet_name", "${escapeKotlinString(config.tabletName)}")
            ?.trim()?.ifEmpty { "${escapeKotlinString(config.tabletName)}" }
            ?: "${escapeKotlinString(config.tabletName)}"
        set(value) = sp.edit().putString("tablet_name", value.trim().ifEmpty { "bmax_tablet" }).apply()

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

    var githubRepo: String
        get() = sp.getString("github_repo", "${escapeKotlinString(config.githubRepo)}")
            ?: "${escapeKotlinString(config.githubRepo)}"
        set(value) = sp.edit().putString("github_repo", value.trim()).apply()

    var autoUpdateCheckEnabled: Boolean
        get() = sp.getBoolean("auto_update_check_enabled", ${config.autoUpdateCheckEnabled})
        set(value) = sp.edit().putBoolean("auto_update_check_enabled", value).apply()

    var webZoomPercent: Int
        get() = sp.getInt("web_zoom_percent", ${config.webZoomPercent}).coerceIn(70, 130)
        set(value) = sp.edit().putInt("web_zoom_percent", value.coerceIn(70, 130)).apply()

    var autoReturnHomeEnabled: Boolean
        get() = sp.getBoolean("auto_return_home_enabled", ${config.autoReturnHomeEnabled})
        set(value) = sp.edit().putBoolean("auto_return_home_enabled", value).apply()

    var autoReturnHomeSeconds: Int
        get() = sp.getInt("auto_return_home_seconds", ${config.autoReturnHomeSeconds}).coerceIn(15, 1800)
        set(value) = sp.edit().putInt("auto_return_home_seconds", value.coerceIn(15, 1800)).apply()

    var dailyRefreshEnabled: Boolean
        get() = sp.getBoolean("daily_refresh_enabled", ${config.dailyRefreshEnabled})
        set(value) = sp.edit().putBoolean("daily_refresh_enabled", value).apply()

    var dailyRefreshHour: Int
        get() = sp.getInt("daily_refresh_hour", ${config.dailyRefreshHour}).coerceIn(0, 23)
        set(value) = sp.edit().putInt("daily_refresh_hour", value.coerceIn(0, 23)).apply()

    var lastDailyRefreshDay: String
        get() = sp.getString("last_daily_refresh_day", "") ?: ""
        set(value) = sp.edit().putString("last_daily_refresh_day", value).apply()

    var remoteApiEnabled: Boolean
        get() = sp.getBoolean("remote_api_enabled", ${config.remoteApiEnabled})
        set(value) = sp.edit().putBoolean("remote_api_enabled", value).apply()

    var remoteApiPort: Int
        get() = sp.getInt("remote_api_port", ${config.remoteApiPort}).coerceIn(1024, 65535)
        set(value) = sp.edit().putInt("remote_api_port", value.coerceIn(1024, 65535)).apply()

    var remoteApiToken: String
        get() = sp.getString("remote_api_token", "${escapeKotlinString(config.remoteApiToken)}")
            ?: "${escapeKotlinString(config.remoteApiToken)}"
        set(value) = sp.edit().putString("remote_api_token", value.trim()).apply()

    var remoteReturnHomeSeconds: Int
        get() = sp.getInt("remote_return_home_seconds", ${config.remoteReturnHomeSeconds}).coerceIn(15, 300)
        set(value) = sp.edit().putInt("remote_return_home_seconds", value.coerceIn(15, 300)).apply()

    var screensaverPixelShiftEnabled: Boolean
        get() = sp.getBoolean("screensaver_pixel_shift_enabled", ${config.screensaverPixelShiftEnabled})
        set(value) = sp.edit().putBoolean("screensaver_pixel_shift_enabled", value).apply()

    var screensaverShowBatteryEnabled: Boolean
        get() = sp.getBoolean("screensaver_show_battery_enabled", ${config.screensaverShowBatteryEnabled})
        set(value) = sp.edit().putBoolean("screensaver_show_battery_enabled", value).apply()

    fun exportToJson(): String {
        return JSONObject()
            .put("app", "${APP_META.name}")
            .put("version", BuildConfig.VERSION_NAME)
            .put("tablet_name", tabletName)
            .put("ha_url", haUrl)
            .put("immersive_mode", immersiveMode)
            .put("keep_screen_on", keepScreenOn)
            .put("auto_start_on_boot", autoStartOnBoot)
            .put("kiosk_launcher_mode", kioskLauncherMode)
            .put("watchdog_enabled", watchdogEnabled)
            .put("watchdog_timeout_sec", watchdogTimeoutSec)
            .put("hide_ha_header", hideHaHeader)
            .put("hide_ha_sidebar", hideHaSidebar)
            .put("web_zoom_percent", webZoomPercent)
            .put("auto_return_home_enabled", autoReturnHomeEnabled)
            .put("auto_return_home_seconds", autoReturnHomeSeconds)
            .put("daily_refresh_enabled", dailyRefreshEnabled)
            .put("daily_refresh_hour", dailyRefreshHour)
            .put("remote_api_enabled", remoteApiEnabled)
            .put("remote_api_port", remoteApiPort)
            .put("remote_api_token", remoteApiToken)
            .put("remote_return_home_seconds", remoteReturnHomeSeconds)
            .put("night_dim_enabled", nightDimEnabled)
            .put("night_start_hour", nightStartHour)
            .put("night_end_hour", nightEndHour)
            .put("day_brightness", dayBrightness)
            .put("night_brightness", nightBrightness)
            .put("screensaver_enabled", screensaverEnabled)
            .put("screensaver_minutes", screensaverMinutes)
            .put("screensaver_pixel_shift_enabled", screensaverPixelShiftEnabled)
            .put("screensaver_show_battery_enabled", screensaverShowBatteryEnabled)
            .put("motion_wake_enabled", motionWakeEnabled)
            .put("motion_sensitivity", motionSensitivity)
            .put("battery_webhook_enabled", batteryWebhookEnabled)
            .put("battery_webhook_url", batteryWebhookUrl)
            .put("battery_interval_min", batteryIntervalMin)
            .put("pin_enabled", pinEnabled)
            .put("pin_code", pinCode)
            .put("github_repo", githubRepo)
            .put("auto_update_check_enabled", autoUpdateCheckEnabled)
            .toString(2)
    }

    fun importFromJson(raw: String): Boolean {
        return try {
            val j = JSONObject(raw.trim())
            if (!j.has("ha_url") && !j.has("immersive_mode") && !j.has("remote_api_port")) {
                return false
            }
            if (j.has("tablet_name")) tabletName = j.optString("tablet_name", tabletName)
            if (j.has("ha_url")) haUrl = j.optString("ha_url", haUrl)
            if (j.has("immersive_mode")) immersiveMode = j.optBoolean("immersive_mode", immersiveMode)
            if (j.has("keep_screen_on")) keepScreenOn = j.optBoolean("keep_screen_on", keepScreenOn)
            if (j.has("auto_start_on_boot")) autoStartOnBoot = j.optBoolean("auto_start_on_boot", autoStartOnBoot)
            if (j.has("kiosk_launcher_mode")) kioskLauncherMode = j.optBoolean("kiosk_launcher_mode", kioskLauncherMode)
            if (j.has("watchdog_enabled")) watchdogEnabled = j.optBoolean("watchdog_enabled", watchdogEnabled)
            if (j.has("watchdog_timeout_sec")) watchdogTimeoutSec = j.optInt("watchdog_timeout_sec", watchdogTimeoutSec)
            if (j.has("hide_ha_header")) hideHaHeader = j.optBoolean("hide_ha_header", hideHaHeader)
            if (j.has("hide_ha_sidebar")) hideHaSidebar = j.optBoolean("hide_ha_sidebar", hideHaSidebar)
            if (j.has("web_zoom_percent")) webZoomPercent = j.optInt("web_zoom_percent", webZoomPercent)
            if (j.has("auto_return_home_enabled")) autoReturnHomeEnabled = j.optBoolean("auto_return_home_enabled", autoReturnHomeEnabled)
            if (j.has("auto_return_home_seconds")) autoReturnHomeSeconds = j.optInt("auto_return_home_seconds", autoReturnHomeSeconds)
            if (j.has("daily_refresh_enabled")) dailyRefreshEnabled = j.optBoolean("daily_refresh_enabled", dailyRefreshEnabled)
            if (j.has("daily_refresh_hour")) dailyRefreshHour = j.optInt("daily_refresh_hour", dailyRefreshHour)
            if (j.has("remote_api_enabled")) remoteApiEnabled = j.optBoolean("remote_api_enabled", remoteApiEnabled)
            if (j.has("remote_api_port")) remoteApiPort = j.optInt("remote_api_port", remoteApiPort)
            if (j.has("remote_api_token")) remoteApiToken = j.optString("remote_api_token", remoteApiToken)
            if (j.has("remote_return_home_seconds")) remoteReturnHomeSeconds = j.optInt("remote_return_home_seconds", remoteReturnHomeSeconds)
            if (j.has("night_dim_enabled")) nightDimEnabled = j.optBoolean("night_dim_enabled", nightDimEnabled)
            if (j.has("night_start_hour")) nightStartHour = j.optInt("night_start_hour", nightStartHour)
            if (j.has("night_end_hour")) nightEndHour = j.optInt("night_end_hour", nightEndHour)
            if (j.has("day_brightness")) dayBrightness = j.optInt("day_brightness", dayBrightness)
            if (j.has("night_brightness")) nightBrightness = j.optInt("night_brightness", nightBrightness)
            if (j.has("screensaver_enabled")) screensaverEnabled = j.optBoolean("screensaver_enabled", screensaverEnabled)
            if (j.has("screensaver_minutes")) screensaverMinutes = j.optInt("screensaver_minutes", screensaverMinutes)
            if (j.has("screensaver_pixel_shift_enabled")) screensaverPixelShiftEnabled = j.optBoolean("screensaver_pixel_shift_enabled", screensaverPixelShiftEnabled)
            if (j.has("screensaver_show_battery_enabled")) screensaverShowBatteryEnabled = j.optBoolean("screensaver_show_battery_enabled", screensaverShowBatteryEnabled)
            if (j.has("motion_wake_enabled")) motionWakeEnabled = j.optBoolean("motion_wake_enabled", motionWakeEnabled)
            if (j.has("motion_sensitivity")) motionSensitivity = j.optInt("motion_sensitivity", motionSensitivity)
            if (j.has("battery_webhook_enabled")) batteryWebhookEnabled = j.optBoolean("battery_webhook_enabled", batteryWebhookEnabled)
            if (j.has("battery_webhook_url")) batteryWebhookUrl = j.optString("battery_webhook_url", batteryWebhookUrl)
            if (j.has("battery_interval_min")) batteryIntervalMin = j.optInt("battery_interval_min", batteryIntervalMin)
            if (j.has("pin_enabled")) pinEnabled = j.optBoolean("pin_enabled", pinEnabled)
            if (j.has("pin_code")) pinCode = j.optString("pin_code", pinCode)
            if (j.has("github_repo")) githubRepo = j.optString("github_repo", githubRepo)
            if (j.has("auto_update_check_enabled")) autoUpdateCheckEnabled = j.optBoolean("auto_update_check_enabled", autoUpdateCheckEnabled)
            true
        } catch (_: Exception) {
            false
        }
    }
}
`;

  files[`app/src/main/java/${pkgPath}/LocalCommandServer.kt`] = `package ${pkg}

import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.Inet4Address
import java.net.InetSocketAddress
import java.net.NetworkInterface
import java.net.ServerSocket
import java.net.Socket
import java.net.URLDecoder
import java.nio.charset.StandardCharsets

/**
 * Pehelysúlyú helyi HTTP távvezérlő szerver (Home Assistant -> Tablet).
 * Nincs extra Gradle függősége, tokennel védett, kifejezetten LAN-os csengő kamera-felugráshoz.
 */
class LocalCommandServer(
    private val port: Int,
    private val tokenProvider: () -> String,
    private val listener: Listener
) {
    interface Listener {
        fun onWakeRequested()
        fun onHomeRequested()
        fun onReloadRequested()
        fun onOpenRequested(target: String, returnAfterSec: Int?)
        fun onBrightnessRequested(percent: Int)
        fun getStatusJson(): String
    }

    @Volatile
    private var running = false
    private var serverSocket: ServerSocket? = null
    private var workerThread: Thread? = null

    fun start() {
        if (running) return
        running = true
        workerThread = Thread({
            try {
                val ss = ServerSocket().apply {
                    reuseAddress = true
                    bind(InetSocketAddress(port))
                }
                serverSocket = ss
                while (running && !ss.isClosed) {
                    val client = try {
                        ss.accept()
                    } catch (_: Exception) {
                        break
                    }
                    handleClient(client)
                }
            } catch (_: Exception) {
                // Port foglalt vagy a szerver leállt
            } finally {
                running = false
            }
        }, "HomeFrame-RemoteAPI").apply {
            isDaemon = true
            start()
        }
    }

    fun stop() {
        running = false
        try {
            serverSocket?.close()
        } catch (_: Exception) {
        }
        serverSocket = null
        workerThread?.interrupt()
        workerThread = null
    }

    private fun handleClient(socket: Socket) {
        try {
            socket.soTimeout = 3000
            socket.use { s ->
                val reader = BufferedReader(InputStreamReader(s.getInputStream(), StandardCharsets.UTF_8))
                val requestLine = reader.readLine() ?: return
                val parts = requestLine.split(" ")
                if (parts.size < 2) {
                    sendResponse(s, 400, "Bad Request", JSONObject().put("ok", false).put("error", "bad_request").toString())
                    return
                }
                val rawTarget = parts[1]

                val headers = mutableMapOf<String, String>()
                var headerCount = 0
                while (headerCount < 32) {
                    val line = reader.readLine() ?: break
                    if (line.isEmpty()) break
                    val sep = line.indexOf(':')
                    if (sep > 0) {
                        headers[line.substring(0, sep).trim().lowercase()] = line.substring(sep + 1).trim()
                    }
                    headerCount++
                }

                val qIdx = rawTarget.indexOf('?')
                val path = if (qIdx >= 0) rawTarget.substring(0, qIdx) else rawTarget
                val queryStr = if (qIdx >= 0) rawTarget.substring(qIdx + 1) else ""
                val query = parseQuery(queryStr)

                val expectedToken = tokenProvider().trim()
                if (expectedToken.isNotEmpty()) {
                    val provided = query["token"] ?: headers["x-homeframe-token"] ?: ""
                    if (provided != expectedToken) {
                        sendResponse(
                            s,
                            401,
                            "Unauthorized",
                            JSONObject().put("ok", false).put("error", "invalid_token").toString()
                        )
                        return
                    }
                }

                when (path.trimEnd('/').ifEmpty { "/" }) {
                    "/", "/status" -> {
                        sendResponse(s, 200, "OK", listener.getStatusJson())
                    }
                    "/wake" -> {
                        listener.onWakeRequested()
                        sendResponse(s, 200, "OK", JSONObject().put("ok", true).put("action", "wake").toString())
                    }
                    "/home" -> {
                        listener.onHomeRequested()
                        sendResponse(s, 200, "OK", JSONObject().put("ok", true).put("action", "home").toString())
                    }
                    "/reload" -> {
                        listener.onReloadRequested()
                        sendResponse(s, 200, "OK", JSONObject().put("ok", true).put("action", "reload").toString())
                    }
                    "/open" -> {
                        val target = (query["path"] ?: query["url"] ?: "").trim()
                        val rawReturn = (query["return_after"] ?: query["return"])?.trim()
                        val returnAfter: Int? = if (rawReturn.isNullOrEmpty()) {
                            null
                        } else {
                            rawReturn.toIntOrNull()?.coerceIn(0, 3600)
                        }
                        val allowed = target.isNotEmpty() && (
                            target.startsWith("/") ||
                                target.startsWith("http://", ignoreCase = true) ||
                                target.startsWith("https://", ignoreCase = true)
                            )
                        if (!allowed) {
                            sendResponse(
                                s,
                                400,
                                "Bad Request",
                                JSONObject().put("ok", false).put("error", "invalid_target").toString()
                            )
                        } else {
                            listener.onOpenRequested(target, returnAfter)
                            sendResponse(
                                s,
                                200,
                                "OK",
                                JSONObject()
                                    .put("ok", true)
                                    .put("action", "open")
                                    .put("target", target)
                                    .put("return_after", returnAfter ?: "tablet_menu")
                                    .toString()
                            )
                        }
                    }
                    "/brightness" -> {
                        val value = (query["value"] ?: query["level"] ?: "").toIntOrNull()
                        if (value == null) {
                            sendResponse(
                                s,
                                400,
                                "Bad Request",
                                JSONObject().put("ok", false).put("error", "missing_value").toString()
                            )
                        } else {
                            val clamped = value.coerceIn(1, 100)
                            listener.onBrightnessRequested(clamped)
                            sendResponse(
                                s,
                                200,
                                "OK",
                                JSONObject().put("ok", true).put("action", "brightness").put("value", clamped).toString()
                            )
                        }
                    }
                    else -> {
                        sendResponse(
                            s,
                            404,
                            "Not Found",
                            JSONObject().put("ok", false).put("error", "unknown_endpoint").toString()
                        )
                    }
                }
            }
        } catch (_: Exception) {
        }
    }

    private fun parseQuery(raw: String): Map<String, String> {
        if (raw.isBlank()) return emptyMap()
        val result = mutableMapOf<String, String>()
        for (pair in raw.split('&')) {
            if (pair.isBlank()) continue
            val eq = pair.indexOf('=')
            val key = decodePart(if (eq >= 0) pair.substring(0, eq) else pair)
            val value = decodePart(if (eq >= 0) pair.substring(eq + 1) else "")
            if (key.isNotEmpty()) result[key] = value
        }
        return result
    }

    private fun decodePart(part: String): String {
        return try {
            URLDecoder.decode(part, "UTF-8")
        } catch (_: Exception) {
            part
        }
    }

    private fun sendResponse(socket: Socket, code: Int, reason: String, body: String) {
        val bytes = body.toByteArray(StandardCharsets.UTF_8)
        val header = "HTTP/1.1 ${'$'}code ${'$'}reason\\r\\n" +
            "Content-Type: application/json; charset=utf-8\\r\\n" +
            "Content-Length: ${'$'}{bytes.size}\\r\\n" +
            "Connection: close\\r\\n\\r\\n"
        val out = socket.getOutputStream()
        out.write(header.toByteArray(StandardCharsets.US_ASCII))
        out.write(bytes)
        out.flush()
    }

    companion object {
        fun getLocalIpAddress(): String {
            return try {
                var fallback: String? = null
                val ifaces = NetworkInterface.getNetworkInterfaces() ?: return "nincs Wi-Fi IP"
                while (ifaces.hasMoreElements()) {
                    val iface = ifaces.nextElement()
                    if (iface.isLoopback || !iface.isUp) continue
                    val addrs = iface.inetAddresses
                    while (addrs.hasMoreElements()) {
                        val addr = addrs.nextElement()
                        if (addr is Inet4Address && !addr.isLoopbackAddress) {
                            val ip = addr.hostAddress ?: continue
                            if (iface.name.startsWith("wlan", ignoreCase = true) ||
                                iface.name.startsWith("eth", ignoreCase = true)
                            ) {
                                return ip
                            }
                            if (fallback == null) fallback = ip
                        }
                    }
                }
                fallback ?: "nincs Wi-Fi IP"
            } catch (_: Exception) {
                "nincs Wi-Fi IP"
            }
        }
    }
}
`;

  files[`app/src/main/java/${pkgPath}/AppUpdater.kt`] = `package ${pkg}

import android.app.AlertDialog
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import androidx.core.content.FileProvider
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

/**
 * Beépített GitHub Releases frissítéskereső és 1-gombos APK letöltő/telepítő.
 * Nyilvános GitHub repó esetén API kulcs nélkül működik.
 */
object AppUpdater {
    private val executor = Executors.newSingleThreadExecutor()
    private val mainHandler = Handler(Looper.getMainLooper())

    data class ReleaseInfo(
        val versionName: String,
        val apkUrl: String,
        val apkName: String,
        val notes: String
    )

    sealed class CheckResult {
        data class UpdateAvailable(val release: ReleaseInfo) : CheckResult()
        data class UpToDate(val latestVersion: String) : CheckResult()
        data class Error(val message: String) : CheckResult()
    }

    fun normalizeRepo(raw: String): String {
        var s = raw.trim()
        s = s.removePrefix("https://github.com/")
            .removePrefix("http://github.com/")
            .removePrefix("github.com/")
            .removeSuffix(".git")
            .trim('/')
        val parts = s.split("/").filter { it.isNotBlank() }
        return if (parts.size >= 2) "${'$'}{parts[0]}/${'$'}{parts[1]}" else ""
    }

    fun isNewerVersion(remote: String, current: String): Boolean {
        val r = remote.trim().removePrefix("v").removePrefix("V").split(".").map { it.toIntOrNull() ?: 0 }
        val c = current.trim().removePrefix("v").removePrefix("V").split(".").map { it.toIntOrNull() ?: 0 }
        val maxLen = maxOf(r.size, c.size)
        for (i in 0 until maxLen) {
            val rv = r.getOrElse(i) { 0 }
            val cv = c.getOrElse(i) { 0 }
            if (rv != cv) return rv > cv
        }
        return false
    }

    fun checkLatestRelease(repoRaw: String, onResult: (CheckResult) -> Unit) {
        val repo = normalizeRepo(repoRaw)
        if (repo.isEmpty()) {
            mainHandler.post {
                onResult(CheckResult.Error("Add meg a GitHub repót (pl. felhasznalo/homeframe)!"))
            }
            return
        }

        executor.execute {
            try {
                val apiUrl = URL("https://api.github.com/repos/${'$'}repo/releases/latest")
                val conn = (apiUrl.openConnection() as HttpURLConnection).apply {
                    requestMethod = "GET"
                    connectTimeout = 10_000
                    readTimeout = 10_000
                    setRequestProperty("Accept", "application/vnd.github+json")
                    setRequestProperty("User-Agent", "${APP_META.name}-Android/${'$'}{BuildConfig.VERSION_NAME}")
                }

                val code = conn.responseCode
                if (code == 404) {
                    conn.disconnect()
                    mainHandler.post {
                        onResult(
                            CheckResult.Error(
                                "Nem található publikus GitHub Release ennél a repónál (${'$'}repo). Ellenőrizd a repó nevét és hogy Public legyen!"
                            )
                        )
                    }
                    return@execute
                }
                if (code !in 200..299) {
                    conn.disconnect()
                    mainHandler.post {
                        onResult(CheckResult.Error("GitHub hiba (HTTP ${'$'}code). Próbáld meg később."))
                    }
                    return@execute
                }

                val body = conn.inputStream.bufferedReader(Charsets.UTF_8).use { it.readText() }
                conn.disconnect()

                val json = JSONObject(body)
                val tag = json.optString("tag_name", "").trim()
                val remoteVersion = tag.removePrefix("v").removePrefix("V")
                val notes = json.optString("body", "").trim()
                val assets = json.optJSONArray("assets")

                var apkUrl = ""
                var apkName = "${APP_META.name}-v${'$'}remoteVersion.apk"
                if (assets != null) {
                    for (i in 0 until assets.length()) {
                        val asset = assets.getJSONObject(i)
                        val name = asset.optString("name", "")
                        if (name.endsWith(".apk", ignoreCase = true)) {
                            apkName = name
                            apkUrl = asset.optString("browser_download_url", "")
                            break
                        }
                    }
                }

                if (remoteVersion.isBlank() || apkUrl.isBlank()) {
                    mainHandler.post {
                        onResult(CheckResult.Error("A legutóbbi kiadásban (${'$'}tag) nincs csatolt .apk fájl."))
                    }
                    return@execute
                }

                val result = if (isNewerVersion(remoteVersion, BuildConfig.VERSION_NAME)) {
                    CheckResult.UpdateAvailable(ReleaseInfo(remoteVersion, apkUrl, apkName, notes))
                } else {
                    CheckResult.UpToDate(remoteVersion)
                }
                mainHandler.post { onResult(result) }
            } catch (e: Exception) {
                mainHandler.post {
                    onResult(CheckResult.Error("Hálózati hiba frissítés keresésekor: ${'$'}{e.localizedMessage ?: "ismeretlen"}"))
                }
            }
        }
    }

    fun checkAndPrompt(context: Context, repoRaw: String) {
        Toast.makeText(context, "Frissítés keresése a GitHubon...", Toast.LENGTH_SHORT).show()
        checkLatestRelease(repoRaw) { result ->
            when (result) {
                is CheckResult.UpToDate -> {
                    AlertDialog.Builder(context)
                        .setTitle("Naprakész vagy")
                        .setMessage("A legfrissebb verzió (v${'$'}{BuildConfig.VERSION_NAME}) már telepítve van (GitHub: v${'$'}{result.latestVersion}).")
                        .setPositiveButton("Rendben", null)
                        .show()
                }
                is CheckResult.Error -> {
                    AlertDialog.Builder(context)
                        .setTitle("Frissítés keresése")
                        .setMessage(result.message)
                        .setPositiveButton("Rendben", null)
                        .show()
                }
                is CheckResult.UpdateAvailable -> {
                    val rel = result.release
                    val noteText = if (rel.notes.isNotBlank()) "\\n\\n${'$'}{rel.notes}" else ""
                    AlertDialog.Builder(context)
                        .setTitle("Új HomeFrame verzió: v${'$'}{rel.versionName}")
                        .setMessage(
                            "Jelenlegi: v${'$'}{BuildConfig.VERSION_NAME}\\nÚj verzió: v${'$'}{rel.versionName}${'$'}noteText\\n\\nLetöltöd és telepíted most?"
                        )
                        .setNegativeButton("Később", null)
                        .setPositiveButton("Letöltés és telepítés") { _, _ ->
                            downloadAndInstall(context, rel)
                        }
                        .show()
                }
            }
        }
    }

    private fun downloadAndInstall(context: Context, release: ReleaseInfo) {
        if (!context.packageManager.canRequestPackageInstalls()) {
            Toast.makeText(
                context,
                "Engedélyezd a HomeFrame-nek az alkalmazások telepítését, majd koppints újra a frissítésre!",
                Toast.LENGTH_LONG
            ).show()
            try {
                val intent = Intent(
                    Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:${'$'}{context.packageName}")
                ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(intent)
            } catch (_: Exception) {
            }
            return
        }

        val density = context.resources.displayMetrics.density
        val pad = (20 * density).toInt()
        val container = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(pad, pad, pad, pad)
        }
        val statusText = TextView(context).apply {
            text = "Letöltés: ${'$'}{release.apkName} (0%)"
            setTextColor(Color.WHITE)
            textSize = 14f
        }
        val progressBar = ProgressBar(context, null, android.R.attr.progressBarStyleHorizontal).apply {
            max = 100
            progress = 0
            isIndeterminate = false
        }
        container.addView(statusText)
        container.addView(progressBar)

        val progressDialog = AlertDialog.Builder(context)
            .setTitle("Frissítés letöltése...")
            .setView(container)
            .setCancelable(false)
            .create()
        progressDialog.show()

        executor.execute {
            try {
                var currentUrl = release.apkUrl
                var conn: HttpURLConnection? = null
                for (hop in 0 until 6) {
                    val c = (URL(currentUrl).openConnection() as HttpURLConnection).apply {
                        requestMethod = "GET"
                        connectTimeout = 15_000
                        readTimeout = 30_000
                        instanceFollowRedirects = false
                        setRequestProperty("User-Agent", "${APP_META.name}-Android/${'$'}{BuildConfig.VERSION_NAME}")
                    }
                    val code = c.responseCode
                    if (code in listOf(301, 302, 303, 307, 308)) {
                        val loc = c.getHeaderField("Location")
                        c.disconnect()
                        if (loc.isNullOrBlank()) throw Exception("Hiányzó átirányítási cím")
                        currentUrl = loc
                    } else {
                        conn = c
                        break
                    }
                }
                val finalConn = conn ?: throw Exception("Túl sok átirányítás a letöltésnél")
                if (finalConn.responseCode !in 200..299) {
                    val errCode = finalConn.responseCode
                    finalConn.disconnect()
                    throw Exception("Letöltési hiba (HTTP ${'$'}errCode)")
                }

                val totalBytes = finalConn.contentLengthLong
                val updatesDir = File(context.cacheDir, "updates").apply { mkdirs() }
                updatesDir.listFiles()?.forEach { it.delete() }
                val outFile = File(updatesDir, release.apkName)

                finalConn.inputStream.use { input ->
                    FileOutputStream(outFile).use { output ->
                        val buffer = ByteArray(16 * 1024)
                        var downloaded = 0L
                        var lastPct = -1
                        while (true) {
                            val read = input.read(buffer)
                            if (read == -1) break
                            output.write(buffer, 0, read)
                            downloaded += read
                            if (totalBytes > 0) {
                                val pct = ((downloaded * 100L) / totalBytes).toInt().coerceIn(0, 100)
                                if (pct != lastPct) {
                                    lastPct = pct
                                    mainHandler.post {
                                        progressBar.progress = pct
                                        statusText.text = "Letöltés: ${'$'}{release.apkName} (${'$'}pct%)"
                                    }
                                }
                            }
                        }
                    }
                }
                finalConn.disconnect()

                val apkUri = FileProvider.getUriForFile(
                    context,
                    "${'$'}{context.packageName}.fileprovider",
                    outFile
                )
                val installIntent = Intent(Intent.ACTION_VIEW).apply {
                    setDataAndType(apkUri, "application/vnd.android.package-archive")
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }

                mainHandler.post {
                    progressDialog.dismiss()
                    context.startActivity(installIntent)
                }
            } catch (e: Exception) {
                mainHandler.post {
                    progressDialog.dismiss()
                    AlertDialog.Builder(context)
                        .setTitle("Letöltési hiba")
                        .setMessage("Nem sikerült letölteni a frissítést: ${'$'}{e.localizedMessage ?: "ismeretlen hiba"}")
                        .setPositiveButton("Rendben", null)
                        .show()
                }
            }
        }
    }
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
import org.json.JSONObject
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

    fun sendToWebhook(context: Context, webhookUrl: String, tabletName: String) {
        if (webhookUrl.isBlank()) return
        val state = readBatteryState(context)
        if (state.level < 0) return

        val safeName = tabletName.trim().ifEmpty { "bmax_tablet" }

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
                val payload = JSONObject()
                    .put("tablet_name", safeName)
                    .put("battery", state.level)
                    .put("charging", state.charging)
                    .put("app", "${APP_META.name}")
                    .put("version", BuildConfig.VERSION_NAME)
                    .put("device", "${'$'}{Build.MANUFACTURER} ${'$'}{Build.MODEL}")
                    .toString()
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

        // 4. Home Assistant Csengő -> Kapu Kamera felugrás YAML példa
        addSectionHeader(context, root, "Home Assistant Csengő → Kapu Kamera YAML", ::dp)
        val doorbellCard = createCard(context, ::dp)
        doorbellCard.addView(TextView(context).apply {
            text = AppManual.doorbellAutomationYaml
            setTextColor(Color.parseColor("#BAE6FD"))
            textSize = 11.5f
            typeface = Typeface.MONOSPACE
        })
        val copyDoorbellBtn = Button(context).apply {
            text = "Csengő YAML másolása vágólapra"
            setTextColor(Color.parseColor("#0B1220"))
            setBackgroundColor(Color.parseColor("#38BDF8"))
            setOnClickListener {
                val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                cm.setPrimaryClip(ClipData.newPlainText("HomeFrame Csengő YAML", AppManual.doorbellAutomationYaml))
                Toast.makeText(context, "Csengő YAML vágólapra másolva", Toast.LENGTH_SHORT).show()
            }
        }
        doorbellCard.addView(copyDoorbellBtn, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { topMargin = dp(12) })
        root.addView(doorbellCard)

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
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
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

    private data class NavTabUi(
        val container: LinearLayout,
        val titleView: TextView,
        val subView: TextView?
    )

    fun show(context: Context, prefs: Prefs, callbacks: Callbacks) {
        val dm = context.resources.displayMetrics
        val density = dm.density
        fun dp(value: Int) = (value * density).toInt()
        val isLandscape = dm.widthPixels >= dm.heightPixels

        val battery = BatteryReporter.readBatteryState(context)
        val batteryLabel = if (battery.level >= 0) "${'$'}{battery.level}%${'$'}{if (battery.charging) " (töltés)" else ""}" else "—"
        val tabletIp = LocalCommandServer.getLocalIpAddress()

        val canOverlay = Settings.canDrawOverlays(context)
        val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
        val ignoringBattery = pm.isIgnoringBatteryOptimizations(context.packageName)
        val homeIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
        val defaultHomePkg = context.packageManager
            .resolveActivity(homeIntent, PackageManager.MATCH_DEFAULT_ONLY)
            ?.activityInfo?.packageName
        val isDefaultHome = defaultHomePkg == context.packageName

        // Külső lekerekített keret
        val outerBg = GradientDrawable().apply {
            setColor(Color.parseColor("#0B1220"))
            cornerRadius = dp(14).toFloat()
            setStroke(dp(1), Color.parseColor("#1E293B"))
        }
        val outerRoot = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            background = outerBg
            clipToOutline = true
        }

        // ─── FIX FELSŐ FEJLÉC ───
        val headerBar = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setBackgroundColor(Color.parseColor("#0F172A"))
            setPadding(dp(18), dp(12), dp(18), dp(12))
        }
        val titleBlock = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        val titleLine = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        titleLine.addView(TextView(context).apply {
            text = "${APP_META.name} Rejtett Menü"
            setTextColor(Color.WHITE)
            textSize = 18f
            setTypeface(typeface, Typeface.BOLD)
        })
        titleLine.addView(TextView(context).apply {
            text = "  v${'$'}{BuildConfig.VERSION_NAME} (build ${'$'}{BuildConfig.VERSION_CODE})"
            setTextColor(Color.parseColor("#38BDF8"))
            textSize = 13f
            typeface = Typeface.MONOSPACE
            setTypeface(typeface, Typeface.BOLD)
        })
        titleBlock.addView(titleLine)
        titleBlock.addView(TextView(context).apply {
            text = "${'$'}{prefs.tabletName} · IP: ${'$'}tabletIp · Akku: ${'$'}batteryLabel"
            setTextColor(Color.parseColor("#94A3B8"))
            textSize = 12f
            setPadding(0, dp(2), 0, 0)
        })
        val manualBtn = createStyledButton(context, "Kézikönyv", "#1E293B", "#FFFFFF", ::dp, "#334155").apply {
            setOnClickListener { ManualDialog.show(context) }
        }
        headerBar.addView(titleBlock)
        headerBar.addView(manualBtn)
        outerRoot.addView(headerBar)
        outerRoot.addView(createDivider(context, horizontal = true, ::dp))

        // ─── 6 ALMENÜ TARTALOM OLDALAI ───
        val pageBasic = createPage(context, ::dp)
        val pageDisplay = createPage(context, ::dp)
        val pageRemote = createPage(context, ::dp)
        val pageSystem = createPage(context, ::dp)
        val pageBatteryPin = createPage(context, ::dp)
        val pageUpdate = createPage(context, ::dp)

        // ============================================================
        // 1. ALMENÜ: ALAP & FELÜLET
        // ============================================================
        addPageHeader(
            context,
            pageBasic,
            "Alap & Felület",
            "Tablet neve, Home Assistant cím, fejléc/oldalsáv, nagyítás és visszaugrás",
            ::dp
        )
        val tabletNameInput = addTextField(
            context,
            pageBasic,
            "Tablet neve (pl. eloszoba, nappali — többtabletes akkuvédelemhez)",
            prefs.tabletName,
            InputType.TYPE_CLASS_TEXT,
            ::dp
        )
        val urlInput = addTextField(
            context,
            pageBasic,
            "Home Assistant URL",
            prefs.haUrl,
            InputType.TYPE_TEXT_VARIATION_URI,
            ::dp
        )
        val quickRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, dp(2), 0, dp(12))
        }
        val reloadBtn = createStyledButton(context, "Újratöltés", "#1E293B", "#FFFFFF", ::dp, "#334155").apply {
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply {
                marginEnd = dp(8)
            }
        }
        val clearCacheBtn = createStyledButton(context, "Cache törlése", "#1E293B", "#FFFFFF", ::dp, "#334155").apply {
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        quickRow.addView(reloadBtn)
        quickRow.addView(clearCacheBtn)
        pageBasic.addView(quickRow)

        val swHideHeader = addSwitchRow(context, pageBasic, "HA felső fejléc elrejtése", "Eltünteti a HA felső sávját (mély Shadow DOM)", prefs.hideHaHeader, ::dp)
        val swHideSidebar = addSwitchRow(context, pageBasic, "HA bal oldalsáv elrejtése", "Eltünteti a HA oldalsó menüjét és menügombját", prefs.hideHaSidebar, ::dp)
        val zoomSeek = addSliderRow(context, pageBasic, "Kijelző nagyítás (Zoom)", prefs.webZoomPercent, 130, "%", ::dp, minVal = 70)
        val swAutoHome = addSwitchRow(context, pageBasic, "Automatikus visszaugrás a főoldalra", "Tétlenség után visszatér a fő HA oldalra (pl. kamerából)", prefs.autoReturnHomeEnabled, ::dp)
        val autoHomeSecInput = addTextField(context, pageBasic, "Visszaugrás ideje (másodperc, 15–1800)", prefs.autoReturnHomeSeconds.toString(), InputType.TYPE_CLASS_NUMBER, ::dp)

        // ============================================================
        // 2. ALMENÜ: KIJELZŐ & KÍMÉLŐ
        // ============================================================
        addPageHeader(
            context,
            pageDisplay,
            "Kijelző & Kímélő",
            "Éjszakai fényerő-ütemezés, sötét óra képernyőkímélő és mozgásérzékelés",
            ::dp
        )
        val swNightDim = addSwitchRow(context, pageDisplay, "Éjszakai fényerő-ütemezés", "Automatikus halványítás a megadott órák között", prefs.nightDimEnabled, ::dp)
        val nightHoursRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
        }
        val startCol = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply { marginEnd = dp(8) }
        }
        val endCol = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        val nightStartInput = addTextField(context, startCol, "Éjszakai kezdet (0–23 óra)", prefs.nightStartHour.toString(), InputType.TYPE_CLASS_NUMBER, ::dp)
        val nightEndInput = addTextField(context, endCol, "Éjszakai vég (0–23 óra)", prefs.nightEndHour.toString(), InputType.TYPE_CLASS_NUMBER, ::dp)
        nightHoursRow.addView(startCol)
        nightHoursRow.addView(endCol)
        pageDisplay.addView(nightHoursRow)
        val dayBrightSeek = addSliderRow(context, pageDisplay, "Nappali fényerő", prefs.dayBrightness, 100, "%", ::dp)
        val nightBrightSeek = addSliderRow(context, pageDisplay, "Éjszakai fényerő", prefs.nightBrightness, 50, "%", ::dp)

        val swScreensaver = addSwitchRow(context, pageDisplay, "Képernyőkímélő óra mód", "Tétlenség után sötét digitális óra", prefs.screensaverEnabled, ::dp)
        val saverMinInput = addTextField(context, pageDisplay, "Képernyőkímélő késleltetés (perc)", prefs.screensaverMinutes.toString(), InputType.TYPE_CLASS_NUMBER, ::dp)
        val swPixelShift = addSwitchRow(context, pageDisplay, "Óramozgatás (beégés ellen)", "Percenként pár millimétert finoman elmozdítja az órát", prefs.screensaverPixelShiftEnabled, ::dp)
        val swSaverBattery = addSwitchRow(context, pageDisplay, "Akku % megjelenítése a képernyőkímélőn", "Halványan kiírja a töltöttséget a dátum alatt", prefs.screensaverShowBatteryEnabled, ::dp)
        val testSaverBtn = createStyledButton(context, "Képernyőkímélő kipróbálása most", "#1E293B", "#FFFFFF", ::dp, "#334155")
        pageDisplay.addView(testSaverBtn, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { topMargin = dp(2); bottomMargin = dp(12) })

        val swMotion = addSwitchRow(context, pageDisplay, "Elülső kamerás mozgásérzékelés", "Elhaladáskor felébreszti a képernyőkímélőt", prefs.motionWakeEnabled, ::dp)
        val motionSensSeek = addSliderRow(context, pageDisplay, "Mozgás érzékenység", prefs.motionSensitivity, 95, "%", ::dp)

        // ============================================================
        // 3. ALMENÜ: CSENGŐ & TÁVVEZÉRLÉS
        // ============================================================
        addPageHeader(
            context,
            pageRemote,
            "Csengő & Távvezérlés",
            "Home Assistant → Tablet parancsok (csengőre ébredés és kapukamera felugrás)",
            ::dp
        )
        val remoteInfoBg = GradientDrawable().apply {
            setColor(Color.parseColor("#111827"))
            cornerRadius = dp(10).toFloat()
            setStroke(dp(1), Color.parseColor(if (prefs.remoteApiEnabled) "#14532D" else "#334155"))
        }
        val remoteInfoCard = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            background = remoteInfoBg
            setPadding(dp(14), dp(12), dp(14), dp(12))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { bottomMargin = dp(10) }
        }
        remoteInfoCard.addView(TextView(context).apply {
            text = "Tablet helyi címe: http://${'$'}tabletIp:${'$'}{prefs.remoteApiPort}"
            setTextColor(Color.parseColor("#38BDF8"))
            textSize = 14f
            typeface = Typeface.MONOSPACE
            setTypeface(typeface, Typeface.BOLD)
        })
        remoteInfoCard.addView(TextView(context).apply {
            text = "Parancsok: /open?path=/dashboard-bmax/kapu-kamera · /home · /wake · /reload · /brightness?value=80"
            setTextColor(Color.parseColor("#94A3B8"))
            textSize = 11.5f
            setPadding(0, dp(4), 0, 0)
        })
        pageRemote.addView(remoteInfoCard)

        val swRemoteApi = addSwitchRow(context, pageRemote, "Helyi távvezérlő szerver engedélyezése", "Csengőre felébred, kamerát nyit, majd visszaugrik", prefs.remoteApiEnabled, ::dp)
        val remoteReturnSeek = addSliderRow(
            context,
            pageRemote,
            "Csengő / kamera nyitva tartási idő",
            prefs.remoteReturnHomeSeconds,
            300,
            " mp",
            ::dp,
            minVal = 15,
            step = 15,
            valueFormatter = { sec ->
                when {
                    sec < 60 -> "${'$'}sec mp"
                    sec % 60 == 0 -> "${'$'}{sec / 60} perc (${'$'}sec mp)"
                    else -> "${'$'}{sec / 60} p ${'$'}{sec % 60} mp"
                }
            }
        )
        val remotePortInput = addTextField(context, pageRemote, "Távvezérlő port (alap: 2323)", prefs.remoteApiPort.toString(), InputType.TYPE_CLASS_NUMBER, ::dp)
        val remoteTokenInput = addTextField(context, pageRemote, "Biztonsági token (?token=... vagy X-HomeFrame-Token)", prefs.remoteApiToken, InputType.TYPE_CLASS_TEXT, ::dp)

        // ============================================================
        // 4. ALMENÜ: RENDSZER & INDULÁS
        // ============================================================
        addPageHeader(
            context,
            pageSystem,
            "Rendszer & Indulás",
            "Teljes képernyős kiosk mód, Android 12 boot, Watchdog és hajnali frissítés",
            ::dp
        )
        val swImmersive = addSwitchRow(context, pageSystem, "Teljes képernyős (Immersive) mód", "Állapotsáv és navigációs gombok elrejtése", prefs.immersiveMode, ::dp)
        val swKeepOn = addSwitchRow(context, pageSystem, "Kijelző folyamatos ébrentartása", "A tablet nem zár le tétlenség esetén", prefs.keepScreenOn, ::dp)
        val swBoot = addSwitchRow(context, pageSystem, "Automatikus indulás bootkor", "Áramszünet után 3 mp késleltetéssel elindul", prefs.autoStartOnBoot, ::dp)
        val swLauncher = addSwitchRow(context, pageSystem, "Kezdőlap (Kiosk Launcher) mód", "Legbiztosabb Android 12 boot: alapértelmezett kezdőképernyő", prefs.kioskLauncherMode, ::dp)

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
            text = "Más appok: ${'$'}{if (canOverlay) "✓ OK" else "✗ Hiányzik"}  ·  Akku: ${'$'}{if (ignoringBattery) "✓ Korlátlan" else "✗ Optimalizált"}  ·  Kezdőlap: ${'$'}{if (isDefaultHome) "✓ HomeFrame" else "Eredeti"}"
            setTextColor(if (canOverlay || isDefaultHome) Color.parseColor("#6EE7B7") else Color.parseColor("#FBBF24"))
            textSize = 11.5f
            setPadding(0, dp(4), 0, dp(10))
        })
        val bootBtnRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
        }
        val overlayBtn = createStyledButton(context, if (canOverlay) "Más appok ✓" else "Más appok", "#1E293B", "#FFFFFF", ::dp, "#334155").apply {
            textSize = 11.5f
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
        val batteryOptBtn = createStyledButton(context, if (ignoringBattery) "Akku ✓" else "Akku: Korlátlan", "#1E293B", "#FFFFFF", ::dp, "#334155").apply {
            textSize = 11.5f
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
        val homePickerBtn = createStyledButton(context, if (isDefaultHome) "Kezdőlap ✓" else "Kezdőlap", "#38BDF8", "#0B1220", ::dp).apply {
            textSize = 11.5f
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
        pageSystem.addView(bootCard)

        val swWatchdog = addSwitchRow(context, pageSystem, "Watchdog (öngyógyítás)", "Hálózati vagy HA hiba esetén automatikus újratöltés", prefs.watchdogEnabled, ::dp)
        val watchdogInput = addTextField(context, pageSystem, "Watchdog újrapróbálkozás (mp)", prefs.watchdogTimeoutSec.toString(), InputType.TYPE_CLASS_NUMBER, ::dp)
        val swDailyRefresh = addSwitchRow(context, pageSystem, "Napi hajnali csendes memória-frissítés", "Naponta egyszer tétlenségkor üríti a cache-t és újratölt", prefs.dailyRefreshEnabled, ::dp)
        val dailyRefreshHourInput = addTextField(context, pageSystem, "Napi frissítés órája (0–23)", prefs.dailyRefreshHour.toString(), InputType.TYPE_CLASS_NUMBER, ::dp)

        // ============================================================
        // 5. ALMENÜ: AKKU & PIN
        // ============================================================
        addPageHeader(
            context,
            pageBatteryPin,
            "Akku & PIN",
            "20%–80% akkuvédelem több tabletre (tablet_name) és menü PIN-kód védelem",
            ::dp
        )
        val swBattery = addSwitchRow(context, pageBatteryPin, "Akkumulátor-jelentés (HA Webhook)", "20%–80% töltésvezérléshez küldi a töltöttséget és a tablet nevét", prefs.batteryWebhookEnabled, ::dp)
        val webhookInput = addTextField(context, pageBatteryPin, "Webhook URL", prefs.batteryWebhookUrl, InputType.TYPE_TEXT_VARIATION_URI, ::dp)
        val intervalInput = addTextField(context, pageBatteryPin, "Küldési időköz (perc)", prefs.batteryIntervalMin.toString(), InputType.TYPE_CLASS_NUMBER, ::dp)

        val swPin = addSwitchRow(context, pageBatteryPin, "PIN-kód védelem a menühöz", "4 számjegyű kód kérése a rejtett menü megnyitásakor", prefs.pinEnabled, ::dp)
        val pinInput = addTextField(context, pageBatteryPin, "PIN-kód", prefs.pinCode, InputType.TYPE_CLASS_NUMBER, ::dp)

        // ============================================================
        // 6. ALMENÜ: FRISSÍTÉS & MENTÉS
        // ============================================================
        addPageHeader(
            context,
            pageUpdate,
            "Frissítés & Mentés",
            "1-gombos GitHub OTA frissítés, beállítások másolása tabletek között és eszközinfó",
            ::dp
        )
        val repoInput = addTextField(
            context,
            pageUpdate,
            "GitHub repó (pl. felhasznalo/homeframe)",
            prefs.githubRepo,
            InputType.TYPE_TEXT_VARIATION_URI,
            ::dp
        )
        val swAutoUpdate = addSwitchRow(
            context,
            pageUpdate,
            "Automatikus frissítés keresése induláskor",
            "Értesít, ha újabb HomeFrame verzió jelent meg a GitHubon",
            prefs.autoUpdateCheckEnabled,
            ::dp
        )
        val checkUpdateBtn = createStyledButton(context, "Frissítés keresése most (GitHub)", "#38BDF8", "#0B1220", ::dp).apply {
            setOnClickListener {
                val repoVal = repoInput.text.toString().trim()
                prefs.githubRepo = repoVal
                AppUpdater.checkAndPrompt(context, repoVal)
            }
        }
        pageUpdate.addView(checkUpdateBtn, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { topMargin = dp(2); bottomMargin = dp(12) })

        val backupRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, dp(2), 0, dp(12))
        }
        val exportBtn = createStyledButton(context, "Mentés / megosztás", "#1E293B", "#FFFFFF", ::dp, "#334155").apply {
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply { marginEnd = dp(8) }
        }
        val importBtn = createStyledButton(context, "Betöltés (Import)", "#1E293B", "#FFFFFF", ::dp, "#334155").apply {
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        backupRow.addView(exportBtn)
        backupRow.addView(importBtn)
        pageUpdate.addView(backupRow)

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
        val (hasFixedKey, signingLabel) = getSigningStatus(context)
        versionCard.addView(TextView(context).apply {
            text = "Aláírás: ${'$'}signingLabel"
            setTextColor(if (hasFixedKey) Color.parseColor("#6EE7B7") else Color.parseColor("#FBBF24"))
            textSize = 12f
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
            text = "Tablet: ${'$'}{prefs.tabletName} · Akku: ${'$'}batteryLabel · Helyi IP: ${'$'}tabletIp"
            setTextColor(Color.parseColor("#94A3B8"))
            textSize = 12.5f
            setPadding(0, dp(2), 0, 0)
        })
        pageUpdate.addView(versionCard)

        // ─── KÖZÉPSŐ RÉSZ: BAL MENÜSÁV (vagy ÁLLÓ FÜLEK) + JOBB TARTALOM ───
        val pages = listOf(pageBasic, pageDisplay, pageRemote, pageSystem, pageBatteryPin, pageUpdate)
        val pageContainer = FrameLayout(context)
        pages.forEachIndexed { idx, p ->
            p.visibility = if (idx == 0) View.VISIBLE else View.GONE
            pageContainer.addView(
                p,
                FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.WRAP_CONTENT
                )
            )
        }
        val contentScroll = ScrollView(context).apply {
            addView(pageContainer)
        }

        val tabSpecs = listOf(
            Pair("Alap & Felület", "Zoom ${'$'}{prefs.webZoomPercent}%"),
            Pair("Kijelző & Kímélő", if (prefs.screensaverEnabled) "Óra ${'$'}{prefs.screensaverMinutes} perc" else "Kímélő ki"),
            Pair("Csengő & Távvez.", if (prefs.remoteApiEnabled) "Aktív :${'$'}{prefs.remoteApiPort}" else "Kikapcsolva"),
            Pair("Rendszer & Indulás", if (canOverlay || isDefaultHome) "Boot kész" else "Engedély kell"),
            Pair("Akku & PIN", (if (prefs.batteryWebhookEnabled) "Webhook" else "Helyi") + (if (prefs.pinEnabled) " · PIN" else "")),
            Pair("Frissítés & Mentés", "v${'$'}{BuildConfig.VERSION_NAME} · OTA")
        )

        val navTabs = mutableListOf<NavTabUi>()
        fun selectTab(selectedIndex: Int) {
            pages.forEachIndexed { idx, p ->
                p.visibility = if (idx == selectedIndex) View.VISIBLE else View.GONE
            }
            navTabs.forEachIndexed { idx, ui ->
                val active = idx == selectedIndex
                val bg = GradientDrawable().apply {
                    setColor(Color.parseColor(if (active) "#0C2D48" else "#111827"))
                    cornerRadius = dp(10).toFloat()
                    setStroke(dp(1), Color.parseColor(if (active) "#38BDF8" else "#1E293B"))
                }
                ui.container.background = bg
                ui.titleView.setTextColor(Color.parseColor(if (active) "#38BDF8" else "#E2E8F0"))
                ui.subView?.setTextColor(Color.parseColor(if (active) "#BAE6FD" else "#64748B"))
            }
            contentScroll.post { contentScroll.scrollTo(0, 0) }
        }

        val bodyRow = LinearLayout(context).apply {
            orientation = if (isLandscape) LinearLayout.HORIZONTAL else LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                0,
                1f
            )
        }

        if (isLandscape) {
            val navList = LinearLayout(context).apply {
                orientation = LinearLayout.VERTICAL
                setPadding(dp(10), dp(12), dp(10), dp(12))
            }
            tabSpecs.forEachIndexed { idx, (title, sub) ->
                val tab = createNavTab(context, title, sub, compact = false, ::dp)
                tab.container.setOnClickListener { selectTab(idx) }
                navTabs.add(tab)
                navList.addView(tab.container)
            }
            val navScroll = ScrollView(context).apply {
                setBackgroundColor(Color.parseColor("#0D1525"))
                addView(navList)
                layoutParams = LinearLayout.LayoutParams(dp(208), LinearLayout.LayoutParams.MATCH_PARENT)
            }
            bodyRow.addView(navScroll)
            bodyRow.addView(createDivider(context, horizontal = false, ::dp))
            bodyRow.addView(
                contentScroll,
                LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.MATCH_PARENT, 1f)
            )
        } else {
            val tabRow = LinearLayout(context).apply {
                orientation = LinearLayout.HORIZONTAL
                setPadding(dp(10), dp(8), dp(10), dp(8))
            }
            tabSpecs.forEachIndexed { idx, (title, sub) ->
                val tab = createNavTab(context, title, sub, compact = true, ::dp)
                tab.container.setOnClickListener { selectTab(idx) }
                navTabs.add(tab)
                tabRow.addView(tab.container)
            }
            val tabScroll = HorizontalScrollView(context).apply {
                setBackgroundColor(Color.parseColor("#0D1525"))
                isHorizontalScrollBarEnabled = false
                addView(tabRow)
                layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                )
            }
            bodyRow.addView(tabScroll)
            bodyRow.addView(createDivider(context, horizontal = true, ::dp))
            bodyRow.addView(
                contentScroll,
                LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f)
            )
        }

        selectTab(0)
        outerRoot.addView(bodyRow)

        // ─── FIX ALSÓ MŰVELETI SÁV ───
        outerRoot.addView(createDivider(context, horizontal = true, ::dp))
        val footerBar = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setBackgroundColor(Color.parseColor("#0F172A"))
            setPadding(dp(18), dp(10), dp(18), dp(10))
        }
        val exitBtn = createStyledButton(context, "Kilépés", "#3B1219", "#FCA5A5", ::dp, "#7F1D1D").apply {
            layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply {
                marginEnd = dp(8)
            }
        }
        val spacer = View(context).apply {
            layoutParams = LinearLayout.LayoutParams(0, 1, 1f)
        }
        val cancelBtn = createStyledButton(context, "Mégse", "#1E293B", "#CBD5E1", ::dp, "#334155").apply {
            layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply {
                marginEnd = dp(8)
            }
        }
        val saveBtn = createStyledButton(context, "Mentés és alkalmazás", "#38BDF8", "#0B1220", ::dp).apply {
            setTypeface(typeface, Typeface.BOLD)
            setPadding(dp(20), dp(10), dp(20), dp(10))
        }
        footerBar.addView(exitBtn)
        footerBar.addView(spacer)
        footerBar.addView(cancelBtn)
        footerBar.addView(saveBtn)
        outerRoot.addView(footerBar)

        val dialog = AlertDialog.Builder(context)
            .setView(outerRoot)
            .create()

        cancelBtn.setOnClickListener { dialog.dismiss() }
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
        exportBtn.setOnClickListener {
            val jsonText = prefs.exportToJson()
            val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
            cm.setPrimaryClip(ClipData.newPlainText("HomeFrame beállítások", jsonText))
            Toast.makeText(context, "Beállítások vágólapra másolva!", Toast.LENGTH_SHORT).show()
            try {
                val shareIntent = Intent(Intent.ACTION_SEND).apply {
                    type = "text/plain"
                    putExtra(Intent.EXTRA_SUBJECT, "HomeFrame beállítások (${'$'}{prefs.tabletName})")
                    putExtra(Intent.EXTRA_TEXT, jsonText)
                }
                context.startActivity(Intent.createChooser(shareIntent, "HomeFrame beállítások küldése / mentése"))
            } catch (_: Exception) {
            }
        }
        importBtn.setOnClickListener {
            val importBox = LinearLayout(context).apply {
                orientation = LinearLayout.VERTICAL
                setPadding(dp(16), dp(12), dp(16), dp(4))
            }
            val pasteInput = EditText(context).apply {
                hint = "Illeszd be ide a másik tabletről mentett JSON szöveget..."
                setTextColor(Color.WHITE)
                setHintTextColor(Color.parseColor("#64748B"))
                minLines = 5
                maxLines = 9
                textSize = 12f
                typeface = Typeface.MONOSPACE
            }
            val pasteFromClipBtn = createStyledButton(context, "Beillesztés vágólapról", "#1E293B", "#FFFFFF", ::dp, "#334155").apply {
                setOnClickListener {
                    val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                    val clipText = cm.primaryClip?.getItemAt(0)?.coerceToText(context)?.toString().orEmpty()
                    if (clipText.isNotBlank()) {
                        pasteInput.setText(clipText)
                    } else {
                        Toast.makeText(context, "A vágólap jelenleg üres", Toast.LENGTH_SHORT).show()
                    }
                }
            }
            importBox.addView(pasteFromClipBtn)
            importBox.addView(pasteInput)

            AlertDialog.Builder(context)
                .setTitle("Beállítások betöltése (Import)")
                .setView(importBox)
                .setNegativeButton("Mégse", null)
                .setPositiveButton("Betöltés") { _, _ ->
                    val ok = prefs.importFromJson(pasteInput.text.toString())
                    if (ok) {
                        Toast.makeText(
                            context,
                            "Beállítások betöltve! (Ha másik szobában van, ellenőrizd a Tablet nevét.)",
                            Toast.LENGTH_LONG
                        ).show()
                        dialog.dismiss()
                        callbacks.onSettingsSaved()
                    } else {
                        Toast.makeText(context, "Érvénytelen mentés — másold be a teljes szöveget!", Toast.LENGTH_LONG).show()
                    }
                }
                .show()
        }
        saveBtn.setOnClickListener {
            prefs.tabletName = tabletNameInput.text.toString().trim().ifEmpty { prefs.tabletName }
            prefs.haUrl = urlInput.text.toString().trim().ifEmpty { prefs.haUrl }
            prefs.immersiveMode = swImmersive.isChecked
            prefs.keepScreenOn = swKeepOn.isChecked
            prefs.autoStartOnBoot = swBoot.isChecked
            prefs.kioskLauncherMode = swLauncher.isChecked
            prefs.hideHaHeader = swHideHeader.isChecked
            prefs.hideHaSidebar = swHideSidebar.isChecked
            prefs.watchdogEnabled = swWatchdog.isChecked
            prefs.watchdogTimeoutSec = watchdogInput.text.toString().toIntOrNull() ?: prefs.watchdogTimeoutSec
            prefs.webZoomPercent = (zoomSeek.progress + 70).coerceIn(70, 130)
            prefs.autoReturnHomeEnabled = swAutoHome.isChecked
            prefs.autoReturnHomeSeconds = autoHomeSecInput.text.toString().toIntOrNull() ?: prefs.autoReturnHomeSeconds
            prefs.dailyRefreshEnabled = swDailyRefresh.isChecked
            prefs.dailyRefreshHour = dailyRefreshHourInput.text.toString().toIntOrNull() ?: prefs.dailyRefreshHour
            prefs.nightDimEnabled = swNightDim.isChecked
            prefs.nightStartHour = nightStartInput.text.toString().toIntOrNull() ?: prefs.nightStartHour
            prefs.nightEndHour = nightEndInput.text.toString().toIntOrNull() ?: prefs.nightEndHour
            prefs.dayBrightness = dayBrightSeek.progress.coerceAtLeast(5)
            prefs.nightBrightness = nightBrightSeek.progress.coerceAtLeast(1)
            prefs.screensaverEnabled = swScreensaver.isChecked
            prefs.screensaverMinutes = saverMinInput.text.toString().toIntOrNull() ?: prefs.screensaverMinutes
            prefs.screensaverPixelShiftEnabled = swPixelShift.isChecked
            prefs.screensaverShowBatteryEnabled = swSaverBattery.isChecked
            prefs.motionWakeEnabled = swMotion.isChecked
            prefs.motionSensitivity = motionSensSeek.progress.coerceAtLeast(10)
            prefs.remoteApiEnabled = swRemoteApi.isChecked
            prefs.remoteReturnHomeSeconds = (15 + (remoteReturnSeek.progress * 15)).coerceIn(15, 300)
            prefs.remoteApiPort = remotePortInput.text.toString().toIntOrNull() ?: prefs.remoteApiPort
            prefs.remoteApiToken = remoteTokenInput.text.toString().trim()
            prefs.batteryWebhookEnabled = swBattery.isChecked
            prefs.batteryWebhookUrl = webhookInput.text.toString().trim()
            prefs.batteryIntervalMin = intervalInput.text.toString().toIntOrNull() ?: prefs.batteryIntervalMin
            prefs.pinEnabled = swPin.isChecked
            prefs.pinCode = pinInput.text.toString().trim().ifEmpty { "1234" }
            prefs.githubRepo = repoInput.text.toString().trim()
            prefs.autoUpdateCheckEnabled = swAutoUpdate.isChecked

            dialog.dismiss()
            callbacks.onSettingsSaved()
        }

        dialog.show()
        dialog.window?.setBackgroundDrawable(ColorDrawable(Color.TRANSPARENT))
        dialog.window?.setLayout(
            (dm.widthPixels * 0.92).toInt(),
            (dm.heightPixels * 0.90).toInt()
        )
    }

    private fun createPage(context: Context, dp: (Int) -> Int): LinearLayout {
        return LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(18), dp(14), dp(18), dp(18))
        }
    }

    private fun addPageHeader(
        context: Context,
        parent: LinearLayout,
        title: String,
        subtitle: String,
        dp: (Int) -> Int
    ) {
        parent.addView(TextView(context).apply {
            text = title
            setTextColor(Color.WHITE)
            textSize = 17f
            setTypeface(typeface, Typeface.BOLD)
        })
        parent.addView(TextView(context).apply {
            text = subtitle
            setTextColor(Color.parseColor("#94A3B8"))
            textSize = 12f
            setPadding(0, dp(2), 0, dp(12))
        })
    }

    private fun createNavTab(
        context: Context,
        title: String,
        subtitle: String,
        compact: Boolean,
        dp: (Int) -> Int
    ): NavTabUi {
        val box = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            isClickable = true
            isFocusable = true
            setPadding(dp(12), dp(10), dp(12), dp(10))
            layoutParams = if (compact) {
                LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                ).apply { marginEnd = dp(8) }
            } else {
                LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                ).apply { bottomMargin = dp(8) }
            }
        }
        val tvTitle = TextView(context).apply {
            text = title
            textSize = if (compact) 12.5f else 13.5f
            setTypeface(typeface, Typeface.BOLD)
        }
        box.addView(tvTitle)
        val tvSub = if (!compact) {
            TextView(context).apply {
                text = subtitle
                textSize = 11f
                setPadding(0, dp(2), 0, 0)
            }.also { box.addView(it) }
        } else {
            null
        }
        return NavTabUi(box, tvTitle, tvSub)
    }

    private fun createStyledButton(
        context: Context,
        label: String,
        bgHex: String,
        textHex: String,
        dp: (Int) -> Int,
        strokeHex: String? = null
    ): Button {
        val bg = GradientDrawable().apply {
            setColor(Color.parseColor(bgHex))
            cornerRadius = dp(8).toFloat()
            if (strokeHex != null) {
                setStroke(dp(1), Color.parseColor(strokeHex))
            }
        }
        return Button(context).apply {
            text = label
            isAllCaps = false
            setTextColor(Color.parseColor(textHex))
            background = bg
            textSize = 13f
            minHeight = dp(40)
            minimumHeight = dp(40)
            setPadding(dp(14), dp(8), dp(14), dp(8))
        }
    }

    private fun createDivider(context: Context, horizontal: Boolean, dp: (Int) -> Int): View {
        return View(context).apply {
            setBackgroundColor(Color.parseColor("#1E293B"))
            layoutParams = if (horizontal) {
                LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(1).coerceAtLeast(1))
            } else {
                LinearLayout.LayoutParams(dp(1).coerceAtLeast(1), LinearLayout.LayoutParams.MATCH_PARENT)
            }
        }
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
            setPadding(dp(14), dp(11), dp(14), dp(11))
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
        dp: (Int) -> Int,
        minVal: Int = 0,
        step: Int = 1,
        valueFormatter: ((Int) -> String)? = null
    ): SeekBar {
        val safeStep = step.coerceAtLeast(1)
        val clampedInit = initial.coerceIn(minVal, maxVal)
        fun formatVal(v: Int): String = valueFormatter?.invoke(v) ?: "${'$'}v${'$'}unit"
        val labelView = TextView(context).apply {
            text = "${'$'}label: ${'$'}{formatVal(clampedInit)}"
            setTextColor(Color.parseColor("#CBD5E1"))
            textSize = 13f
            setPadding(0, dp(4), 0, dp(2))
        }
        val seek = SeekBar(context).apply {
            max = ((maxVal - minVal) / safeStep).coerceAtLeast(1)
            progress = ((clampedInit - minVal) / safeStep).coerceIn(0, max)
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(s: SeekBar?, progress: Int, fromUser: Boolean) {
                    val actual = (minVal + (progress * safeStep)).coerceIn(minVal, maxVal)
                    labelView.text = "${'$'}label: ${'$'}{formatVal(actual)}"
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

    private fun getSigningStatus(context: Context): Pair<Boolean, String> {
        return try {
            val certBytes = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                val info = context.packageManager.getPackageInfo(
                    context.packageName,
                    PackageManager.GET_SIGNING_CERTIFICATES
                )
                info.signingInfo?.apkContentsSigners?.firstOrNull()?.toByteArray()
            } else {
                @Suppress("DEPRECATION")
                val info = context.packageManager.getPackageInfo(
                    context.packageName,
                    PackageManager.GET_SIGNATURES
                )
                @Suppress("DEPRECATION")
                info.signatures?.firstOrNull()?.toByteArray()
            }
            if (certBytes == null) return Pair(false, "Ismeretlen aláírás")
            val cf = java.security.cert.CertificateFactory.getInstance("X.509")
            val cert = cf.generateCertificate(java.io.ByteArrayInputStream(certBytes))
                as java.security.cert.X509Certificate
            val subject = cert.subjectX500Principal.name
            val digest = java.security.MessageDigest.getInstance("SHA-256").digest(certBytes)
            val shortHash = digest.take(4).joinToString("") { "%02X".format(it) }
            val isDebug = subject.contains("Android Debug", ignoreCase = true)
            if (isDebug) {
                Pair(false, "Ideiglenes debug kulcs (${'$'}shortHash) — állítsd be a 4 GitHub Secretet!")
            } else {
                Pair(true, "✓ Saját fix kulcs (${'$'}shortHash) — törlés nélküli frissítés aktív")
            }
        } catch (_: Exception) {
            Pair(false, "Aláírás nem olvasható")
        }
    }
}
`;

  files[`app/src/main/java/${pkgPath}/MainActivity.kt`] = `package ${pkg}

import android.Manifest
import android.annotation.SuppressLint
import android.app.AlertDialog
import android.app.KeyguardManager
import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Typeface
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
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
import org.json.JSONObject
import java.net.URI
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

class MainActivity : AppCompatActivity() {

    private lateinit var prefs: Prefs
    private lateinit var webView: WebView
    private lateinit var watchdogBanner: TextView
    private lateinit var screensaverLayer: LinearLayout
    private lateinit var screensaverContent: LinearLayout
    private lateinit var saverClockText: TextView
    private lateinit var saverDateText: TextView
    private lateinit var saverBatteryText: TextView
    private var lastShiftMinute = -1

    private val handler = Handler(Looper.getMainLooper())
    private var motionDetector: MotionDetector? = null
    private var connectivityManager: ConnectivityManager? = null
    private var networkCallbackRegistered = false
    private var remoteServer: LocalCommandServer? = null
    private var remoteServerPort: Int = -1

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
            checkAutoReturnHome()
            checkDailyRefresh()
            handler.postDelayed(this, 5_000L)
        }
    }

    private val remoteReturnHomeTask = Runnable {
        navigateToHaTarget(prefs.haUrl)
    }

    private val batteryTicker = object : Runnable {
        override fun run() {
            if (prefs.batteryWebhookEnabled && prefs.batteryWebhookUrl.isNotBlank()) {
                BatteryReporter.sendToWebhook(this@MainActivity, prefs.batteryWebhookUrl, prefs.tabletName)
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

        // Boot utáni gyári csúsztatós zárképernyő átugrása, hogy rögtön a dashboard jelenjen meg
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        }
        @Suppress("DEPRECATION")
        window.addFlags(
            WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
                WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
        )
        (getSystemService(Context.KEYGUARD_SERVICE) as? KeyguardManager)
            ?.requestDismissKeyguard(this, null)

        buildLayout()
        configureWebView()
        applyAllSettings(reloadIfUrlChanged = true)

        if (prefs.autoUpdateCheckEnabled && prefs.githubRepo.isNotBlank()) {
            handler.postDelayed({
                AppUpdater.checkLatestRelease(prefs.githubRepo) { res ->
                    if (res is AppUpdater.CheckResult.UpdateAvailable) {
                        Toast.makeText(
                            this,
                            "HomeFrame v${'$'}{res.release.versionName} elérhető — frissítés a rejtett menüben!",
                            Toast.LENGTH_LONG
                        ).show()
                    }
                }
            }, 12_000L)
        }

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
        handler.removeCallbacks(remoteReturnHomeTask)
        remoteServer?.stop()
        remoteServer = null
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
            handler.removeCallbacks(remoteReturnHomeTask)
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

        // Képernyőkímélő óra réteg (belső elmozdítható tartalommal a beégés ellen)
        screensaverLayer = LinearLayout(this).apply {
            visibility = View.GONE
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.parseColor("#05070B"))
            isClickable = true
            setOnClickListener { wakeFromScreensaver() }
        }
        screensaverContent = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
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
        saverBatteryText = TextView(this).apply {
            setTextColor(Color.parseColor("#475569"))
            textSize = 14f
            typeface = Typeface.MONOSPACE
            gravity = Gravity.CENTER
            setPadding(0, dp(10), 0, 0)
        }
        val saverHint = TextView(this).apply {
            text = "Érintsd meg a képernyőt a visszatéréshez"
            setTextColor(Color.parseColor("#334155"))
            textSize = 13f
            gravity = Gravity.CENTER
            setPadding(0, dp(30), 0, 0)
        }
        screensaverContent.addView(saverClockText)
        screensaverContent.addView(saverDateText)
        screensaverContent.addView(saverBatteryText)
        screensaverContent.addView(saverHint)
        screensaverLayer.addView(screensaverContent)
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
              window.__hfZoomPercent = ${'$'}{prefs.webZoomPercent};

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
                  var zoomPct = Number(window.__hfZoomPercent || 100);
                  if (zoomPct && zoomPct !== 100) {
                    document.documentElement.style.zoom = (zoomPct / 100).toFixed(2);
                  } else {
                    document.documentElement.style.removeProperty('zoom');
                  }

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
        syncRemoteCommandServer()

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

        if (prefs.screensaverShowBatteryEnabled) {
            val b = BatteryReporter.readBatteryState(this)
            if (b.level >= 0) {
                saverBatteryText.text = "Akku: ${'$'}{b.level}%${'$'}{if (b.charging) " · Töltés" else ""}"
                saverBatteryText.visibility = View.VISIBLE
            } else {
                saverBatteryText.visibility = View.GONE
            }
        } else {
            saverBatteryText.visibility = View.GONE
        }

        if (!prefs.screensaverPixelShiftEnabled) {
            screensaverContent.translationX = 0f
            screensaverContent.translationY = 0f
            lastShiftMinute = -1
        } else if (screensaverLayer.visibility == View.VISIBLE) {
            val minute = Calendar.getInstance().get(Calendar.MINUTE)
            if (minute != lastShiftMinute) {
                lastShiftMinute = minute
                val density = resources.displayMetrics.density
                val angle = (minute % 12) * (Math.PI / 6.0)
                val dx = (Math.cos(angle) * 28.0 * density).toFloat()
                val dy = (Math.sin(angle) * 20.0 * density).toFloat()
                screensaverContent.animate()
                    .translationX(dx)
                    .translationY(dy)
                    .setDuration(750L)
                    .start()
            }
        }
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

    private fun normalizeUriPath(rawUrl: String): String {
        return try {
            val u = URI(rawUrl)
            val p = (u.path ?: "/").trimEnd('/').ifEmpty { "/" }
            val q = u.rawQuery
            if (q.isNullOrEmpty()) p else "${'$'}p?${'$'}q"
        } catch (_: Exception) {
            rawUrl.trim().trimEnd('/')
        }
    }

    private fun extractOrigin(rawUrl: String): String? {
        return try {
            val u = URI(rawUrl)
            val scheme = u.scheme ?: return null
            val host = u.host ?: return null
            val portPart = if (u.port > 0) ":${'$'}{u.port}" else ""
            "${'$'}scheme://${'$'}host${'$'}portPart".lowercase(Locale.US)
        } catch (_: Exception) {
            null
        }
    }

    private fun navigateToHaTarget(target: String) {
        val trimmed = target.trim()
        if (trimmed.isEmpty()) return

        val baseOrigin = extractOrigin(prefs.haUrl)
        val fullUrl = when {
            trimmed.startsWith("http://", ignoreCase = true) ||
                trimmed.startsWith("https://", ignoreCase = true) -> trimmed
            trimmed.startsWith("/") && baseOrigin != null -> "${'$'}baseOrigin${'$'}trimmed"
            else -> prefs.haUrl
        }

        val currentOrigin = webView.url?.let { extractOrigin(it) }
        val targetOrigin = extractOrigin(fullUrl)
        if (currentOrigin != null && currentOrigin == targetOrigin) {
            val pathAndQuery = try {
                val u = URI(fullUrl)
                val p = (u.rawPath ?: "/").ifEmpty { "/" }
                val q = u.rawQuery
                if (q.isNullOrEmpty()) p else "${'$'}p?${'$'}q"
            } catch (_: Exception) {
                null
            }
            if (pathAndQuery != null) {
                val quoted = JSONObject.quote(pathAndQuery)
                val js = """
                    (function() {
                      var t = ${'$'}quoted;
                      if ((window.location.pathname + window.location.search) !== t) {
                        window.history.pushState(null, '', t);
                        window.dispatchEvent(new Event('location-changed'));
                      }
                    })();
                """.trimIndent()
                webView.evaluateJavascript(js, null)
                lastInteractionMs = System.currentTimeMillis()
                return
            }
        }

        webView.loadUrl(fullUrl)
        lastInteractionMs = System.currentTimeMillis()
    }

    private fun checkAutoReturnHome() {
        if (!prefs.autoReturnHomeEnabled) return
        if (screensaverLayer.visibility == View.VISIBLE) return
        val idleMs = System.currentTimeMillis() - lastInteractionMs
        if (idleMs < prefs.autoReturnHomeSeconds.coerceIn(15, 1800) * 1000L) return

        val currentUrl = webView.url ?: return
        val homeUrl = prefs.haUrl
        if (normalizeUriPath(currentUrl) != normalizeUriPath(homeUrl) ||
            extractOrigin(currentUrl) != extractOrigin(homeUrl)
        ) {
            navigateToHaTarget(homeUrl)
        }
    }

    private fun checkDailyRefresh() {
        if (!prefs.dailyRefreshEnabled) return
        val cal = Calendar.getInstance()
        if (cal.get(Calendar.HOUR_OF_DAY) != prefs.dailyRefreshHour) return
        val todayKey = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(cal.time)
        if (prefs.lastDailyRefreshDay == todayKey) return
        if (System.currentTimeMillis() - lastInteractionMs < 60_000L) return

        prefs.lastDailyRefreshDay = todayKey
        webView.clearCache(false)
        webView.loadUrl(prefs.haUrl)
    }

    @Suppress("DEPRECATION")
    private fun wakeScreenFromRemote() {
        try {
            val pm = getSystemService(Context.POWER_SERVICE) as? PowerManager
            val wl = pm?.newWakeLock(
                PowerManager.FULL_WAKE_LOCK or
                    PowerManager.ACQUIRE_CAUSES_WAKEUP or
                    PowerManager.ON_AFTER_RELEASE,
                "${APP_META.name}:RemoteWake"
            )
            wl?.acquire(3_000L)
        } catch (_: Exception) {
        }
        wakeFromScreensaver()
        applyBrightnessSchedule()
    }

    private fun syncRemoteCommandServer() {
        if (!prefs.remoteApiEnabled) {
            remoteServer?.stop()
            remoteServer = null
            remoteServerPort = -1
            return
        }
        val desiredPort = prefs.remoteApiPort.coerceIn(1024, 65535)
        if (remoteServer != null && remoteServerPort == desiredPort) return

        remoteServer?.stop()
        val server = LocalCommandServer(
            port = desiredPort,
            tokenProvider = { prefs.remoteApiToken },
            listener = object : LocalCommandServer.Listener {
                override fun onWakeRequested() {
                    runOnUiThread { wakeScreenFromRemote() }
                }

                override fun onHomeRequested() {
                    runOnUiThread {
                        handler.removeCallbacks(remoteReturnHomeTask)
                        wakeScreenFromRemote()
                        navigateToHaTarget(prefs.haUrl)
                    }
                }

                override fun onReloadRequested() {
                    runOnUiThread {
                        handler.removeCallbacks(remoteReturnHomeTask)
                        webView.loadUrl(prefs.haUrl)
                    }
                }

                override fun onOpenRequested(target: String, returnAfterSec: Int?) {
                    runOnUiThread {
                        handler.removeCallbacks(remoteReturnHomeTask)
                        wakeScreenFromRemote()
                        navigateToHaTarget(target)
                        val effectiveSec = (returnAfterSec ?: prefs.remoteReturnHomeSeconds).coerceIn(0, 3600)
                        if (effectiveSec > 0) {
                            handler.postDelayed(remoteReturnHomeTask, effectiveSec * 1000L)
                        }
                    }
                }

                override fun onBrightnessRequested(percent: Int) {
                    runOnUiThread {
                        val lp = window.attributes
                        lp.screenBrightness = (percent / 100f).coerceIn(0.01f, 1.0f)
                        window.attributes = lp
                    }
                }

                override fun getStatusJson(): String {
                    val batt = BatteryReporter.readBatteryState(this@MainActivity)
                    return JSONObject()
                        .put("ok", true)
                        .put("app", "${APP_META.name}")
                        .put("tablet_name", prefs.tabletName)
                        .put("version", BuildConfig.VERSION_NAME)
                        .put("build", BuildConfig.VERSION_CODE)
                        .put("ip", LocalCommandServer.getLocalIpAddress())
                        .put("port", desiredPort)
                        .put("remote_return_sec", prefs.remoteReturnHomeSeconds)
                        .put("battery", batt.level)
                        .put("charging", batt.charging)
                        .put("screensaver", screensaverLayer.visibility == View.VISIBLE)
                        .put("zoom", prefs.webZoomPercent)
                        .toString()
                }
            }
        )
        remoteServer = server
        remoteServerPort = desiredPort
        server.start()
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

permissions:
  contents: write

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

      - name: GitHub Release közzététele (tableten belüli frissítéshez)
        env:
          GH_TOKEN: \${{ secrets.GITHUB_TOKEN }}
        run: |
          TAG="v${APP_META.versionName}"
          if gh release view "$TAG" >/dev/null 2>&1; then
            gh release upload "$TAG" dist/${apkBaseName}.apk --clobber
          else
            gh release create "$TAG" dist/${apkBaseName}.apk \\
              --title "HomeFrame $TAG" \\
              --notes "Automatikus HomeFrame $TAG kiadás a GitHub Actions-ből." \\
              --latest
          fi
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
- HA → Tablet helyi távvezérlő szerver (csengőre felébred, megnyitja a kamerát, állítható 15 mp–5 perc visszaugrási idővel)
- Automatikus visszaugrás a főoldalra tétlenség után, napi hajnali csendes memória-frissítés, kijelző Zoom (70%–130%)
- Watchdog automatikus újracsatlakozás, éjszakai fényerő-ütemezés, sötét óra képernyőkímélő (óramozgatással és akku %-kal)
- Tablet elnevezés többtabletes 20%–80% akkuvédelemhez, 1-gombos beállítás mentés/átmásolás és GitHub OTA frissítés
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
