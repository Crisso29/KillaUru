package pe.killauru.app.sesion.ui

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import pe.killauru.app.comun.ui.estiloDe
import pe.killauru.app.comun.ui.tema.KillaUruTema
import kotlin.test.assertEquals

/**
 * «Eliminar mi cuenta» en Cabina: la misma pantalla de hoy, con «Cancelar» en la letra de botón, igual que el botón
 * rojo. Patrón AAA; Robolectric.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class EliminarCuentaCabinaTest {
    @get:Rule val compose = createComposeRule()

    @Test fun `cancelar va en la letra de boton`() {
        // Arrange
        compose.setContent { KillaUruTema { EliminarCuentaPantalla(EliminarUiState(), {}, {}) } }
        // Act
        val cancelar = compose.estiloDe("Cancelar")
        // Assert
        assertEquals(18.sp, cancelar.fontSize)
        assertEquals(FontWeight(800), cancelar.fontWeight)
    }
}
