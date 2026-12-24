package hu.homeframe.kiosk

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
        val header = "HTTP/1.1 $code $reason\r\n" +
            "Content-Type: application/json; charset=utf-8\r\n" +
            "Content-Length: ${bytes.size}\r\n" +
            "Connection: close\r\n\r\n"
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
