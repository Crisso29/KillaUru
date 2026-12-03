package pe.killauru.app.sesion.ui

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import pe.killauru.app.comun.ui.tema.KillaUruTema
import pe.killauru.app.comun.ui.tema.Paleta
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/**
 * Bienvenida en Cabina (aprobada el 2026-12-02): la misma pantalla y el mismo logo de antes; solo cambian el color
 * (casi negro en vez del azul noche) y la letra. Patrón AAA; Robolectric.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class BienvenidaCabinaTest {
    @get:Rule val compose = createComposeRule()

    @Test fun `el cielo va del marco casi negro al tono de las tarjetas y el suelo es el marco`() {
        // Arrange
        val p = Paleta.oscura
        // Act
        val cielo = ColoresBienvenida.cielo
        val suelo = ColoresBienvenida.suelo
        // Assert
        assertEquals(listOf(p.marco, p.superficie), cielo)
        assertEquals(p.marco, suelo)
    }

    @Test fun `conserva el logo, el lema y el boton Empezar`() {
        // Arrange
        var empezo = false
        compose.setContent { KillaUruTema { BienvenidaPantalla(onComenzar = { empezo = true }) } }
        // Act
        compose.onNodeWithText("Empezar").performClick()
        // Assert
        compose.onNodeWithContentDescription("KillaUru: una luciérnaga con forma de marcador alumbra la vía entre montañas")
            .assertExists()
        compose.onNodeWithText("Baches avisados a tiempo.").assertExists()
        assertTrue(empezo)
    }
}
