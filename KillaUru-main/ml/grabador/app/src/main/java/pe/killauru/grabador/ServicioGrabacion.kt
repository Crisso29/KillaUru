package pe.killauru.grabador

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import android.os.SystemClock
import java.io.File

/**
 * T018 / FR-001, FR-003, RF-01 — servicio en primer plano que graba sensores, GPS y marcas en
 * `<AAAAMMDD>-<recorrido>-<celular>/` con su `meta.json`. Mantiene la CPU despierta para que, con la pantalla apagada,
 * no se pierdan muestras (los huecos > 200 ms dejan la grabación `NoApta`). Arranca y para con el vehículo detenido
 * (FR-002, ver [MainActivity]); «Marca» llega como otra orden mientras graba (R-003).
 */
internal class ServicioGrabacion : Service() {

    private var sensores: SensoresGrabacion? = null
    private var gps: GpsGrabacion? = null
    private var escritores: List<EscritorCsv> = emptyList()
    private var marcas: EscritorCsv? = null
    private var despierto: PowerManager.WakeLock? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACCION_INICIAR -> iniciar(intent)
            ACCION_MARCA -> marcas?.escribirMarca(SystemClock.elapsedRealtimeNanos(),
                intent.getStringExtra(EXTRA_ORIGEN) ?: "copiloto") // o «prueba-<paso>» en la prueba guiada
            else -> if (carpetaActual == null) stopSelf() // reinicio del sistema sin datos: no abrir otra carpeta
        }
        return START_NOT_STICKY
    }

    private fun iniciar(intent: Intent) {
        if (carpetaActual != null) return
        val id = intent.getStringExtra(EXTRA_ID) ?: return stopSelf()
        iniciarNotificacion(id)
        val carpeta = File(getExternalFilesDir(null), id).apply { mkdirs() }
        File(carpeta, "meta.json").writeText(intent.getStringExtra(EXTRA_META).orEmpty())
        val acelerometro = EscritorCsv(File(carpeta, "acelerometro.csv"), EscritorCsv.Tipo.ACELEROMETRO)
        val giroscopio = EscritorCsv(File(carpeta, "giroscopio.csv"), EscritorCsv.Tipo.GIROSCOPIO)
        val posiciones = EscritorCsv(File(carpeta, "gps.csv"), EscritorCsv.Tipo.GPS)
        marcas = EscritorCsv(File(carpeta, "marcas.csv"), EscritorCsv.Tipo.MARCAS)
        escritores = listOf(acelerometro, giroscopio, posiciones, marcas!!)
        despierto = (getSystemService(Context.POWER_SERVICE) as PowerManager)
            .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "KillaUruGrabador:grabando").apply { acquire() }
        sensores = SensoresGrabacion(this,
            onAccel = { t, x, y, z -> acelerometro.escribir(t, floatArrayOf(x, y, z)) },
            onGiro = { t, x, y, z -> giroscopio.escribir(t, floatArrayOf(x, y, z)) },
        ).also { it.iniciar() }
        gps = GpsGrabacion(this) { t, utc, lat, lon, prec, vel, rumbo -> posiciones.escribirGps(t, utc, lat, lon, prec, vel, rumbo) }
            .also { it.iniciar() }
        carpetaActual = id
    }

    override fun onDestroy() {
        sensores?.detener()
        gps?.detener()
        escritores.forEach { it.close() }
        despierto?.takeIf { it.isHeld }?.release()
        carpetaActual = null
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun iniciarNotificacion(id: String) {
        val canal = NotificationChannel("grabacion", "Grabación activa", NotificationManager.IMPORTANCE_LOW)
        (getSystemService(NOTIFICATION_SERVICE) as NotificationManager).createNotificationChannel(canal)
        val notif = Notification.Builder(this, "grabacion")
            .setContentTitle("KillaUru Grabador")
            .setContentText("Grabando $id")
            .setSmallIcon(android.R.drawable.ic_media_play)
            .setOngoing(true)
            .build()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(1, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION)
        } else {
            startForeground(1, notif)
        }
    }

    companion object {
        const val ACCION_INICIAR = "pe.killauru.grabador.INICIAR"
        const val ACCION_MARCA = "pe.killauru.grabador.MARCA"
        const val EXTRA_ID = "grabacionId"
        const val EXTRA_META = "meta"
        const val EXTRA_ORIGEN = "origen"

        /** Carpeta que se está grabando, o null si no graba; la pantalla la muestra. */
        @Volatile var carpetaActual: String? = null
            private set
    }
}
