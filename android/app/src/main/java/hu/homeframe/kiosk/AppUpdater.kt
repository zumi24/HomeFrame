package hu.homeframe.kiosk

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
        return if (parts.size >= 2) "${parts[0]}/${parts[1]}" else ""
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
                val apiUrl = URL("https://api.github.com/repos/$repo/releases/latest")
                val conn = (apiUrl.openConnection() as HttpURLConnection).apply {
                    requestMethod = "GET"
                    connectTimeout = 10_000
                    readTimeout = 10_000
                    setRequestProperty("Accept", "application/vnd.github+json")
                    setRequestProperty("User-Agent", "HomeFrame-Android/${BuildConfig.VERSION_NAME}")
                }

                val code = conn.responseCode
                if (code == 404) {
                    conn.disconnect()
                    mainHandler.post {
                        onResult(
                            CheckResult.Error(
                                "Nem található publikus GitHub Release ennél a repónál ($repo). Ellenőrizd a repó nevét és hogy Public legyen!"
                            )
                        )
                    }
                    return@execute
                }
                if (code !in 200..299) {
                    conn.disconnect()
                    mainHandler.post {
                        onResult(CheckResult.Error("GitHub hiba (HTTP $code). Próbáld meg később."))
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
                var apkName = "HomeFrame-v$remoteVersion.apk"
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
                        onResult(CheckResult.Error("A legutóbbi kiadásban ($tag) nincs csatolt .apk fájl."))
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
                    onResult(CheckResult.Error("Hálózati hiba frissítés keresésekor: ${e.localizedMessage ?: "ismeretlen"}"))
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
                        .setMessage("A legfrissebb verzió (v${BuildConfig.VERSION_NAME}) már telepítve van (GitHub: v${result.latestVersion}).")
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
                    val noteText = if (rel.notes.isNotBlank()) "\n\n${rel.notes}" else ""
                    AlertDialog.Builder(context)
                        .setTitle("Új HomeFrame verzió: v${rel.versionName}")
                        .setMessage(
                            "Jelenlegi: v${BuildConfig.VERSION_NAME}\nÚj verzió: v${rel.versionName}$noteText\n\nLetöltöd és telepíted most?"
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
                    Uri.parse("package:${context.packageName}")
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
            text = "Letöltés: ${release.apkName} (0%)"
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
                        setRequestProperty("User-Agent", "HomeFrame-Android/${BuildConfig.VERSION_NAME}")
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
                    throw Exception("Letöltési hiba (HTTP $errCode)")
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
                                        statusText.text = "Letöltés: ${release.apkName} ($pct%)"
                                    }
                                }
                            }
                        }
                    }
                }
                finalConn.disconnect()

                val apkUri = FileProvider.getUriForFile(
                    context,
                    "${context.packageName}.fileprovider",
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
                        .setMessage("Nem sikerült letölteni a frissítést: ${e.localizedMessage ?: "ismeretlen hiba"}")
                        .setPositiveButton("Rendben", null)
                        .show()
                }
            }
        }
    }
}
