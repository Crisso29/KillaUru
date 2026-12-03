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
import pe.killauru.app.comun.ui.tema.Paleta
import kotlin.test.assertEquals

/**
 * «Recuperar contraseña» en Cabina: la misma pantalla de hoy. La explicación va en letra de fila y gris claro, y
 * «Enviar enlace» en la letra de botón. Patrón AAA; Robolectric.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class OlvideCabinaTest {
    @get:Rule val compose = createComposeRule()

    @Test fun `la explicacion va en letra de fila gris y enviar en letra de boton`() {
        // Arrange
        compose.setContent { KillaUruTema { OlvideContrasenaPantalla(OlvideUiState(), {}, {}) } }
        // Act
        val intro = compose.estiloDe("Escribe tu correo. Si tiene una cuenta verificada, te enviamos un enlace.")
        val enviar = compose.estiloDe("Enviar enlace")
        // Assert
        assertEquals(17.sp, intro.fontSize)
        assertEquals(Paleta.oscura.tinta2, intro.color)
        assertEquals(FontWeight(800), enviar.fontWeight)
    }
}
