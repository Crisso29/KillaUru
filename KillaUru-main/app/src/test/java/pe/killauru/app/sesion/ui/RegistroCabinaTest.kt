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
import pe.killauru.app.comun.ui.tema.Paleta
import kotlin.test.assertEquals

/**
 * Crear cuenta en Cabina: la misma pantalla de hoy. La explicación y el consentimiento van en letra de fila (17) y la
 * explicación en el gris claro del texto secundario, como en Términos. Patrón AAA; Robolectric.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class RegistroCabinaTest {
    @get:Rule val compose = createComposeRule()

    @Test fun `la explicacion y el consentimiento van en letra de fila`() {
        // Arrange
        compose.setContent { KillaUruTema { RegistroPantalla(RegistroUiState(), { _, _ -> }) } }
        // Act
        val intro = compose.estiloDe("Gratis. Solo tu correo, y nunca lo unimos con tus viajes ni con lo que detectas.")
        val consentimiento = compose.estiloDe("Acepto la política de privacidad y los términos de uso")
        // Assert
        assertEquals(17.sp, intro.fontSize)
        assertEquals(Paleta.oscura.tinta2, intro.color)
        assertEquals(17.sp, consentimiento.fontSize)
    }
}
