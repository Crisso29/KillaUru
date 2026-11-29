package pe.killauru.app.sincronizacion.dominio

import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.runTest
import pe.killauru.app.comun.datos.CargadorParametros
import pe.killauru.app.comun.dominio.Reloj
import pe.killauru.app.deteccion.dominio.EstadoLocal
import pe.killauru.app.deteccion.dominio.Evento
import pe.killauru.app.deteccion.dominio.RepositorioEventos
import pe.killauru.app.deteccion.dominio.TipoAnomalia
import java.io.File
import java.time.Duration
import java.time.Instant
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertNull

/**
 * DT-05 (2026-11-28) · FR-035, FR-036: si el servidor pide esperar, la app PARA de mandar los lotes que le quedan
 * y avisa cuánto esperar; mientras no pase ese tiempo, el envío periódico tampoco manda nada.
 * Antes seguía con todos los lotes (todos con 503) y volvía a probar a los 15 min.
 */
class SincronizarConReintentosTest {

    private val ahora = Instant.parse("2026-11-28T12:00:00Z")

    private inner class RelojFijo : Reloj {
        override fun ahoraConfiable() = ahora
        override fun monotonico() = Duration.ZERO
        override suspend fun anclarGps(utc: Instant, elapsed: Duration) = Unit
        override suspend fun anclarServidor(utc: Instant) = Unit
    }

    /** Responde, en orden, lo que se le indique; cuenta los lotes que recibe. */
    private inner class ApiGuionada(vararg respuestas: RespuestaLoteApi) : ApiLotes {
        private val guion = ArrayDeque(respuestas.toList())
        var lotesEnviados = 0
        override suspend fun enviar(lote: Lote): RespuestaLoteApi {
            lotesEnviados++
            return guion.removeFirstOrNull() ?: exitosa(lote)
        }
    }

    private inner class RepoFalso(eventos: List<Evento>) : RepositorioEventos {
        private val lista = eventos.toMutableList()
        var recuperaciones = 0
        override suspend fun guardar(evento: Evento) = Unit
        override fun pendientes() = flowOf(lista)
        override suspend fun contarPendientes() = lista.size
        override suspend fun contarEnviando() = 0
        override suspend fun tomarLote(max: Int) = lista.take(max).also { lista.removeAll(it) } // ya no está pendiente
        override suspend fun expirar(anteriorAUtcMs: Long) = Unit
        override suspend fun recuperarEnviando() {
            recuperaciones++
        }
        override suspend fun aplicarEstados(cambios: Map<String, EstadoLocal>) = Unit
    }

    private fun exitosa(lote: Lote) =
        RespuestaLoteApi.Exitosa(RespuestaLote(lote.eventos.map { it.eventoId }, emptyList(), emptyList()))

    private fun evento(id: String) = Evento(
        eventoId = id, detectadoUtc = Instant.EPOCH, lat = -13.0, lon = -74.0, precisionM = 5.0,
        tipo = TipoAnomalia.Bache, severidad = 2, confidence = 0.9, modeloVersion = "1.0", seudonimo = "seu1",
        estado = EstadoLocal.PENDING, estadoDesde = Instant.EPOCH,
    )

    /** Tres lotes de un evento cada uno, con los parámetros reales de la app (escalera 30 s … 2 h, jitter 25 %). */
    private val repo by lazy { RepoFalso((1..3).map { evento("e$it") }) }
    private val turno = TurnoDeEnvio()

    private fun sincronizador(api: ApiLotes, estado: EstadoReintentos): SincronizarEventosUseCase {
        val parametros = requireNotNull(CargadorParametros.cargar(File("src/main/assets/parametros.json").readText()))
            .copy(maxEventosPorLote = 1)
        return SincronizarEventosUseCase(
            repo, EnviarLoteUseCase(api, repo, ContadorRechazosEnMemoria()), parametros, RelojFijo(), estado, Uniforme { 0.0 }, turno,
        )
    }

