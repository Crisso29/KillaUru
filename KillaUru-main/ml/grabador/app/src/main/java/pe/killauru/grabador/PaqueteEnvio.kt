package pe.killauru.grabador

import java.io.File
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

/**
 * Una grabación en un solo `.zip` para mandarla por WhatsApp (o Drive, o correo): los CSV se comprimen a menos de la
 * mitad y, al abrirlo, sale la carpeta `<grabacionId>/` tal como la lee `python -m killauru_ml ingerir`.
 */
internal object PaqueteEnvio {

    fun empaquetar(carpeta: File, destino: File): File {
        destino.mkdirs()
        val zip = File(destino, "${carpeta.name}.zip")
        ZipOutputStream(zip.outputStream().buffered()).use { salida ->
            carpeta.listFiles().orEmpty().filter { it.isFile }.sortedBy { it.name }.forEach { archivo ->
                salida.putNextEntry(ZipEntry("${carpeta.name}/${archivo.name}"))
                archivo.inputStream().use { it.copyTo(salida) }
                salida.closeEntry()
            }
        }
        return zip
    }

    /** Las grabaciones guardadas, de la más nueva a la más vieja; la que se está grabando no se puede enviar aún. */
    fun grabaciones(raiz: File, grabandoAhora: String?): List<File> =
        raiz.listFiles().orEmpty().filter { it.isDirectory && it.name != grabandoAhora }.sortedByDescending { it.name }
}
