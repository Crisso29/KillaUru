package pe.killauru.grabador

import android.Manifest
import android.app.ActivityManager
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.text.InputType
import android.view.Gravity
import android.widget.ArrayAdapter
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.Spinner
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import com.google.android.material.button.MaterialButton
import java.io.File
import java.time.LocalDate
import kotlin.math.roundToInt

/**
 * T019 / FR-002, FR-004 — pantalla del grabador: el equipo llena recorrido, celular, soporte y sentido; «Iniciar» y
 * «Detener» solo funcionan con el vehículo detenido; «Marca» es grande para el copiloto (R-003).
 */
internal class MainActivity : AppCompatActivity() {

    private val campos = mutableMapOf<String, EditText>()
    private lateinit var soporte: Spinner
    private lateinit var sentido: Spinner
    private lateinit var estado: TextView
    private lateinit var marca: MaterialButton
    private var velocidadKmh = 0f
    private val linea = LineaEstado()
    private val envio = EnvioGrabacion(this) { avisar(it) }
    private var gps: GpsGrabacion? = null
    private val reloj = Handler(Looper.getMainLooper())
    private val refrescar = object : Runnable {
        override fun run() { mostrarEstado(); reloj.postDelayed(this, 1_000) }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(ScrollView(this).apply { addView(contenido()) })
        pedirPermisos()
    }

    // onResume/onPause: también corre al volver del diálogo de permisos.
    override fun onResume() {
        super.onResume()
        if (tienePermisoUbicacion()) {
            gps = GpsGrabacion(this) { velocidadKmh = it.velocidadMs * 3.6f }.also { it.iniciar() }
        }
        reloj.post(refrescar)
    }

    override fun onPause() {
        gps?.detener()
        gps = null
        velocidadKmh = 0f // al volver no se usa una velocidad vieja: la próxima lectura del GPS la pone al día
        reloj.removeCallbacks(refrescar)
        super.onPause()
    }

