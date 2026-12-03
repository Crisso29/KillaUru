package pe.killauru.grabador

import android.app.Activity
import android.content.Intent
import androidx.appcompat.app.AlertDialog
import androidx.core.content.FileProvider
import java.io.File

/**
 * «Enviar grabación»: el equipo elige un viaje, se comprime en un .zip ([PaqueteEnvio]) y se abre «Compartir» para
 * mandarlo por WhatsApp, Drive o correo. El Grabador no usa internet (R-001): lo manda la app que elija la persona.
 */
internal class EnvioGrabacion(private val actividad: Activity, private val avisar: (String) -> Unit) {

    fun elegir() {
        val raiz = actividad.getExternalFilesDir(null) ?: return
        val lista = PaqueteEnvio.grabaciones(raiz, ServicioGrabacion.carpetaActual)
        if (lista.isEmpty()) return avisar("Aún no hay grabaciones para enviar.")
        AlertDialog.Builder(actividad)
            .setTitle("¿Qué grabación envías?")
            .setItems(lista.map { it.name }.toTypedArray()) { _, i -> comprimirYEnviar(lista[i]) }
            .setNegativeButton("Cancelar", null)
            .show()
    }

    /** Comprimir un viaje de 2 h tarda unos segundos: se hace fuera de la pantalla y luego se abre «Compartir». */
    private fun comprimirYEnviar(carpeta: File) {
        avisar("Comprimiendo ${carpeta.name}…")
        val envios = File(actividad.cacheDir, "envios").apply { deleteRecursively() } // solo el último zip ocupa espacio
        Thread {
            val zip = PaqueteEnvio.empaquetar(carpeta, envios)
            actividad.runOnUiThread { compartir(zip) }
        }.start()
    }

    private fun compartir(zip: File) {
        val uri = FileProvider.getUriForFile(actividad, "${actividad.packageName}.archivos", zip)
        val envio = Intent(Intent.ACTION_SEND).setType("application/zip")
            .putExtra(Intent.EXTRA_STREAM, uri)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        actividad.startActivity(Intent.createChooser(envio, "Enviar ${zip.name}"))
        avisar("${zip.name}: %.1f MB".format(zip.length() / 1_000_000.0))
    }
}
