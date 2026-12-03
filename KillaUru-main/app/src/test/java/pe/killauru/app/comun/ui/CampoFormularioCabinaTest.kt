package pe.killauru.app.comun.ui

import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import pe.killauru.app.comun.ui.tema.KillaUruTema
import kotlin.test.assertEquals

/** Campos en Cabina (Iniciar sesión, Registro…): altos y con letra grande, fáciles de tocar. Patrón AAA; Robolectric. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class CampoFormularioCabinaTest {
    @get:Rule val compose = createComposeRule()

    private fun mostrar() = compose.setContent {
        KillaUruTema { CampoFormulario("Correo", "ana@correo.pe", {}, TipoCampo.CORREO) }
    }

    @Test fun `el campo mide al menos 60 de alto`() {
        // Arrange + Act
        mostrar()
        // Assert
        compose.onNodeWithContentDescription("Correo").assertHeightIsAtLeast(60.dp)
    }

    @Test fun `lo que escribes se lee en 17`() {
        // Arrange
        mostrar()
        // Act
        val estilo = compose.estiloDe("ana@correo.pe")
        // Assert
        assertEquals(17.sp, estilo.fontSize)
    }
}
