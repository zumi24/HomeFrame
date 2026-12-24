package hu.homeframe.kiosk

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONObject

class Prefs(context: Context) {
    private val sp: SharedPreferences =
        context.getSharedPreferences("homeframe_prefs", Context.MODE_PRIVATE)

    var tabletName: String
        get() = sp.getString("tablet_name", "eloszoba")
            ?.trim()?.ifEmpty { "eloszoba" }
            ?: "eloszoba"
        set(value) = sp.edit().putString("tablet_name", value.trim().ifEmpty { "bmax_tablet" }).apply()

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

    var screensaverPixelShiftEnabled: Boolean
        get() = sp.getBoolean("screensaver_pixel_shift_enabled", true)
        set(value) = sp.edit().putBoolean("screensaver_pixel_shift_enabled", value).apply()

    var screensaverShowBatteryEnabled: Boolean
        get() = sp.getBoolean("screensaver_show_battery_enabled", true)
        set(value) = sp.edit().putBoolean("screensaver_show_battery_enabled", value).apply()

    fun exportToJson(): String {
        return JSONObject()
            .put("app", "HomeFrame")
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
