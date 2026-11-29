package pe.killauru.app.mapa.ui

import androidx.compose.ui.test.assertIsDisplayed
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
import pe.killauru.app.actualizador.ui.PantallaDescargaUi
import pe.killauru.app.mapa.dominio.EstadoDescarga
import kotlin.test.assertEquals

/**
 * T132, T133 · FR-079, FR-080: con el celular acostado (pantalla baja, 360 dp de alto) todo lo de la pestaña Mapa
 * sigue a la vista o se alcanza deslizando; y el botón «Mi ubicación» aparece solo cuando hace falta. Patrón AAA.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33], qualifiers = "w800dp-h360dp-land")
class MapaHorizontalUiTest {

    @get:Rule val composeTestRule = createComposeRule()

    @Test fun `en horizontal se alcanzan los dos botones de descarga`() {
        // Arrange
        composeTestRule.setContent {
            SinMapaPantalla(PantallaDescargaUi(EstadoDescarga.EsperandoWifi(2_362_855)), {}, {})
        }

        // Act
        val moviles = composeTestRule.onNodeWithText("Usar datos móviles").performScrollTo()

        // Assert
        moviles.assertIsDisplayed()
        composeTestRule.onNodeWithText("Descargar ahora").performScrollTo().assertIsDisplayed()
    }

    @Test fun `en horizontal el detalle muestra su botón Volver`() {
        // Arrange + Act
        composeTestRule.setContent { DetallePantalla(anomaliaId = "a1b2") }

        // Assert
        composeTestRule.onNodeWithText("Volver").assertIsDisplayed()
    }

    @Test fun `si el mapa no te sigue aparece Mi ubicación y tocarlo vuelve a seguir`() {
        // Arrange
        var toques = 0
        composeTestRule.setContent { BotonMiUbicacion(visible = true, alTocar = { toques++ }) }

        // Act
        composeTestRule.onNodeWithContentDescription("Mi ubicación").performClick()

        // Assert
        assertEquals(1, toques)
    }

    @Test fun `mientras te sigue el botón no estorba`() {
        // Arrange + Act
        composeTestRule.setContent { BotonMiUbicacion(visible = false, alTocar = {}) }

        // Assert
        composeTestRule.onNodeWithContentDescription("Mi ubicación").assertDoesNotExist()
    }
}
