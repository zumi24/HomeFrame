package hu.homeframe.kiosk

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
