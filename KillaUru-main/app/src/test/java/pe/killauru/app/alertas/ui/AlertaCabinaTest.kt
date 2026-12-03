package pe.killauru.app.alertas.ui

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import pe.killauru.app.alertas.dominio.Alerta
import pe.killauru.app.comun.dominio.Coordenada
import pe.killauru.app.comun.ui.estiloDe
import pe.killauru.app.comun.ui.tema.KillaUruTema
import pe.killauru.app.deteccion.dominio.TipoAnomalia
import pe.killauru.app.mapa.dominio.AnomaliaLocal
import kotlin.test.assertEquals

/**
 * Alerta en Cabina: la misma pantalla de hoy, con el aviso en título grande, el detalle en letra de fila y
 * «Entendido» en letra de botón, para leerla de un vistazo al manejar. Patrón AAA; Robolectric.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class AlertaCabinaTest {
    @get:Rule val compose = createComposeRule()

    private val alerta = Alerta(
        AnomaliaLocal(
            id = "a1", tipo = TipoAnomalia.Bache, severidad = 2, persistente = false,
            coordenada = Coordenada(-13.52, -74.12), km = 10.0, venceUtc = null, ultimaDeteccionUtc = 0L, enDemo = true,
        ),
        distanciaM = 150.0, urgente = false,
    )

    @Test fun `el aviso va en titulo grande, el detalle en letra de fila y entendido en letra de boton`() {
        // Arrange
        compose.setContent { KillaUruTema { AlertaPantalla(alerta) } }
        // Act
        val titulo = compose.estiloDe("⚠ Anomalía próxima")
        val detalle = compose.estiloDe("Bache a 150 metros")
        val entendido = compose.estiloDe("Entendido")
        // Assert
        assertEquals(34.sp, titulo.fontSize)
        assertEquals(17.sp, detalle.fontSize)
        assertEquals(FontWeight(800), entendido.fontWeight)
    }
}
