package hu.homeframe.kiosk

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
