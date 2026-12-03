package pe.killauru.app.historial.ui

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import pe.killauru.app.comun.ui.tema.KillaUruTema
import pe.killauru.app.sesion.dominio.Rol
import pe.killauru.app.soporte.RecorridosMemoria
import pe.killauru.app.soporte.SesionMemoria
import pe.killauru.app.soporte.SesionesDePrueba

/**
 * Error visto en el celular (2026-12-02): el conductor abre «Mis viajes» sin cuenta, inicia sesión en «Cuenta» y al
 * volver «Mis viajes» seguía diciendo «Crear cuenta gratis». La pestaña guarda su ViewModel, así que al volver a ella
 * debe releer la sesión (como ya hace «Cuenta»). Patrón AAA.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class HistorialSesionTest {
    @get:Rule val compose = createComposeRule()

    @Test fun `al volver a mis viajes despues de iniciar sesion ya no pide crear cuenta`() {
        // Arrange: «Mis viajes» abierto sin cuenta, con el mismo ViewModel que guarda la pestaña.
        val sesion = SesionMemoria()
        val viewModel = HistorialViewModel(RecorridosMemoria(), sesion)
        var enPestana by mutableStateOf(true)
        compose.setContent { KillaUruTema { if (enPestana) HistorialPantalla(viewModel = viewModel) } }
        compose.onNodeWithText("Crear cuenta gratis").assertExists()
        // Act: va a «Cuenta», inicia sesión y vuelve a «Mis viajes».
        enPestana = false
        compose.waitForIdle()
        sesion.actual = SesionesDePrueba.de(Rol.ConductorRegistrado)
        enPestana = true
        compose.waitForIdle()
        // Assert
        compose.onNodeWithText("Crear cuenta gratis").assertDoesNotExist()
    }
}
