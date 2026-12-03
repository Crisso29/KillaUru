package pe.killauru.app.sesion.ui

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.unit.sp
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import pe.killauru.app.comun.ui.estiloDe
import pe.killauru.app.comun.ui.tema.KillaUruTema
import kotlin.test.assertEquals

/** Iniciar sesión en Cabina: la misma pantalla de hoy, con la letra de Cabina. Patrón AAA; Robolectric. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class LoginCabinaTest {
    @get:Rule val compose = createComposeRule()

    @Test fun `olvide mi contrasena usa la letra de los botones`() {
        // Arrange
        compose.setContent { KillaUruTema { LoginPantalla(LoginUiState(), { _, _ -> }, alOlvide = {}) } }
        // Act
        val estilo = compose.estiloDe("Olvidé mi contraseña")
        // Assert
        assertEquals(18.sp, estilo.fontSize)
    }
}
