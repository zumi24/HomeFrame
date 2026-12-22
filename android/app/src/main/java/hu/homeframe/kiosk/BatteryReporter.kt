package hu.homeframe.kiosk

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
                      "battery": ${state.level},
                      "charging": ${state.charging},
                      "app": "HomeFrame",
                      "version": "${BuildConfig.VERSION_NAME}",
                      "device": "${Build.MANUFACTURER} ${Build.MODEL}"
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
