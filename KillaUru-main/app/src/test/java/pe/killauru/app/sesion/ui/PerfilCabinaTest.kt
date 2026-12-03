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
 * Mi perfil en Cabina: la misma pantalla de hoy. El tema ya le da la letra y el color; aquí se prueba que los enlaces
 * usen la letra de botón entera (18 y 800), sin un grosor propio. Patrón AAA; Robolectric.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class PerfilCabinaTest {
    @get:Rule val compose = createComposeRule()

    @Test fun `eliminar mi cuenta usa la letra de los botones`() {
        // Arrange
        compose.setContent { KillaUruTema { PerfilPantalla(PerfilUiState(cargando = false, error = "Sin red."), {}, {}, {}) } }
        // Act
        val eliminar = compose.estiloDe("Eliminar mi cuenta")
        val reintentar = compose.estiloDe("Reintentar")
        // Assert
        assertEquals(18.sp, eliminar.fontSize)
        assertEquals(FontWeight(800), eliminar.fontWeight)
        assertEquals(FontWeight(800), reintentar.fontWeight)
    }
}
