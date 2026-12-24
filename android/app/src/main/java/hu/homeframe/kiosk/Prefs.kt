package hu.homeframe.kiosk

import android.content.Context
import android.content.SharedPreferences

class Prefs(context: Context) {
    private val sp: SharedPreferences =
        context.getSharedPreferences("homeframe_prefs", Context.MODE_PRIVATE)

    var haUrl: String
        get() = sp.getString("ha_url", "http://192.168.1.50:8123") ?: "http://192.168.1.50:8123"
        set(value) = sp.edit().putString("ha_url", value.trim()).apply()

    var immersiveMode: Boolean
        get() = sp.getBoolean("immersive_mode", true)
        set(value) = sp.edit().putBoolean("immersive_mode", value).apply()

    var keepScreenOn: Boolean
        get() = sp.getBoolean("keep_screen_on", true)
        set(value) = sp.edit().putBoolean("keep_screen_on", value).apply()

    var autoStartOnBoot: Boolean
        get() = sp.getBoolean("auto_start_on_boot", true)
        set(value) = sp.edit().putBoolean("auto_start_on_boot", value).apply()

    var kioskLauncherMode: Boolean
        get() = sp.getBoolean("kiosk_launcher_mode", false)
        set(value) = sp.edit().putBoolean("kiosk_launcher_mode", value).apply()

    var watchdogEnabled: Boolean
        get() = sp.getBoolean("watchdog_enabled", true)
        set(value) = sp.edit().putBoolean("watchdog_enabled", value).apply()

    var watchdogTimeoutSec: Int
        get() = sp.getInt("watchdog_timeout_sec", 15)
        set(value) = sp.edit().putInt("watchdog_timeout_sec", value.coerceIn(5, 120)).apply()

    var hideHaHeader: Boolean
        get() = sp.getBoolean("hide_ha_header", sp.getBoolean("hide_ha_chrome", false))
        set(value) = sp.edit().putBoolean("hide_ha_header", value).apply()

    var hideHaSidebar: Boolean
        get() = sp.getBoolean("hide_ha_sidebar", sp.getBoolean("hide_ha_chrome", false))
        set(value) = sp.edit().putBoolean("hide_ha_sidebar", value).apply()

    var nightDimEnabled: Boolean
        get() = sp.getBoolean("night_dim_enabled", true)
        set(value) = sp.edit().putBoolean("night_dim_enabled", value).apply()

    var nightStartHour: Int
        get() = sp.getInt("night_start_hour", 22)
        set(value) = sp.edit().putInt("night_start_hour", value.coerceIn(0, 23)).apply()

    var nightEndHour: Int
        get() = sp.getInt("night_end_hour", 7)
        set(value) = sp.edit().putInt("night_end_hour", value.coerceIn(0, 23)).apply()

    var dayBrightness: Int
        get() = sp.getInt("day_brightness", 85)
        set(value) = sp.edit().putInt("day_brightness", value.coerceIn(5, 100)).apply()

    var nightBrightness: Int
        get() = sp.getInt("night_brightness", 8)
        set(value) = sp.edit().putInt("night_brightness", value.coerceIn(1, 50)).apply()

    var screensaverEnabled: Boolean
        get() = sp.getBoolean("screensaver_enabled", true)
        set(value) = sp.edit().putBoolean("screensaver_enabled", value).apply()

    var screensaverMinutes: Int
        get() = sp.getInt("screensaver_minutes", 10)
        set(value) = sp.edit().putInt("screensaver_minutes", value.coerceIn(1, 120)).apply()

    var motionWakeEnabled: Boolean
        get() = sp.getBoolean("motion_wake_enabled", false)
        set(value) = sp.edit().putBoolean("motion_wake_enabled", value).apply()

    var motionSensitivity: Int
        get() = sp.getInt("motion_sensitivity", 55)
        set(value) = sp.edit().putInt("motion_sensitivity", value.coerceIn(10, 95)).apply()

    var batteryWebhookEnabled: Boolean
        get() = sp.getBoolean("battery_webhook_enabled", false)
        set(value) = sp.edit().putBoolean("battery_webhook_enabled", value).apply()

    var batteryWebhookUrl: String
        get() = sp.getString("battery_webhook_url", "http://192.168.1.50:8123/api/webhook/homeframe_battery")
            ?: "http://192.168.1.50:8123/api/webhook/homeframe_battery"
        set(value) = sp.edit().putString("battery_webhook_url", value.trim()).apply()

    var batteryIntervalMin: Int
        get() = sp.getInt("battery_interval_min", 10)
        set(value) = sp.edit().putInt("battery_interval_min", value.coerceIn(1, 60)).apply()

    var pinEnabled: Boolean
        get() = sp.getBoolean("pin_enabled", false)
        set(value) = sp.edit().putBoolean("pin_enabled", value).apply()

    var pinCode: String
        get() = sp.getString("pin_code", "1234") ?: "1234"
        set(value) = sp.edit().putString("pin_code", value.trim().ifEmpty { "1234" }).apply()

    var githubRepo: String
        get() = sp.getString("github_repo", "")
            ?: ""
        set(value) = sp.edit().putString("github_repo", value.trim()).apply()

    var autoUpdateCheckEnabled: Boolean
        get() = sp.getBoolean("auto_update_check_enabled", true)
        set(value) = sp.edit().putBoolean("auto_update_check_enabled", value).apply()

    var webZoomPercent: Int
        get() = sp.getInt("web_zoom_percent", 100).coerceIn(70, 130)
        set(value) = sp.edit().putInt("web_zoom_percent", value.coerceIn(70, 130)).apply()

    var autoReturnHomeEnabled: Boolean
        get() = sp.getBoolean("auto_return_home_enabled", false)
        set(value) = sp.edit().putBoolean("auto_return_home_enabled", value).apply()

    var autoReturnHomeSeconds: Int
        get() = sp.getInt("auto_return_home_seconds", 120).coerceIn(15, 1800)
        set(value) = sp.edit().putInt("auto_return_home_seconds", value.coerceIn(15, 1800)).apply()

    var dailyRefreshEnabled: Boolean
        get() = sp.getBoolean("daily_refresh_enabled", true)
        set(value) = sp.edit().putBoolean("daily_refresh_enabled", value).apply()

    var dailyRefreshHour: Int
        get() = sp.getInt("daily_refresh_hour", 3).coerceIn(0, 23)
        set(value) = sp.edit().putInt("daily_refresh_hour", value.coerceIn(0, 23)).apply()

    var lastDailyRefreshDay: String
        get() = sp.getString("last_daily_refresh_day", "") ?: ""
        set(value) = sp.edit().putString("last_daily_refresh_day", value).apply()

    var remoteApiEnabled: Boolean
        get() = sp.getBoolean("remote_api_enabled", false)
        set(value) = sp.edit().putBoolean("remote_api_enabled", value).apply()

    var remoteApiPort: Int
        get() = sp.getInt("remote_api_port", 2323).coerceIn(1024, 65535)
        set(value) = sp.edit().putInt("remote_api_port", value.coerceIn(1024, 65535)).apply()

    var remoteApiToken: String
        get() = sp.getString("remote_api_token", "homeframe123")
            ?: "homeframe123"
        set(value) = sp.edit().putString("remote_api_token", value.trim()).apply()

    var remoteReturnHomeSeconds: Int
        get() = sp.getInt("remote_return_home_seconds", 120).coerceIn(15, 300)
        set(value) = sp.edit().putInt("remote_return_home_seconds", value.coerceIn(15, 300)).apply()
}
