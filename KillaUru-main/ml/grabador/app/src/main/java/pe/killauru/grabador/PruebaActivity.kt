package pe.killauru.grabador

import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.media.ToneGenerator
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.speech.tts.TextToSpeech
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import com.google.android.material.button.MaterialButton
import java.util.Locale

/**
 * Prueba del instrumento (ml/protocolo/validacion-instrumento.md): guía los 8 pasos de [PruebaGuiada] con la cuenta
 * regresiva en grande, una voz que dice cada paso mientras se acomoda (boca abajo o de canto no se ve la pantalla) y un
 * pitido al empezar y al terminar cada medición; la voz nunca habla mientras se mide. Graba como
 * cualquier recorrido, con la marca `prueba-<paso>` al empezar a medir, y se detiene sola al terminar.
 */
internal class PruebaActivity : AppCompatActivity() {

    private lateinit var paso: TextView
    private lateinit var cuenta: TextView
    private lateinit var empezar: MaterialButton
    private val reloj = Handler(Looper.getMainLooper())
    private val pitido = ToneGenerator(AudioManager.STREAM_NOTIFICATION, 80)
    private var voz: TextToSpeech? = null
    private var inicioMs = 0L
    private var ultimoMs = -1L
    private var faseAnterior: FasePrueba? = null
    private var enCurso = false
    private val tic = object : Runnable {
        override fun run() { avanzar(); if (enCurso) reloj.postDelayed(this, 200) }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        voz = TextToSpeech(this) { estado -> if (estado == TextToSpeech.SUCCESS) hablarEnCastellano() }
        setContentView(LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(48, 96, 48, 48)
            addView(texto("Prueba del instrumento", 28f))
            addView(texto("Celular sobre una mesa firme, al aire libre (para el GPS). Dura unos 3 minutos y medio. " +
                "Sube el volumen: una voz te dice cada paso. Con cada pitido empieza o termina una medición.", 16f))
            paso = texto("", 24f).also { addView(it) }
            cuenta = texto("", 72f).also { addView(it) }
            empezar = MaterialButton(context).apply { text = "Empezar"; textSize = 20f; setOnClickListener { iniciar() } }
            addView(empezar)
        })
    }

    private fun hablarEnCastellano() {
        val peru = voz?.setLanguage(Locale.forLanguageTag("es-PE")) ?: return
        if (peru < TextToSpeech.LANG_AVAILABLE) voz?.setLanguage(Locale.forLanguageTag("es"))
    }

    private fun decir(texto: String) {
        voz?.speak(texto, TextToSpeech.QUEUE_FLUSH, null, "prueba")
    }

    private fun texto(valor: String, tamano: Float) = TextView(this).apply {
        text = valor
        textSize = tamano
        setTextColor(ContextCompat.getColor(context, R.color.tinta))
        setPadding(0, 24, 0, 8)
    }

    private fun iniciar() {
        ContextCompat.startForegroundService(this, Intent(this, ServicioGrabacion::class.java)
            .setAction(ServicioGrabacion.ACCION_INICIAR).putExtras(intent))
        inicioMs = SystemClock.elapsedRealtime()
        enCurso = true
        empezar.isEnabled = false
        reloj.post(tic)
    }

    private fun avanzar() {
        val ahora = SystemClock.elapsedRealtime() - inicioMs
        PruebaGuiada.marcasEntre(ultimoMs, ahora).forEach { marcar(it) }
        ultimoMs = ahora
        val momento = PruebaGuiada.momento(ahora)
        if (momento.fase != faseAnterior) anunciar(momento)
        faseAnterior = momento.fase
        if (momento.fase == FasePrueba.TERMINADA) return terminar()
        val accion = if (momento.fase == FasePrueba.ACOMODAR) "Acomoda" else "Midiendo"
        paso.text = "$accion: ${momento.paso?.instruccion}"
        cuenta.text = momento.restanteS.toString()
    }

    /** Pitido en cada cambio; al acomodar, la voz dice el paso; al terminar, que ya se puede tomar el celular. */
    private fun anunciar(momento: MomentoPrueba) {
        pitido.startTone(ToneGenerator.TONE_PROP_BEEP, 150)
        when (momento.fase) {
            FasePrueba.ACOMODAR -> momento.paso?.let { decir(PruebaGuiada.vozAlAcomodar(it)) }
            FasePrueba.TERMINADA -> decir(PruebaGuiada.VOZ_FIN)
            FasePrueba.MEDIR -> Unit
        }
    }

    private fun marcar(origen: String) = startService(Intent(this, ServicioGrabacion::class.java)
        .setAction(ServicioGrabacion.ACCION_MARCA).putExtra(ServicioGrabacion.EXTRA_ORIGEN, origen))

    private fun terminar() {
        enCurso = false
        stopService(Intent(this, ServicioGrabacion::class.java))
        paso.text = "Listo. Pasa la carpeta ${intent.getStringExtra(ServicioGrabacion.EXTRA_ID)} a la computadora y " +
            "corre: python -m killauru_ml validar-instrumento <carpeta>"
        cuenta.text = "✓"
    }

    override fun onDestroy() {
        reloj.removeCallbacks(tic)
        if (enCurso) stopService(Intent(this, ServicioGrabacion::class.java)) // prueba incompleta: no sirve
        pitido.release()
        voz?.shutdown()
        super.onDestroy()
    }

    companion object {
        fun abrir(context: Context, grabacionId: String, meta: String) = context.startActivity(
            Intent(context, PruebaActivity::class.java)
                .putExtra(ServicioGrabacion.EXTRA_ID, grabacionId).putExtra(ServicioGrabacion.EXTRA_META, meta))
    }
}
