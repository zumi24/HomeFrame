package hu.homeframe.kiosk

import android.app.AlertDialog
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.view.Gravity
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast

object ManualDialog {
    fun show(context: Context) {
        val density = context.resources.displayMetrics.density
        fun dp(value: Int) = (value * density).toInt()

        val root = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#0B1220"))
            setPadding(dp(20), dp(20), dp(20), dp(20))
        }

        val header = TextView(context).apply {
            text = "HomeFrame Kézikönyv & Újdonságok"
            setTextColor(Color.WHITE)
            textSize = 20f
            setTypeface(typeface, Typeface.BOLD)
        }
        val subtitle = TextView(context).apply {
            text = "Aktuális verzió: v${BuildConfig.VERSION_NAME} (build ${BuildConfig.VERSION_CODE}) · Offline dokumentáció"
            setTextColor(Color.parseColor("#94A3B8"))
            textSize = 13f
            setPadding(0, dp(4), 0, dp(16))
        }
        root.addView(header)
        root.addView(subtitle)

        // 1. Verziótörténet szekció
        addSectionHeader(context, root, "Verziótörténet", ::dp)
        for (rel in AppManual.releaseNotes) {
            val card = createCard(context, ::dp)
            card.addView(TextView(context).apply {
                text = "${rel.version} · ${rel.date}"
                setTextColor(Color.parseColor("#38BDF8"))
                textSize = 15f
                setTypeface(typeface, Typeface.BOLD)
            })
            card.addView(TextView(context).apply {
                text = rel.summary
                setTextColor(Color.parseColor("#E2E8F0"))
                textSize = 13f
                setPadding(0, dp(4), 0, dp(8))
            })
            for (change in rel.changes) {
                card.addView(TextView(context).apply {
                    text = "• $change"
                    setTextColor(Color.parseColor("#CBD5E1"))
                    textSize = 13f
                    setPadding(0, dp(2), 0, dp(2))
                })
            }
            root.addView(card)
        }

        // 2. Kézikönyv szekciók
        for (section in AppManual.sections) {
            addSectionHeader(context, root, section.title, ::dp)
            root.addView(TextView(context).apply {
                text = section.intro
                setTextColor(Color.parseColor("#94A3B8"))
                textSize = 13f
                setPadding(0, 0, 0, dp(8))
            })
            val card = createCard(context, ::dp)
            section.items.forEachIndexed { idx, item ->
                card.addView(TextView(context).apply {
                    text = item.title
                    setTextColor(Color.WHITE)
                    textSize = 14f
                    setTypeface(typeface, Typeface.BOLD)
                    setPadding(0, if (idx == 0) 0 else dp(10), 0, dp(2))
                })
                card.addView(TextView(context).apply {
                    text = item.detail
                    setTextColor(Color.parseColor("#CBD5E1"))
                    textSize = 13f
                })
            }
            root.addView(card)
        }

        // 3. Home Assistant 20-80% Webhook YAML példa
        addSectionHeader(context, root, "Home Assistant 20%–80% akkuvédelem YAML", ::dp)
        val yamlCard = createCard(context, ::dp)
        yamlCard.addView(TextView(context).apply {
            text = AppManual.batteryAutomationYaml
            setTextColor(Color.parseColor("#BAE6FD"))
            textSize = 11.5f
            typeface = Typeface.MONOSPACE
        })
        val copyBtn = Button(context).apply {
            text = "YAML másolása vágólapra"
            setTextColor(Color.parseColor("#0B1220"))
            setBackgroundColor(Color.parseColor("#38BDF8"))
            setOnClickListener {
                val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                cm.setPrimaryClip(ClipData.newPlainText("HomeFrame YAML", AppManual.batteryAutomationYaml))
                Toast.makeText(context, "YAML vágólapra másolva", Toast.LENGTH_SHORT).show()
            }
        }
        yamlCard.addView(copyBtn, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { topMargin = dp(12) })
        root.addView(yamlCard)

        // 4. Home Assistant Csengő -> Kapu Kamera felugrás YAML példa
        addSectionHeader(context, root, "Home Assistant Csengő → Kapu Kamera YAML", ::dp)
        val doorbellCard = createCard(context, ::dp)
        doorbellCard.addView(TextView(context).apply {
            text = AppManual.doorbellAutomationYaml
            setTextColor(Color.parseColor("#BAE6FD"))
            textSize = 11.5f
            typeface = Typeface.MONOSPACE
        })
        val copyDoorbellBtn = Button(context).apply {
            text = "Csengő YAML másolása vágólapra"
            setTextColor(Color.parseColor("#0B1220"))
            setBackgroundColor(Color.parseColor("#38BDF8"))
            setOnClickListener {
                val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                cm.setPrimaryClip(ClipData.newPlainText("HomeFrame Csengő YAML", AppManual.doorbellAutomationYaml))
                Toast.makeText(context, "Csengő YAML vágólapra másolva", Toast.LENGTH_SHORT).show()
            }
        }
        doorbellCard.addView(copyDoorbellBtn, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { topMargin = dp(12) })
        root.addView(doorbellCard)

        val scroll = ScrollView(context).apply {
            addView(root)
        }

        val dialog = AlertDialog.Builder(context)
            .setView(scroll)
            .setPositiveButton("Bezárás", null)
            .create()

        dialog.show()
        dialog.window?.setLayout(
            (context.resources.displayMetrics.widthPixels * 0.90).toInt(),
            (context.resources.displayMetrics.heightPixels * 0.88).toInt()
        )
    }

    private fun addSectionHeader(
        context: Context,
        parent: LinearLayout,
        title: String,
        dp: (Int) -> Int
    ) {
        parent.addView(TextView(context).apply {
            text = title
            setTextColor(Color.WHITE)
            textSize = 16f
            setTypeface(typeface, Typeface.BOLD)
            setPadding(0, dp(16), 0, dp(6))
        })
    }

    private fun createCard(context: Context, dp: (Int) -> Int): LinearLayout {
        val bg = GradientDrawable().apply {
            setColor(Color.parseColor("#111827"))
            cornerRadius = dp(12).toFloat()
            setStroke(dp(1), Color.parseColor("#1E293B"))
        }
        return LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            background = bg
            setPadding(dp(16), dp(14), dp(16), dp(14))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply {
                bottomMargin = dp(10)
                gravity = Gravity.CENTER_HORIZONTAL
            }
        }
    }
}
