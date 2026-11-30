package pe.killauru.app.sesion.ui

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import pe.killauru.app.sesion.dominio.TextosLegales
import pe.killauru.app.soporte.PreferenciasMemoria
import java.time.Instant
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/**
 * FR-007 (2026-11-30): desde Ajustes, «Términos y privacidad» vuelve a mostrar lo que el conductor aceptó y cuándo.
 * Es solo lectura: ya no hay casillas ni «Acepto y continúo». Patrón AAA.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class TerminosAceptadosUiTest {
    @get:Rule val compose = createComposeRule()

    private val textos = TextosLegales("1.2", "1.2", "KillaUru es una **ayuda**, no una garantía.", "**Qué enviamos:** tipo de bache.")
    private val prefs = PreferenciasMemoria().apply {
        terminosVersion = "1.2"
        terminosAceptadoUtc = Instant.parse("2026-11-30T15:00:00Z").toEpochMilli()
    }

    @Test
    fun `muestra los terminos, el aviso de privacidad y cuando se aceptaron`() {
        // Arrange
        val viewModel = TerminosAceptadosViewModel(prefs, textos)

        // Act
        compose.setContent { TerminosAceptadosRuta(alVolver = {}, viewModel = viewModel) }

        // Assert
        compose.onNodeWithText("Términos de uso").assertExists()
        compose.onNodeWithText("Aviso de privacidad").assertExists()
        compose.onNodeWithText("KillaUru es una ayuda, no una garantía.").assertExists()
        compose.onNodeWithText("Aceptaste la v1.2 el 30 nov 2026").performScrollTo()
        compose.onNodeWithText("Acepto y continúo").assertDoesNotExist()
    }

    @Test
    fun `volver regresa a ajustes`() {
        // Arrange
        var volvio = false
        compose.setContent { TerminosAceptadosRuta(alVolver = { volvio = true }, viewModel = TerminosAceptadosViewModel(prefs, textos)) }

        // Act
        compose.onNodeWithContentDescription("Volver").performClick()

        // Assert
        assertTrue(volvio)
    }

    @Test
    fun `el texto de aceptacion es el mismo que muestra ajustes`() {
        // Arrange y Act
        val viewModel = TerminosAceptadosViewModel(prefs, textos)
        compose.waitForIdle()

        // Assert
        assertEquals("Aceptaste la v1.2 el 30 nov 2026", viewModel.aceptacion.value)
    }
}