    @Test
    fun `503 con Retry-After para en ese lote y devuelve la espera`() = runTest {
        // Arrange
        val api = ApiGuionada(RespuestaLoteApi.Error503(reintentarEn = 30_000))
        val estado = EstadoReintentosMemoria()

        // Act
        val espera = sincronizador(api, estado).ejecutar(soloVerMapa = false, enAhorro = false)

        // Assert: no mandó los otros 2 lotes y recuerda hasta cuándo no volver a intentar.
        assertEquals(1, api.lotesEnviados)
        assertEquals(Duration.ofSeconds(30), espera)
        assertEquals(ahora.plusSeconds(30), estado.noAntesDeGuardado)
    }

    @Test
    fun `error de red guarda el siguiente escalón`() = runTest {
        // Arrange
        val api = ApiGuionada(RespuestaLoteApi.ErrorRed(IllegalStateException("sin red")))
        val estado = EstadoReintentosMemoria(pasoGuardado = 1)

        // Act
        val espera = sincronizador(api, estado).ejecutar(soloVerMapa = false, enAhorro = false)

        // Assert: 2 min − 25 % (uniforme 0) y queda en el escalón de 10 min.
        assertEquals(Duration.ofSeconds(90), espera)
        assertEquals(2, estado.pasoGuardado)
    }

    @Test
    fun `todo 200 manda los tres lotes y deja la escalera en cero`() = runTest {
        // Arrange
        val api = ApiGuionada()
        val estado = EstadoReintentosMemoria(pasoGuardado = 3, noAntesDeGuardado = ahora.minusSeconds(1))

        // Act
        val espera = sincronizador(api, estado).ejecutar(soloVerMapa = false, enAhorro = false)

        // Assert
        assertNull(espera)
        assertEquals(3, api.lotesEnviados)
        assertEquals(0, estado.pasoGuardado)
        assertNull(estado.noAntesDeGuardado)
    }

    @Test
    fun `antes del tiempo pedido no manda nada y devuelve lo que falta`() = runTest {
        // Arrange: el periódico de 15 min despierta cuando aún faltan 20 min de la escalera.
        val api = ApiGuionada()
        val estado = EstadoReintentosMemoria(pasoGuardado = 4, noAntesDeGuardado = ahora.plusSeconds(1200))

        // Act
        val espera = sincronizador(api, estado).ejecutar(soloVerMapa = false, enAhorro = false)

        // Assert
        assertEquals(0, api.lotesEnviados)
        assertEquals(Duration.ofSeconds(1200), espera)
    }

    @Test
    fun `un 403 no corta el envío de los demás lotes`() = runTest {
        // Arrange
        val api = ApiGuionada(RespuestaLoteApi.Error403("cuenta_desactivada"))

        // Act
        val espera = sincronizador(api, EstadoReintentosMemoria()).ejecutar(soloVerMapa = false, enAhorro = false)

        // Assert
        assertNull(espera)
        assertEquals(3, api.lotesEnviados)
    }

    @Test
    fun `si otro envío tiene el turno no manda nada`() = runTest {
        // Arrange: el periódico de 15 min y el de reintento despiertan juntos (FR-038).
        val api = ApiGuionada()
        val enCurso = CompletableDeferred<Unit>()
        val otro = launch { turno.siEstaLibre { enCurso.await() } }
        testScheduler.runCurrent()

        // Act
        val espera = sincronizador(api, EstadoReintentosMemoria()).ejecutar(soloVerMapa = false, enAhorro = false)

        // Assert
        assertNull(espera)
        assertEquals(0, api.lotesEnviados)
        enCurso.complete(Unit)
        otro.join()
    }

    @Test
    fun `si Android corta el envío los eventos vuelven a pendientes`() = runTest {
        // Arrange: WorkManager cancela el trabajo a mitad de un lote (FR-038).
        val api = object : ApiLotes {
            override suspend fun enviar(lote: Lote): RespuestaLoteApi = throw CancellationException("detenido")
        }

        // Act
        assertFailsWith<CancellationException> {
            sincronizador(api, EstadoReintentosMemoria()).ejecutar(soloVerMapa = false, enAhorro = false)
        }

        // Assert: lo que quedó en ENVIANDO vuelve a PENDING y el turno queda libre.
        assertEquals(1, repo.recuperaciones)
        assertFalse(turno.ocupado)
    }
}
