package pe.killauru.app.mapa.ui

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.setMain
import org.junit.After
import org.junit.Before
import org.junit.Test
import pe.killauru.app.comun.dominio.Reloj
import pe.killauru.app.corredor.dominio.FuenteCorredor
import pe.killauru.app.mapa.dominio.CamaraMapa
import pe.killauru.app.mapa.dominio.DescargaMapa
import pe.killauru.app.mapa.dominio.EstadoDescarga
import pe.killauru.app.mapa.dominio.FuenteEstiloMapa
import pe.killauru.app.mapa.dominio.FuenteZonaDemo
import pe.killauru.app.mapa.dominio.RepositorioAnomaliasMemoria
import pe.killauru.app.mapa.dominio.VistaInicial
import java.time.Duration
import java.time.Instant
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

/**
 * T132, T133 · FR-079, FR-080: el ViewModel sobrevive al giro del celular, así que ahí se recuerda dónde miraba el
 * mapa y si seguía al conductor. Patrón AAA.
 */
@OptIn(ExperimentalCoroutinesApi::class)
class VistaMapaViewModelTest {

    private val reloj = object : Reloj {
        override fun ahoraConfiable(): Instant = Instant.EPOCH
        override fun monotonico() = Duration.ZERO
        override suspend fun anclarGps(utc: Instant, elapsed: Duration) = Unit
        override suspend fun anclarServidor(utc: Instant) = Unit
    }

    private val descarga = object : DescargaMapa {
        override val estado = MutableStateFlow<EstadoDescarga>(EstadoDescarga.SinEmpezar)
        override fun programar(usarDatosMoviles: Boolean, reemplazar: Boolean) = Unit
    }

    private fun viewModel() = MapaViewModel(
        RepositorioAnomaliasMemoria(), reloj,
        object : FuenteEstiloMapa { override suspend fun estilo(): String? = null },
        object : FuenteCorredor { override suspend fun corredor() = null },
        descarga,
        object : FuenteZonaDemo { override suspend fun zona() = null },
    )

    @Before fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @After fun tearDown() = Dispatchers.resetMain()

    @Test fun `al abrir sigue al conductor`() {
        // Arrange + Act
        val vm = viewModel()

        // Assert
        assertTrue(vm.siguiendo.value)
        assertEquals(VistaInicial(camara = null, seguir = true), vm.vistaInicial(hayPermiso = true))
    }

    @Test fun `si el usuario mueve el mapa deja de seguir y al girar vuelve a esa vista`() {
        // Arrange
        val vm = viewModel()
        val dondeMiraba = CamaraMapa(lat = -13.2, lon = -74.3, zoom = 15.0, rumbo = 0.0)

        // Act: movió el mapa con el dedo; el celular gira y el mapa se vuelve a dibujar.
        vm.dejarDeSeguir()
        vm.recordarCamara(dondeMiraba)
        val inicio = vm.vistaInicial(hayPermiso = true)

        // Assert
        assertFalse(vm.siguiendo.value)
        assertEquals(VistaInicial(camara = dondeMiraba, seguir = false), inicio)
    }

    @Test fun `el botón Mi ubicación vuelve a seguir`() {
        // Arrange
        val vm = viewModel()
        vm.dejarDeSeguir()

        // Act
        vm.seguirme()

        // Assert
        assertTrue(vm.siguiendo.value)
    }
}