    private fun contenido() = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        setPadding(48, 96, 48, 48)
        addView(texto("KillaUru Grabador", 30f))
        addView(texto("Solo para el equipo. Inicia y detén con el vehículo detenido.", 15f))
        addView(texto(RequisitosSensores.deEsteCelular(context).texto(), 15f)) // ¿sirve para el dataset?
        estado = texto("", 17f).also { addView(it) }
        campo("recorrido", "Recorrido (R01, R02…)", "R01")
        campo("celular", "Celular (C1, C2, C3)", "C1")
        campo("vehiculo", "Vehículo (V1…)", "V1")
        soporte = lista("Soporte", FormularioGrabacion.SOPORTES)
        campo("posicion", "Posición del soporte", "centro-tablero")
        sentido = lista("Sentido", listOf("Ayacucho → Vinchos", "Vinchos → Ayacucho"))
        campo("anio", "Año de lanzamiento del celular", "2024", numerico = true)
        addView(boton("Iniciar grabación") { iniciar() })
        addView(boton("Detener grabación") { detener() })
        addView(boton("Prueba del instrumento (3½ min)") { probarInstrumento() })
        addView(boton("Enviar grabación (WhatsApp)") { envio.elegir() })
        marca = boton("MARCA") { marcar() }.apply { minimumHeight = 360; textSize = 32f }
        addView(marca)
    }

    private fun LinearLayout.campo(clave: String, etiqueta: String, valor: String, numerico: Boolean = false) {
        addView(texto(etiqueta, 14f))
        addView(EditText(context).apply {
            setText(valor)
            if (numerico) inputType = InputType.TYPE_CLASS_NUMBER
        }.also { campos[clave] = it })
    }

    private fun LinearLayout.lista(etiqueta: String, opciones: List<String>): Spinner {
        addView(texto(etiqueta, 14f))
        return Spinner(context).apply {
            adapter = ArrayAdapter(context, android.R.layout.simple_spinner_dropdown_item, opciones)
        }.also { addView(it) }
    }

    private fun texto(valor: String, tamano: Float) = TextView(this).apply {
        text = valor
        textSize = tamano
        setTextColor(ContextCompat.getColor(context, R.color.tinta))
        setPadding(0, 24, 0, 8)
    }

    private fun boton(texto: String, alPulsar: () -> Unit) = MaterialButton(this).apply {
        text = texto
        textSize = 18f
        gravity = Gravity.CENTER
        setOnClickListener { alPulsar() }
    }

    private fun formulario() = FormularioGrabacion(
        recorrido = valor("recorrido"), celular = valor("celular"), vehiculo = valor("vehiculo"),
        soporteTipo = soporte.selectedItem.toString(), soportePosicion = valor("posicion"),
        sentido = FormularioGrabacion.SENTIDOS[sentido.selectedItemPosition],
        anioLanzamiento = valor("anio").toIntOrNull() ?: 0,
    )

    private fun valor(clave: String) = campos.getValue(clave).text.toString().trim()

    private fun iniciar() {
        if (!VehiculoDetenido.sePuedeTocar(velocidadKmh)) return avisar("Detén el vehículo para iniciar (GPS: ${velocidadKmh.roundToInt()} km/h).")
        if (!tienePermisoUbicacion()) return pedirPermisos()
        val formulario = formulario()
        formulario.errores().firstOrNull()?.let { return avisar(it) }
        val id = carpetaLibre(formulario)
        ContextCompat.startForegroundService(this, Intent(this, ServicioGrabacion::class.java)
            .setAction(ServicioGrabacion.ACCION_INICIAR)
            .putExtra(ServicioGrabacion.EXTRA_ID, id)
            .putExtra(ServicioGrabacion.EXTRA_META, meta(formulario, id)))
    }

    /** La prueba del instrumento usa el celular y el soporte llenados, como recorrido R00. */
    private fun probarInstrumento() {
        if (!tienePermisoUbicacion()) return pedirPermisos()
        if (ServicioGrabacion.carpetaActual != null) return avisar("Detén la grabación antes de la prueba.")
        val prueba = formulario().paraPruebaDeInstrumento()
        prueba.errores().firstOrNull()?.let { return avisar(it) }
        val id = carpetaLibre(prueba)
        PruebaActivity.abrir(this, id, meta(prueba, id))
    }

    /** Nunca la carpeta de otra grabación del mismo día: la nueva sería `…-2` y no borra la anterior. */
    private fun carpetaLibre(formulario: FormularioGrabacion): String =
        formulario.grabacionId(LocalDate.now()) { File(getExternalFilesDir(null), it).exists() }

    private fun meta(formulario: FormularioGrabacion, id: String): String = formulario.metadatos(
        LocalDate.now(), aparato(), grabadorVersion = BuildConfig.VERSION_NAME,
        sensores = SensoresGrabacion.fichas(this), gpsProveedor = GpsGrabacion.proveedor(this), grabacionId = id,
    ).toJson()

    private fun detener() {
        if (!VehiculoDetenido.sePuedeTocar(velocidadKmh)) return avisar("Detén el vehículo para terminar (GPS: ${velocidadKmh.roundToInt()} km/h).")
        stopService(Intent(this, ServicioGrabacion::class.java))
    }

    private fun marcar() {
        startService(Intent(this, ServicioGrabacion::class.java).setAction(ServicioGrabacion.ACCION_MARCA))
        avisar("Marca guardada.")
    }

    private fun mostrarEstado() {
        val carpeta = ServicioGrabacion.carpetaActual
        estado.text = linea.texto(carpeta, velocidadKmh, SystemClock.elapsedRealtime())
        marca.isEnabled = carpeta != null
    }

    private fun avisar(mensaje: String) {
        linea.avisar(mensaje, SystemClock.elapsedRealtime())
        mostrarEstado()
    }

    private fun aparato(): Aparato {
        val memoria = ActivityManager.MemoryInfo().also { (getSystemService(ACTIVITY_SERVICE) as ActivityManager).getMemoryInfo(it) }
        val ramGb = (memoria.totalMem / 1_000_000_000.0).roundToInt()
        return Aparato("${Build.MANUFACTURER} ${Build.MODEL}", ramGb, Build.VERSION.RELEASE)
    }

    private fun tienePermisoUbicacion() =
        ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED

    private fun pedirPermisos() {
        val permisos = buildList {
            add(Manifest.permission.ACCESS_FINE_LOCATION)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) add(Manifest.permission.POST_NOTIFICATIONS)
        }
        requestPermissions(permisos.toTypedArray(), 1)
    }
}
