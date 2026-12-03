package pe.killauru.app.sesion.ui

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.UriHandler
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.test.core.app.ApplicationProvider
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import pe.killauru.app.R
import pe.killauru.app.sesion.dominio.CategoriaVehiculo
import pe.killauru.app.sesion.dominio.Rol
import pe.killauru.app.soporte.MapaInstaladoMemoria
import pe.killauru.app.soporte.PreferenciasMemoria
import pe.killauru.app.soporte.SesionMemoria
import pe.killauru.app.soporte.SesionesDePrueba
import java.time.Instant
import kotlin.test.assertEquals

/**
 * T028 · FR-005, FR-007, FR-004 y prototipo «Ajustes»: la pantalla real con su ViewModel real y las preferencias en
 * memoria. «Solo ver el mapa» apaga la detección sin tocar la categoría (al apagarlo, el Liviano vuelve a detectar);
 * cada fila muestra lo guardado. Los interruptores cambian tocando toda la fila, no solo el control (como en el primer
 * uso y en «Mapa sin conexión»). Patrón AAA.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class AjustesUiTest {
    @get:Rule val compose = createComposeRule()

    private val prefs = PreferenciasMemoria().apply {
        categoria = CategoriaVehiculo.LIVIANO
        terminosVersion = "1.2"
        terminosAceptadoUtc = Instant.parse("2026-10-14T15:00:00Z").toEpochMilli()
    }
    private val abiertos = mutableListOf<String>()
    private var acciones = mutableListOf<String>()

    // El ViewModel se crea una sola vez, fuera de la composición: dentro, cada recomposición haría uno nuevo y
    // perdería el estado (lint ViewModelConstructorInComposable).
    private fun mostrar(sesion: SesionMemoria = SesionMemoria(), mapa: MapaInstaladoMemoria = MapaInstaladoMemoria.version1()) {
        val viewModel = AjustesViewModel(prefs, sesion, mapa) { "0.0.1-ci" }
        val navegador = object : UriHandler {
            override fun openUri(uri: String) { abiertos += uri }
        }
        compose.setContent {
            CompositionLocalProvider(LocalUriHandler provides navegador) {
                AjustesPantalla(
                    onVerTerminos = { acciones += "terminos" },
                    cuenta = AccionesCuenta(verPerfil = { acciones += "perfil" }, crear = { acciones += "crear" },
                        iniciarSesion = { acciones += "iniciar" }),
                    viewModel = viewModel,
                )
            }
        }
    }

    private fun pulsar(texto: String) = compose.onNodeWithText(texto).performScrollTo().performClick()

    @Test
    fun `solo ver el mapa apaga la deteccion sin cambiar la categoria`() {
        // Arrange
        mostrar()

        // Act
        pulsar("Solo ver el mapa")
        compose.waitForIdle()

        // Assert: se guarda el interruptor y el vehículo sigue siendo Liviano (en pantalla y en el celular).
        assertEquals(true, prefs.soloVerMapa)
        assertEquals(CategoriaVehiculo.LIVIANO, prefs.categoria)
        compose.onNodeWithText("Liviano").assertExists()
    }

    @Test
    fun `cada fila muestra lo guardado en el celular`() {
        // Arrange + Act
        mostrar()

        // Assert
        compose.onNodeWithText("Liviano").performScrollTo()
        compose.onNodeWithText("v0.0.1-ci").performScrollTo()
        compose.onNodeWithText("Descargado · versión 1 · 2,4 MB").performScrollTo()
        compose.onNodeWithText("Aceptaste la v1.2 el 14 oct 2026").performScrollTo()
    }

    @Test
    fun `el corredor se ve descargado aunque se haya borrado la nota de la version`() {
        // Arrange — la nota «mapa.version» se borra al limpiar la sesión; los archivos del mapa siguen (2026-11-30)
        prefs.mapaVersion = null

        // Act
        mostrar(mapa = MapaInstaladoMemoria.version1())

        // Assert
        compose.onNodeWithText("Descargado · versión 1 · 2,4 MB").performScrollTo()
    }

    @Test
    fun `sin mapa en el celular el corredor dice que aun no se descargo`() {
        // Arrange y Act
        mostrar(mapa = MapaInstaladoMemoria())

        // Assert
        compose.onNodeWithText("Aún no descargado").performScrollTo()
    }

    @Test
    fun `el modelo muestra la version que usa la deteccion aunque nunca se haya actualizado`() {
        // Arrange — sin modelo descargado, la detección usa el que viene en la app
        prefs.modeloVersion = null

        // Act
        mostrar()

        // Assert
        compose.onNodeWithText("v0.0.1-ci").performScrollTo()
    }

    @Test
    fun `cambiar de vehiculo en ajustes lo guarda en el celular`() {
        // Arrange
        mostrar()

        // Act
        pulsar("Mi vehículo")
        pulsar("Pesado")
        compose.waitForIdle()

        // Assert
        assertEquals(CategoriaVehiculo.PESADO, prefs.categoria)
        compose.onNodeWithText("Pesado").assertExists()
    }

    @Test
    fun `sin cuenta ofrece crear cuenta e iniciar sesion y con cuenta ofrece el perfil`() {
        // Arrange
        mostrar(SesionMemoria(SesionesDePrueba.de(Rol.ConductorRegistrado)))

        // Act
        pulsar("Mi perfil")
        pulsar("Términos y privacidad")

        // Assert
        assertEquals(listOf("perfil", "terminos"), acciones)
        compose.onNodeWithText("Crear cuenta gratis").assertDoesNotExist()
    }

    @Test
    fun `estado del servicio abre la pagina de estado en el navegador`() {
        // Arrange
        mostrar()
        val url = ApplicationProvider.getApplicationContext<android.content.Context>().getString(R.string.url_estado_servicio)

        // Act
        pulsar("Estado del servicio")

        // Assert
        assertEquals(listOf(url), abiertos)
        compose.onNodeWithText("Crear cuenta gratis").assertExists()
        compose.onNodeWithText("Iniciar sesión").assertExists()
    }

    @Test
    fun `estado del servicio es la pagina publica de UptimeRobot`() {
        // Arrange y Act — RS-03: página gratuita de UptimeRobot, sin dominio propio (estado.killauru.pe no existe)
        val url = ApplicationProvider.getApplicationContext<android.content.Context>().getString(R.string.url_estado_servicio)

        // Assert
        assertEquals("https://stats.uptimerobot.com/SjyKJgGiTh", url)
    }

    @Test
    fun `usar datos moviles se guarda y queda encendido`() {
        // Arrange
        mostrar()

        // Act
        pulsar("Usar datos móviles")
        compose.waitForIdle()

        // Assert
        assertEquals(true, prefs.usarDatosMoviles)
    }
}
