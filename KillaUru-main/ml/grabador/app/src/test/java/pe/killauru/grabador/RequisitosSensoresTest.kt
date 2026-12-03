package pe.killauru.grabador

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** Al abrir, el Grabador dice si este celular cumple para grabar el dataset (protocolo/validacion-instrumento.md). AAA. */
class RequisitosSensoresTest {

    private fun sensor(retardoMinimoUs: Int = 2_500) = FichaSensor("chip", "marca", 0.002f, 78f, retardoMinimoUs)

    @Test
    fun `un celular con acelerometro, giroscopio y GPS a 50 Hz cumple`() {
        // Arrange
        val fichas = mapOf("acelerometro" to sensor(), "giroscopio" to sensor())
        // Act
        val revision = RequisitosSensores.revisar(fichas, tieneGps = true)
        // Assert
        assertTrue(revision.cumple)
        assertTrue(revision.requisitos.all { it.cumple })
    }

    @Test
    fun `sin giroscopio no cumple y lo dice (Galaxy A12)`() {
        // Arrange
        val fichas = mapOf("acelerometro" to sensor())
        // Act
        val revision = RequisitosSensores.revisar(fichas, tieneGps = true)
        // Assert
        assertFalse(revision.cumple)
        assertEquals(listOf("Giroscopio"), revision.requisitos.filterNot { it.cumple }.map { it.nombre })
    }

    @Test
    fun `un sensor que no llega a 50 Hz no cumple`() {
        // Arrange: el más rápido que da es cada 40 ms (25 Hz)
        val fichas = mapOf("acelerometro" to sensor(retardoMinimoUs = 40_000), "giroscopio" to sensor())
        // Act
        val revision = RequisitosSensores.revisar(fichas, tieneGps = true)
        // Assert
        assertEquals(listOf("Acelerómetro"), revision.requisitos.filterNot { it.cumple }.map { it.nombre })
    }

    @Test
    fun `sin GPS no cumple`() {
        // Arrange
        val fichas = mapOf("acelerometro" to sensor(), "giroscopio" to sensor())
        // Act
        val revision = RequisitosSensores.revisar(fichas, tieneGps = false)
        // Assert
        assertEquals(listOf("GPS"), revision.requisitos.filterNot { it.cumple }.map { it.nombre })
    }

    @Test
    fun `el texto dice que cumple y que no cumple, linea por linea`() {
        // Arrange
        val revision = RequisitosSensores.revisar(mapOf("acelerometro" to sensor()), tieneGps = true)
        // Act
        val texto = revision.texto()
        // Assert
        assertEquals(
            "Este celular NO CUMPLE para el dataset\n" +
                "✓ Acelerómetro: cumple (hasta 400 Hz)\n" +
                "✗ Giroscopio: no tiene\n" +
                "✓ GPS: cumple",
            texto,
        )
    }
}
