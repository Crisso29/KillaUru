package pe.killauru.app.sincronizacion.datos

import androidx.test.core.app.ApplicationProvider
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import okhttp3.Interceptor
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.mockwebserver.Dispatcher
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import okhttp3.mockwebserver.RecordedRequest
import okhttp3.mockwebserver.SocketPolicy
import org.junit.After
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import pe.killauru.app.comun.datos.CargadorParametros
import pe.killauru.app.comun.datos.red.ClienteHttp
import pe.killauru.app.deteccion.datos.RepositorioEventosRoom
import pe.killauru.app.sincronizacion.dominio.ContadorRechazosEnMemoria
import pe.killauru.app.sincronizacion.dominio.EnviarLoteUseCase
import pe.killauru.app.sincronizacion.dominio.EstadoReintentosMemoria
import pe.killauru.app.sincronizacion.dominio.SincronizarEventosUseCase
import pe.killauru.app.sincronizacion.dominio.TurnoDeEnvio
import pe.killauru.app.sincronizacion.dominio.Uniforme
import pe.killauru.app.soporte.bdEnMemoriaConReglas
import pe.killauru.app.soporte.eventoGuardado
import pe.killauru.app.soporte.uuid
import retrofit2.Retrofit
import retrofit2.converter.kotlinx.serialization.asConverterFactory
import java.io.File
import java.util.concurrent.CopyOnWriteArrayList
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/**
 * T063 · FR-031, FR-036; EQ-02, SC-003: el servidor recibió el lote, pero la respuesta 200 se perdió (se cortó la
 * red justo después). La app no sabe si llegó: lo reenvía con los MISMOS `eventoId` y el servidor, que ya los tiene,
 * los cuenta una sola vez (los devuelve en `duplicados`). Cliente HTTP real (`ClienteHttp`, OkHttp + Retrofit),
 * MockWebServer como servidor y Room en memoria con los disparadores de la app.
 */
@RunWith(RobolectricTestRunner::class)
class CorteDeRedTest {
    private val bd = bdEnMemoriaConReglas(ApplicationProvider.getApplicationContext())
    private val reloj = RelojAjustable(java.time.Instant.parse("2026-11-29T12:00:00Z"))
    private val servidor = ServidorQueCuentaUnaVez().also { it.web.start() }
    private val sincronizar = armar()

    @After
    fun cerrar() {
        servidor.web.shutdown()
        bd.close()
    }

    private fun armar(): SincronizarEventosUseCase {
        val pasar = Interceptor { it.proceed(it.request()) }
        val retrofit = Retrofit.Builder().baseUrl(servidor.web.url("/")).client(ClienteHttp.construir(pasar, pasar, pasar))
            .addConverterFactory(JSON.asConverterFactory("application/json".toMediaType())).build()
        val repo = RepositorioEventosRoom(bd.eventoDao()) { reloj.ahora.toEpochMilli() }
        val parametros = requireNotNull(CargadorParametros.cargar(File("src/main/assets/parametros.json").readText()))
        val enviar = EnviarLoteUseCase(ClienteLotesHttp(retrofit.create(IngestaApi::class.java)), repo, ContadorRechazosEnMemoria())
        return SincronizarEventosUseCase(repo, enviar, parametros, reloj, EstadoReintentosMemoria(), Uniforme { 0.0 }, TurnoDeEnvio())
    }

    private fun contar(estado: Int): Int = bd.openHelper.readableDatabase
        .query("SELECT COUNT(*) FROM evento WHERE estado = $estado").use { it.moveToFirst(); it.getInt(0) }

    @Test
    fun `tras perder la respuesta reenvia los mismos eventos y el servidor los cuenta una vez`() = runTest {
        // Arrange: tres baches sin enviar; el servidor corta la conexión después de recibir el primer lote.
        listOf("a", "b", "c").forEach { bd.eventoDao().insertar(eventoGuardado(it, "conductor", reloj.ahora.minusSeconds(3_600).toEpochMilli())) }
        val ids = listOf("a", "b", "c").map(::uuid).toSet()

        // Act: el primer intento se queda sin respuesta; pasada la espera, se intenta otra vez.
        val espera = sincronizar.ejecutar(soloVerMapa = false, enAhorro = false)
        val sinEnviarTrasElCorte = contar(PENDING)
        espera?.let { reloj.ahora = reloj.ahora.plus(it) }
        sincronizar.ejecutar(soloVerMapa = false, enAhorro = false)

        // Assert: cada envío llevó exactamente los mismos tres ids; el servidor tiene 3, no 6; nada quedó por enviar.
        assertTrue(servidor.lotes.size >= 2, "se esperaba un reenvío; hubo ${servidor.lotes.size} envíos")
        assertTrue(servidor.lotes.all { it == ids }, "los reenvíos cambiaron de ids: ${servidor.lotes}")
        assertEquals(ids, servidor.guardados)
        assertEquals(3, sinEnviarTrasElCorte)
        assertEquals(3, contar(SYNCED))
    }

    /** Servidor de Ingesta simulado: guarda cada `eventoId` una vez; al primer lote le corta la conexión tras leerlo. */
    private class ServidorQueCuentaUnaVez : Dispatcher() {
        val web = MockWebServer().apply { dispatcher = this@ServidorQueCuentaUnaVez }
        val lotes = CopyOnWriteArrayList<Set<String>>()
        val guardados: MutableSet<String> = java.util.concurrent.ConcurrentHashMap.newKeySet()

        override fun dispatch(request: RecordedRequest): MockResponse {
            val ids = Json.parseToJsonElement(request.body.readUtf8()).jsonObject.getValue("eventos").jsonArray
                .map { it.jsonObject.getValue("eventoId").jsonPrimitive.content }.toSet()
            lotes += ids
            val nuevos = ids.filter(guardados::add)
            if (lotes.size == 1) return MockResponse().setSocketPolicy(SocketPolicy.DISCONNECT_AFTER_REQUEST)
            val duplicados = ids - nuevos.toSet()
            return MockResponse().setResponseCode(200).setHeader("Content-Type", "application/json").setBody(
                """{"loteId":"${uuid("lote")}","aceptados":${lista(nuevos)},"duplicados":${lista(duplicados)},"rechazados":[]}""",
            )
        }

        private fun lista(ids: Collection<String>) = ids.joinToString(",", "[", "]") { "\"$it\"" }
    }

    private companion object {
        val JSON = Json { ignoreUnknownKeys = true }
        const val PENDING = 0
        const val SYNCED = 2
    }
}
