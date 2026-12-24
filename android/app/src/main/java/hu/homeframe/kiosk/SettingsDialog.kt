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
        val batteryLabel = if (battery.level >= 0) "${battery.level}%${if (battery.charging) " (töltés)" else ""}" else "—"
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
            text = "HomeFrame Rejtett Menü"
            setTextColor(Color.WHITE)
            textSize = 18f
            setTypeface(typeface, Typeface.BOLD)
        })
        titleLine.addView(TextView(context).apply {
            text = "  v${BuildConfig.VERSION_NAME} (build ${BuildConfig.VERSION_CODE})"
            setTextColor(Color.parseColor("#38BDF8"))
            textSize = 13f
            typeface = Typeface.MONOSPACE
            setTypeface(typeface, Typeface.BOLD)
        })
        titleBlock.addView(titleLine)
        titleBlock.addView(TextView(context).apply {
            text = "${prefs.tabletName} · IP: $tabletIp · Akku: $batteryLabel"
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
            text = "Tablet helyi címe: http://$tabletIp:${prefs.remoteApiPort}"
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
                    sec < 60 -> "$sec mp"
                    sec % 60 == 0 -> "${sec / 60} perc ($sec mp)"
                    else -> "${sec / 60} p ${sec % 60} mp"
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
            text = "Más appok: ${if (canOverlay) "✓ OK" else "✗ Hiányzik"}  ·  Akku: ${if (ignoringBattery) "✓ Korlátlan" else "✗ Optimalizált"}  ·  Kezdőlap: ${if (isDefaultHome) "✓ HomeFrame" else "Eredeti"}"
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
                        Uri.parse("package:${context.packageName}")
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
        val homePickerBtn = createStyledButton(context, if (isDefaultHome) "Kezdőlap ✓" else "Kezdőlap", "#38BDF8", "#0B1220", ::dp).apply {
            textSize = 11.5f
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
            Pair("Alap & Felület", "Zoom ${prefs.webZoomPercent}%"),
            Pair("Kijelző & Kímélő", if (prefs.screensaverEnabled) "Óra ${prefs.screensaverMinutes} perc" else "Kímélő ki"),
            Pair("Csengő & Távvez.", if (prefs.remoteApiEnabled) "Aktív :${prefs.remoteApiPort}" else "Kikapcsolva"),
            Pair("Rendszer & Indulás", if (canOverlay || isDefaultHome) "Boot kész" else "Engedély kell"),
            Pair("Akku & PIN", (if (prefs.batteryWebhookEnabled) "Webhook" else "Helyi") + (if (prefs.pinEnabled) " · PIN" else "")),
            Pair("Frissítés & Mentés", "v${BuildConfig.VERSION_NAME} · OTA")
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
