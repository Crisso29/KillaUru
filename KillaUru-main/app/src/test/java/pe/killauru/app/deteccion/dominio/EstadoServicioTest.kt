package pe.killauru.app.deteccion.dominio

import org.junit.Test
import kotlin.test.assertEquals

/**
 * FR-016, R-032 — lo que dice la notificación de la detección sale de lo que pasa de verdad: antes decía «Sin GPS»
 * siempre, aunque la ubicación estuviera encendida y llegaran fixes. Patrón AAA.
 */
class EstadoServicioTest {

    private fun indicador(msDesdeFix: Long?, kmh: Float = 0f, soloVerMapa: Boolean = false) =
        EstadoServicio.indicador(msDesdeFix, kmh, tienePermiso = true, soloVerMapa = soloVerMapa)

    @Test fun `sin ningun fix todavia esta buscando gps`() {
        // Arrange + Act
        val estado = indicador(msDesdeFix = null)
        // Assert
        assertEquals(IndicadorEstado.SinGps, estado)
    }

    @Test fun `con un fix reciente y detenido esta en pausa`() {
        // Arrange + Act
        val estado = indicador(msDesdeFix = 2_000, kmh = 0f)
        // Assert
        assertEquals(IndicadorEstado.EnPausa, estado)
    }

    @Test fun `con un fix reciente y en marcha esta detectando`() {
        // Arrange + Act
        val estado = indicador(msDesdeFix = 2_000, kmh = 40f)
        // Assert
        assertEquals(IndicadorEstado.Detectando, estado)
    }

    @Test fun `si el ultimo fix es viejo se perdio el gps`() {
        // Arrange + Act: un túnel o bajo techo
        val estado = indicador(msDesdeFix = 20_000, kmh = 40f)
        // Assert
        assertEquals(IndicadorEstado.SinGps, estado)
    }

    @Test fun `con solo ver el mapa lo dice aunque haya gps`() {
        // Arrange + Act
        val estado = indicador(msDesdeFix = 2_000, kmh = 40f, soloVerMapa = true)
        // Assert
        assertEquals(IndicadorEstado.SoloMapa, estado)
    }
}
