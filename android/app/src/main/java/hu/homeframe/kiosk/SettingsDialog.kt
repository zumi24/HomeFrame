package hu.homeframe.kiosk

import android.app.AlertDialog
import android.content.ClipData
import android.content.ClipboardManager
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
            text = "HomeFrame Rejtett Menü"
            setTextColor(Color.WHITE)
            textSize = 20f
            setTypeface(typeface, Typeface.BOLD)
        })
        val battery = BatteryReporter.readBatteryState(context)
        val batteryLabel = if (battery.level >= 0) "${battery.level}%${if (battery.charging) " (töltés)" else ""}" else "—"
        titleBlock.addView(TextView(context).apply {
            text = "Verzió: v${BuildConfig.VERSION_NAME} (build ${BuildConfig.VERSION_CODE})"
            setTextColor(Color.parseColor("#38BDF8"))
            textSize = 14f
            typeface = Typeface.MONOSPACE
            setTypeface(typeface, Typeface.BOLD)
            setPadding(0, dp(4), 0, 0)
        })
        titleBlock.addView(TextView(context).apply {
            text = "${prefs.tabletName} · Akku: $batteryLabel · ${Build.MANUFACTURER} ${Build.MODEL}"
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
        addSectionTitle(context, root, "Home Assistant kapcsolat és tablet név", ::dp)
        val tabletNameInput = addTextField(context, root, "Tablet neve (pl. eloszoba, nappali — többtabletes akkuvédelemhez)", prefs.tabletName, InputType.TYPE_CLASS_TEXT, ::dp)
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
            text = "Más appok felett: ${if (canOverlay) "✓ Engedélyezve" else "✗ Hiányzik (boot-hoz szükséges)"}  ·  Akku: ${if (ignoringBattery) "✓ Korlátlan" else "✗ Optimalizált"}  ·  Kezdőlap: ${if (isDefaultHome) "✓ HomeFrame" else "Eredeti"}"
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
                        Uri.parse("package:${context.packageName}")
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
                        Uri.parse("package:${context.packageName}")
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
                    val component = ComponentName(context, "${context.packageName}.KioskHomeLauncher")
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

        // 3. Kijelző, nagyítás, fényerő és képernyőkímélő
        addSectionTitle(context, root, "Kijelző, fényerő és képernyőkímélő", ::dp)
        val zoomSeek = addSliderRow(context, root, "Kijelző nagyítás (Zoom)", prefs.webZoomPercent, 130, "%", ::dp, minVal = 70)
        val swAutoHome = addSwitchRow(context, root, "Automatikus visszaugrás a főoldalra", "Tétlenség után visszatér a fő HA oldalra (pl. kamerából)", prefs.autoReturnHomeEnabled, ::dp)
        val autoHomeSecInput = addTextField(context, root, "Visszaugrás ideje (másodperc, 15–1800)", prefs.autoReturnHomeSeconds.toString(), InputType.TYPE_CLASS_NUMBER, ::dp)
        val swDailyRefresh = addSwitchRow(context, root, "Napi hajnali csendes memória-frissítés", "Naponta egyszer tétlenségkor üríti a cache-t és újratölt", prefs.dailyRefreshEnabled, ::dp)
        val dailyRefreshHourInput = addTextField(context, root, "Napi frissítés órája (0–23)", prefs.dailyRefreshHour.toString(), InputType.TYPE_CLASS_NUMBER, ::dp)

        val swNightDim = addSwitchRow(context, root, "Éjszakai fényerő-ütemezés", "Automatikus halványítás éjszakára", prefs.nightDimEnabled, ::dp)
        val nightStartInput = addTextField(context, root, "Éjszakai mód kezdete (óra, 0–23)", prefs.nightStartHour.toString(), InputType.TYPE_CLASS_NUMBER, ::dp)
        val nightEndInput = addTextField(context, root, "Éjszakai mód vége (óra, 0–23)", prefs.nightEndHour.toString(), InputType.TYPE_CLASS_NUMBER, ::dp)
        val dayBrightSeek = addSliderRow(context, root, "Nappali fényerő", prefs.dayBrightness, 100, "%", ::dp)
        val nightBrightSeek = addSliderRow(context, root, "Éjszakai fényerő", prefs.nightBrightness, 50, "%", ::dp)

        val swScreensaver = addSwitchRow(context, root, "Képernyőkímélő óra mód", "Tétlenség után sötét digitális óra", prefs.screensaverEnabled, ::dp)
        val saverMinInput = addTextField(context, root, "Képernyőkímélő késleltetés (perc)", prefs.screensaverMinutes.toString(), InputType.TYPE_CLASS_NUMBER, ::dp)
        val swPixelShift = addSwitchRow(context, root, "Képernyőkímélő óramozgatás (beégés ellen)", "Percenként pár millimétert finoman elmozdítja az órát", prefs.screensaverPixelShiftEnabled, ::dp)
        val swSaverBattery = addSwitchRow(context, root, "Akku % megjelenítése a képernyőkímélőn", "Halványan kiírja a töltöttséget az óra alatt", prefs.screensaverShowBatteryEnabled, ::dp)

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

        // 4. HA -> Tablet távvezérlés (csengő kamera-felugrás)
        addSectionTitle(context, root, "HA → Tablet távvezérlés (csengő kamera)", ::dp)
        val tabletIp = LocalCommandServer.getLocalIpAddress()
        val remoteInfoBg = GradientDrawable().apply {
            setColor(Color.parseColor("#111827"))
            cornerRadius = dp(10).toFloat()
            setStroke(dp(1), Color.parseColor(if (prefs.remoteApiEnabled) "#14532D" else "#334155"))
        }
        val remoteInfoCard = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            background = remoteInfoBg
            setPadding(dp(14), dp(10), dp(14), dp(10))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { bottomMargin = dp(8) }
        }
        remoteInfoCard.addView(TextView(context).apply {
            text = "Tablet helyi címe: http://$tabletIp:${prefs.remoteApiPort}"
            setTextColor(Color.parseColor("#38BDF8"))
            textSize = 13f
            typeface = Typeface.MONOSPACE
            setTypeface(typeface, Typeface.BOLD)
        })
        remoteInfoCard.addView(TextView(context).apply {
            text = "Parancsok: /open?path=/dashboard-bmax/kapu-kamera · /home · /wake · /reload · /brightness?value=80"
            setTextColor(Color.parseColor("#94A3B8"))
            textSize = 11f
            setPadding(0, dp(4), 0, 0)
        })
        root.addView(remoteInfoCard)

        val swRemoteApi = addSwitchRow(context, root, "Helyi távvezérlő szerver engedélyezése", "Csengőre felébred, kamerát nyit, majd visszaugrik", prefs.remoteApiEnabled, ::dp)
        val remoteReturnSeek = addSliderRow(
            context,
            root,
            "Csengő / kamera nyitva tartási idő",
            prefs.remoteReturnHomeSeconds,
            300,
            " mp",
            ::dp,
            minVal = 15,
            step = 15,
            valueFormatter = { sec ->
                when {
                    sec < 60 -> "$sec mp"
                    sec % 60 == 0 -> "${sec / 60} perc ($sec mp)"
                    else -> "${sec / 60} p ${sec % 60} mp"
                }
            }
        )
        val remotePortInput = addTextField(context, root, "Távvezérlő port (alap: 2323)", prefs.remoteApiPort.toString(), InputType.TYPE_CLASS_NUMBER, ::dp)
        val remoteTokenInput = addTextField(context, root, "Biztonsági token (?token=... vagy X-HomeFrame-Token)", prefs.remoteApiToken, InputType.TYPE_CLASS_TEXT, ::dp)

        // 5. Akku-védelem & PIN
        addSectionTitle(context, root, "Akkumulátor-védelem és PIN", ::dp)
        val swBattery = addSwitchRow(context, root, "Akkumulátor-jelentés (HA Webhook)", "20%–80% töltésvezérléshez küldi a töltöttséget", prefs.batteryWebhookEnabled, ::dp)
        val webhookInput = addTextField(context, root, "Webhook URL", prefs.batteryWebhookUrl, InputType.TYPE_TEXT_VARIATION_URI, ::dp)
        val intervalInput = addTextField(context, root, "Küldési időköz (perc)", prefs.batteryIntervalMin.toString(), InputType.TYPE_CLASS_NUMBER, ::dp)

        val swPin = addSwitchRow(context, root, "PIN-kód védelem a menühöz", "4 számjegyű kód megnyitáskor", prefs.pinEnabled, ::dp)
        val pinInput = addTextField(context, root, "PIN-kód", prefs.pinCode, InputType.TYPE_CLASS_NUMBER, ::dp)

        // 5. GitHub OTA Frissítés (1-kattintásos telepítés)
        addSectionTitle(context, root, "Frissítés (GitHub OTA)", ::dp)
        val repoInput = addTextField(
            context,
            root,
            "GitHub repó (pl. felhasznalo/homeframe)",
            prefs.githubRepo,
            InputType.TYPE_TEXT_VARIATION_URI,
            ::dp
        )
        val swAutoUpdate = addSwitchRow(
            context,
            root,
            "Automatikus frissítés keresése induláskor",
            "Értesít, ha újabb HomeFrame verzió jelent meg a GitHubon",
            prefs.autoUpdateCheckEnabled,
            ::dp
        )
        val checkUpdateBtn = Button(context).apply {
            text = "Frissítés keresése most (GitHub)"
            setTextColor(Color.parseColor("#0B1220"))
            setBackgroundColor(Color.parseColor("#38BDF8"))
            setOnClickListener {
                val repoVal = repoInput.text.toString().trim()
                prefs.githubRepo = repoVal
                AppUpdater.checkAndPrompt(context, repoVal)
            }
        }
        root.addView(checkUpdateBtn, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { topMargin = dp(4); bottomMargin = dp(10) })

        // 6. Beállítások mentése és átmásolása tabletek között
        addSectionTitle(context, root, "Beállítások mentése / átmásolása", ::dp)
        val backupRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, dp(2), 0, dp(10))
        }
        val exportBtn = Button(context).apply {
            text = "Mentés / megosztás"
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.parseColor("#1E293B"))
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply { marginEnd = dp(8) }
        }
        val importBtn = Button(context).apply {
            text = "Betöltés (Import)"
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.parseColor("#1E293B"))
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        backupRow.addView(exportBtn)
        backupRow.addView(importBtn)
        root.addView(backupRow)

        // 7. Verzió és eszköz információ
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
            text = "HomeFrame v${BuildConfig.VERSION_NAME} (build ${BuildConfig.VERSION_CODE})"
            setTextColor(Color.parseColor("#38BDF8"))
            textSize = 15f
            typeface = Typeface.MONOSPACE
            setTypeface(typeface, Typeface.BOLD)
        })
        versionCard.addView(TextView(context).apply {
            text = "Kiadás dátuma: 2026-12-24"
            setTextColor(Color.parseColor("#CBD5E1"))
            textSize = 12.5f
            setPadding(0, dp(4), 0, 0)
        })
        val (hasFixedKey, signingLabel) = getSigningStatus(context)
        versionCard.addView(TextView(context).apply {
            text = "Aláírás: $signingLabel"
            setTextColor(if (hasFixedKey) Color.parseColor("#6EE7B7") else Color.parseColor("#FBBF24"))
            textSize = 12f
            setPadding(0, dp(4), 0, 0)
        })
        versionCard.addView(TextView(context).apply {
            text = "Eszköz: ${Build.MANUFACTURER} ${Build.MODEL} · Android ${Build.VERSION.RELEASE}"
            setTextColor(Color.parseColor("#94A3B8"))
            textSize = 12.5f
            setPadding(0, dp(2), 0, 0)
        })
        val webViewPkg = WebViewCompat.getCurrentWebViewPackage(context)
        val webViewVer = webViewPkg?.versionName ?: "Ismeretlen"
        val webViewMajor = webViewVer.substringBefore('.').toIntOrNull() ?: 999
        versionCard.addView(TextView(context).apply {
            text = "WebView motor: $webViewVer"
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
            text = "Tablet: ${prefs.tabletName} · Akku: $batteryLabel · Helyi IP: $tabletIp"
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
        exportBtn.setOnClickListener {
            val jsonText = prefs.exportToJson()
            val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
            cm.setPrimaryClip(ClipData.newPlainText("HomeFrame beállítások", jsonText))
            Toast.makeText(context, "Beállítások vágólapra másolva!", Toast.LENGTH_SHORT).show()
            try {
                val shareIntent = Intent(Intent.ACTION_SEND).apply {
                    type = "text/plain"
                    putExtra(Intent.EXTRA_SUBJECT, "HomeFrame beállítások (${prefs.tabletName})")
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
            val pasteFromClipBtn = Button(context).apply {
                text = "Beillesztés vágólapról"
                setTextColor(Color.WHITE)
                setBackgroundColor(Color.parseColor("#1E293B"))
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
        dp: (Int) -> Int,
        minVal: Int = 0,
        step: Int = 1,
        valueFormatter: ((Int) -> String)? = null
    ): SeekBar {
        val safeStep = step.coerceAtLeast(1)
        val clampedInit = initial.coerceIn(minVal, maxVal)
        fun formatVal(v: Int): String = valueFormatter?.invoke(v) ?: "$v$unit"
        val labelView = TextView(context).apply {
            text = "$label: ${formatVal(clampedInit)}"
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
                    labelView.text = "$label: ${formatVal(actual)}"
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
                Pair(false, "Ideiglenes debug kulcs ($shortHash) — állítsd be a 4 GitHub Secretet!")
            } else {
                Pair(true, "✓ Saját fix kulcs ($shortHash) — törlés nélküli frissítés aktív")
            }
        } catch (_: Exception) {
            Pair(false, "Aláírás nem olvasható")
        }
    }
}
