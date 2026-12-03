package pe.killauru.app.comun.ui.tema

import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import org.junit.Test
import kotlin.test.assertEquals

/**
 * Letra de «Cabina» (ficha «B · Sistema» del lienzo de diseño): textos que se leen de un vistazo al manejar.
 * Filas en 17, botones en 18 bien gruesos y títulos en Overpass 900. Patrón AAA.
 */
class TipografiaCabinaTest {
    private val t = TipografiaKillaUru

    @Test fun `el texto de las filas mide 17`() {
        // Arrange + Act
        val tamano = t.bodyLarge.fontSize
        // Assert
        assertEquals(17.sp, tamano)
    }

    @Test fun `el texto de los botones mide 18 y va en 800`() {
        // Arrange + Act
        val boton = t.labelLarge
        // Assert
        assertEquals(18.sp, boton.fontSize)
        assertEquals(FontWeight(800), boton.fontWeight)
    }

    @Test fun `los titulos de pantalla van en Overpass 900`() {
        // Arrange + Act
        val titulo = t.headlineLarge
        // Assert
        assertEquals(FuenteTitulos, titulo.fontFamily)
        assertEquals(FontWeight(900), titulo.fontWeight)
    }
}
