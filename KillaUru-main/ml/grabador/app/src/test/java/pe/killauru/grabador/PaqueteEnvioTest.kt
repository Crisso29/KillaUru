package pe.killauru.grabador

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.util.zip.ZipFile

/** Una grabación se comprime en un solo .zip para mandarla por WhatsApp; al abrirlo sale la carpeta tal cual. AAA. */
class PaqueteEnvioTest {

    @get:Rule val tmp = TemporaryFolder()

    private fun grabacion() = tmp.newFolder("20261203-R01-C2").apply {
        resolve("meta.json").writeText("""{"grabacionId":"20261203-R01-C2"}""")
        resolve("acelerometro.csv").writeText("t_ns,x,y,z\n" + "1,0.1,0.2,9.7\n".repeat(5_000))
        resolve("marcas.csv").writeText("t_ns,origen\n5,copiloto\n")
    }

    @Test
    fun `el zip trae la carpeta con todos sus archivos y el mismo contenido`() {
        // Arrange
        val carpeta = grabacion()
        // Act
        val zip = PaqueteEnvio.empaquetar(carpeta, tmp.newFolder("envios"))
        // Assert
        ZipFile(zip).use { archivo ->
            val nombres = archivo.entries().toList().map { it.name }.sorted()
            assertEquals(listOf("20261203-R01-C2/acelerometro.csv", "20261203-R01-C2/marcas.csv",
                "20261203-R01-C2/meta.json"), nombres)
            val marcas = archivo.getInputStream(archivo.getEntry("20261203-R01-C2/marcas.csv")).reader().readText()
            assertEquals("t_ns,origen\n5,copiloto\n", marcas)
        }
    }

    @Test
    fun `el zip se llama como la grabacion y pesa menos que los CSV`() {
        // Arrange
        val carpeta = grabacion()
        val pesoCsv = carpeta.listFiles()!!.sumOf { it.length() }
        // Act
        val zip = PaqueteEnvio.empaquetar(carpeta, tmp.newFolder("envios"))
        // Assert
        assertEquals("20261203-R01-C2.zip", zip.name)
        assertTrue(zip.length() < pesoCsv / 3)
    }

    @Test
    fun `las grabaciones para enviar van de la mas nueva a la mas vieja y sin la que se esta grabando`() {
        // Arrange
        val raiz = tmp.newFolder("files")
        listOf("20261202-R01-C1", "20261203-R00-C1", "20261203-R01-C1", "20261203-R02-C1").forEach {
            raiz.resolve(it).mkdirs()
        }
        // Act
        val lista = PaqueteEnvio.grabaciones(raiz, grabandoAhora = "20261203-R02-C1")
        // Assert
        assertEquals(listOf("20261203-R01-C1", "20261203-R00-C1", "20261202-R01-C1"), lista.map { it.name })
    }
}
