package hu.homeframe.kiosk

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
                            "HomeFrame v${res.release.versionName} elérhető — frissítés a rejtett menüben!",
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
              window.__hfHideHeader = ${prefs.hideHaHeader};
              window.__hfHideSidebar = ${prefs.hideHaSidebar};
              window.__hfZoomPercent = ${prefs.webZoomPercent};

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
        watchdogBanner.text = "A Home Assistant nem elérhető — újrapróbálkozás $sec mp múlva..."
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
            .setTitle("HomeFrame PIN-kód")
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
            val component = ComponentName(this, "$packageName.KioskHomeLauncher")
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
                saverBatteryText.text = "Akku: ${b.level}%${if (b.charging) " · Töltés" else ""}"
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
            if (q.isNullOrEmpty()) p else "$p?$q"
        } catch (_: Exception) {
            rawUrl.trim().trimEnd('/')
        }
    }

    private fun extractOrigin(rawUrl: String): String? {
        return try {
            val u = URI(rawUrl)
            val scheme = u.scheme ?: return null
            val host = u.host ?: return null
            val portPart = if (u.port > 0) ":${u.port}" else ""
            "$scheme://$host$portPart".lowercase(Locale.US)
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
            trimmed.startsWith("/") && baseOrigin != null -> "$baseOrigin$trimmed"
            else -> prefs.haUrl
        }

        val currentOrigin = webView.url?.let { extractOrigin(it) }
        val targetOrigin = extractOrigin(fullUrl)
        if (currentOrigin != null && currentOrigin == targetOrigin) {
            val pathAndQuery = try {
                val u = URI(fullUrl)
                val p = (u.rawPath ?: "/").ifEmpty { "/" }
                val q = u.rawQuery
                if (q.isNullOrEmpty()) p else "$p?$q"
            } catch (_: Exception) {
                null
            }
            if (pathAndQuery != null) {
                val quoted = JSONObject.quote(pathAndQuery)
                val js = """
                    (function() {
                      var t = $quoted;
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
                "HomeFrame:RemoteWake"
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
                        .put("app", "HomeFrame")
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
