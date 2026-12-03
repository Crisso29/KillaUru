package pe.killauru.app.sesion.ui

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import pe.killauru.app.comun.ui.tema.KillaUruTema
import pe.killauru.app.sesion.dominio.Rol
import pe.killauru.app.soporte.MapaInstaladoMemoria
import pe.killauru.app.soporte.PreferenciasMemoria
import pe.killauru.app.soporte.SesionMemoria
import pe.killauru.app.soporte.SesionesDePrueba
import kotlin.test.assertEquals

/**
 * Pestaña «Cuenta» (lienzo «B · Cuenta», FR-060, FR-068, FR-069): junta Ajustes y la entrada a Mi perfil. Arriba, tu
 * cuenta (o la invitación a crearla); debajo, los mismos ajustes de antes; al final, «Cerrar sesión». Patrón AAA.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class CuentaPestanaTest {
    @get:Rule val compose = createComposeRule()

    private val acciones = mutableListOf<String>()

    private fun mostrar(sesion: SesionMemoria = SesionMemoria()) {
        val viewModel = AjustesViewModel(PreferenciasMemoria(), sesion, MapaInstaladoMemoria.version1()) { "0.0.1-ci" }
        val cuenta = AccionesCuenta(
            verPerfil = { acciones += "perfil" }, crear = { acciones += "crear" },
            iniciarSesion = { acciones += "iniciar" }, cerrarSesion = { acciones += "cerrar" },
        )
        compose.setContent { KillaUruTema { AjustesPantalla(cuenta = cuenta, viewModel = viewModel) } }
    }

    private fun pulsar(texto: String) = compose.onNodeWithText(texto).performScrollTo().performClick()

    @Test fun `la pestana se llama cuenta`() {
        // Arrange + Act
        mostrar()
        // Assert
        compose.onNodeWithText("Cuenta").assertExists()
        compose.onNodeWithText("Ajustes").assertDoesNotExist()
    }

    @Test fun `sin cuenta arriba invita a crearla o a iniciar sesion`() {
        // Arrange
        mostrar()
        // Act
        compose.onNodeWithText("Estás usando KillaUru sin cuenta").assertExists()
        pulsar("Crear cuenta gratis")
        pulsar("Iniciar sesión")
        // Assert
        assertEquals(listOf("crear", "iniciar"), acciones)
        compose.onNodeWithText("Cerrar sesión").assertDoesNotExist()
    }

    @Test fun `con cuenta arriba lleva a mi perfil y al final deja cerrar sesion`() {
        // Arrange
        mostrar(SesionMemoria(SesionesDePrueba.de(Rol.ConductorRegistrado)))
        // Act
        pulsar("Mi perfil")
        pulsar("Cerrar sesión")
        // Assert
        assertEquals(listOf("perfil", "cerrar"), acciones)
        compose.onNodeWithText("Conductor registrado · Tu correo y tus datos").assertExists()
        compose.onNodeWithText("Crear cuenta gratis").assertDoesNotExist()
    }

    /** El primer uso nombra la pestaña con su nombre nuevo, para que el conductor la encuentre. */
    @Test fun `el primer uso manda a la pestana cuenta y no a ajustes`() {
        // Arrange + Act
        compose.setContent {
            KillaUruTema {
                androidx.compose.foundation.layout.Column {
                    TerminosPantalla("t", "p", version = "1.2", onAceptar = {})
                    VehiculoPantalla(onSeleccionar = {})
                }
            }
        }
        // Assert
        compose.onNodeWithText("actívalo luego en Cuenta.", substring = true).assertExists()
        compose.onNodeWithText("Puedes cambiarlo en Cuenta.", substring = true).assertExists()
    }
}
