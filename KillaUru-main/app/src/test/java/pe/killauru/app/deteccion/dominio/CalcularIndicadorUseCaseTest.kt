package pe.killauru.app.deteccion.dominio

import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.runBlocking
import org.junit.Test
import kotlin.test.assertEquals

/** T043 / FR-016, R-032: 7 estados del indicador y «N por enviar». */
class CalcularIndicadorUseCaseTest {

    private class RepositorioFalso(private val pendientesN: Int = 0) : RepositorioEventos {
        override suspend fun guardar(evento: Evento) {}
        override fun pendientes(): Flow<List<Evento>> = flowOf(emptyList())
        override suspend fun contarPendientes() = pendientesN
        override suspend fun contarEnviando() = 0
        override suspend fun tomarLote(max: Int) = emptyList<Evento>()
        override suspend fun expirar(anteriorAUtcMs: Long) {}
        override suspend fun recuperarEnviando() {}
        override suspend fun aplicarEstados(cambios: Map<String, EstadoLocal>) {}
    }

    private fun entrada(
        servicioActivo: Boolean = true,
        tienePermiso: Boolean = true,
        tieneGps: Boolean = true,
        enAhorro: Boolean = false,
        soloVerMapa: Boolean = false,
        velocidadOk: Boolean = true,
    ) = CalcularIndicadorUseCase.Entrada(
        servicioActivo, tienePermiso, tieneGps, enAhorro, soloVerMapa, velocidadOk
    )

    @Test fun `sin servicio devuelve SinServicio`() = runBlocking {
        // Arrange
        val uc = CalcularIndicadorUseCase(RepositorioFalso())
        // Act
        val r = uc.calcular(entrada(servicioActivo = false))
        // Assert
        assertEquals(IndicadorEstado.SinServicio, r.indicador)
    }

    @Test fun `sin permiso devuelve SinPermiso`() = runBlocking {
        // Arrange
        val uc = CalcularIndicadorUseCase(RepositorioFalso())
        // Act
        val r = uc.calcular(entrada(tienePermiso = false))
        // Assert
        assertEquals(IndicadorEstado.SinPermiso, r.indicador)
    }

    @Test fun `ahorro de bateria devuelve ModoAhorro`() = runBlocking {
        // Arrange
        val uc = CalcularIndicadorUseCase(RepositorioFalso())
        // Act
        val r = uc.calcular(entrada(enAhorro = true))
        // Assert
        assertEquals(IndicadorEstado.ModoAhorro, r.indicador)
    }

    @Test fun `solo ver mapa devuelve SoloMapa`() = runBlocking {
        // Arrange
        val uc = CalcularIndicadorUseCase(RepositorioFalso())
        // Act
        val r = uc.calcular(entrada(soloVerMapa = true))
        // Assert
        assertEquals(IndicadorEstado.SoloMapa, r.indicador)
    }

    @Test fun `sin GPS devuelve SinGps`() = runBlocking {
        // Arrange
        val uc = CalcularIndicadorUseCase(RepositorioFalso())
        // Act
        val r = uc.calcular(entrada(tieneGps = false))
        // Assert
        assertEquals(IndicadorEstado.SinGps, r.indicador)
    }

    @Test fun `velocidad baja devuelve EnPausa`() = runBlocking {
        // Arrange
        val uc = CalcularIndicadorUseCase(RepositorioFalso())
        // Act
        val r = uc.calcular(entrada(velocidadOk = false))
        // Assert
        assertEquals(IndicadorEstado.EnPausa, r.indicador)
    }

    @Test fun `detectando con pendientes informa cuantos hay`() = runBlocking {
        // Arrange
        val uc = CalcularIndicadorUseCase(RepositorioFalso(pendientesN = 5))
        // Act
        val r = uc.calcular(entrada())
        // Assert
        assertEquals(IndicadorEstado.Detectando, r.indicador)
        assertEquals(5, r.pendientes)
    }
}
