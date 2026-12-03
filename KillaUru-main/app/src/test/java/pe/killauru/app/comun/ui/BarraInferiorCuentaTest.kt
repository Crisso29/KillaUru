package pe.killauru.app.comun.ui

import org.junit.Test
import kotlin.test.assertEquals

/**
 * La pestaña «Cuenta» lleva el ícono de persona (el mismo de Mi perfil), no el engranaje de «Ajustes»: así se entiende
 * que ahí está tu cuenta. Las otras dos pestañas no cambian. Patrón AAA.
 */
class BarraInferiorCuentaTest {
    @Test fun `cuenta usa el icono de persona y las demas sus iconos de siempre`() {
        // Arrange + Act
        val iconos = PestanaBarra.entries.associate { it.texto to it.icono }
        // Assert
        assertEquals(mapOf("Mapa" to "map", "Mis viajes" to "hist", "Cuenta" to "user"), iconos)
    }
}
