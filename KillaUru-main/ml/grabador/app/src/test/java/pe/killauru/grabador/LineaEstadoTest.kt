package pe.killauru.grabador

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** La línea de estado de la pantalla: los avisos se ven unos segundos antes de que vuelva el estado normal. Patrón AAA. */
class LineaEstadoTest {

    @Test
    fun `sin avisos dice si graba y la velocidad`() {
        // Arrange
        val linea = LineaEstado()
        // Act
        val texto = linea.texto("20261203-R01-C1", 3.4f, ahoraMs = 0)
        // Assert
        assertEquals("● Grabando 20261203-R01-C1\nVelocidad GPS: 3 km/h", texto)
    }

    @Test
    fun `un aviso sigue a la vista 2 segundos despues (antes se borraba en menos de 1 s)`() {
        // Arrange
        val linea = LineaEstado()
        linea.avisar("Marca guardada.", ahoraMs = 10_000)
        // Act
        val texto = linea.texto("20261203-R01-C1", 0f, ahoraMs = 12_000)
        // Assert
        assertTrue(texto.startsWith("Marca guardada.\n● Grabando"))
    }

    @Test
    fun `el aviso desaparece a los 3 segundos`() {
        // Arrange
        val linea = LineaEstado()
        linea.avisar("Detén el vehículo para terminar (GPS: 7 km/h).", ahoraMs = 10_000)
        // Act
        val texto = linea.texto(null, 0f, ahoraMs = 13_000)
        // Assert
        assertEquals("Detenido, listo para grabar\nVelocidad GPS: 0 km/h", texto)
    }
}
