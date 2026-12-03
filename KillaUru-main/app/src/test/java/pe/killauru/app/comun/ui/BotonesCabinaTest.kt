package pe.killauru.app.comun.ui

import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.unit.dp
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import pe.killauru.app.comun.ui.tema.KillaUruTema

/** Cabina (ficha «B · Sistema»): botones de 60 dp, fáciles de tocar aunque el vehículo salte. Patrón AAA; Robolectric. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class BotonesCabinaTest {
    @get:Rule val compose = createComposeRule()

    @Test fun `el boton principal mide al menos 60 de alto`() {
        // Arrange + Act
        compose.setContent { KillaUruTema { BotonPrincipal("Empezar", {}) } }
        // Assert
        compose.onNodeWithText("Empezar").assertHeightIsAtLeast(60.dp)
    }

    @Test fun `el boton secundario mide al menos 60 de alto`() {
        // Arrange + Act
        compose.setContent { KillaUruTema { BotonSecundario("Seguir sin cuenta", {}) } }
        // Assert
        compose.onNodeWithText("Seguir sin cuenta").assertHeightIsAtLeast(60.dp)
    }
}
