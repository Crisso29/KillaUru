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
import pe.killauru.app.soporte.MapaInstaladoMemoria
import pe.killauru.app.soporte.PreferenciasMemoria
import pe.killauru.app.soporte.SesionMemoria
import kotlin.test.assertEquals

/** Ajustes en Cabina: la misma pantalla de hoy, con el título grande de Cabina. Patrón AAA; Robolectric. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class AjustesCabinaTest {
    @get:Rule val compose = createComposeRule()

    @Test fun `el titulo de la pantalla es grande como en Cabina`() {
        // Arrange
        val viewModel = AjustesViewModel(PreferenciasMemoria(), SesionMemoria(), MapaInstaladoMemoria.version1()) { "0.0.1-ci" }
        compose.setContent { KillaUruTema { AjustesPantalla(viewModel = viewModel) } }
        // Act
        val estilo = compose.estiloDe("Ajustes")
        // Assert
        assertEquals(34.sp, estilo.fontSize)
    }
}
