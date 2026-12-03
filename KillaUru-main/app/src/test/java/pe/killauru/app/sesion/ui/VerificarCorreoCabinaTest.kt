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
 * «Revisa tu correo» en Cabina: la misma pantalla de hoy (y su sobre), con título grande y «Reenviar el correo» en la
 * letra de botón, como los demás enlaces. Patrón AAA; Robolectric.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class VerificarCorreoCabinaTest {
    @get:Rule val compose = createComposeRule()

    @Test fun `el titulo es grande y reenviar va en letra de boton`() {
        // Arrange
        compose.setContent { KillaUruTema { VerificarCorreoPantalla("a@b.pe", reenviado = false, {}, {}) } }
        // Act
        val titulo = compose.estiloDe("Revisa tu correo")
        val reenviar = compose.estiloDe("Reenviar el correo")
        // Assert
        assertEquals(34.sp, titulo.fontSize)
        assertEquals(18.sp, reenviar.fontSize)
        assertEquals(FontWeight(800), reenviar.fontWeight)
    }
}
