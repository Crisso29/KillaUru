package pe.killauru.app.sincronizacion.datos

import io.swagger.v3.oas.models.PathItem
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import org.junit.After
import org.junit.Before
import org.junit.Test
import pe.killauru.app.comun.datos.CargadorParametros
import pe.killauru.app.deteccion.dominio.EstadoLocal
import pe.killauru.app.deteccion.dominio.Evento
import pe.killauru.app.deteccion.dominio.TipoAnomalia
import pe.killauru.app.sincronizacion.dominio.Lote
import pe.killauru.app.sincronizacion.dominio.Rechazo
import pe.killauru.app.sincronizacion.dominio.RespuestaLoteApi
import pe.killauru.app.soporte.ValidadorContrato
import retrofit2.Retrofit
import retrofit2.converter.kotlinx.serialization.asConverterFactory
import java.io.File
import java.time.Instant
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

/**
 * T061 · FR-030…FR-035, FR-078, contrato `specs/005-modulo-ingesta/contracts/ingesta.openapi.yaml`: lo que la app
 * envía y entiende coincide con el YAML original (sin copias a mano). MockWebServer hace de API. Patrón AAA en cada
 * prueba. Que la cabecera del seudónimo vaya solo sin sesión lo prueba `RedAutenticadaTest` (los interceptores).
 */
class ContratoIngestaTest {
    private val yaml = "005-modulo-ingesta/contracts/ingesta.openapi.yaml"
    private val ruta = "/api/v1/anomalies/batch"
    private lateinit var servidor: MockWebServer
    private lateinit var cliente: ClienteLotesHttp
    private val json = Json { ignoreUnknownKeys = true }

    private val evento = Evento(
        eventoId = "0192f1b5-0a44-7d20-8c1e-5e3b9f2d6a70", detectadoUtc = Instant.parse("2026-10-20T14:32:05Z"),
        lat = -13.2105, lon = -74.2581, precisionM = 6.5, tipo = TipoAnomalia.Bache, severidad = 4,
        confidence = 0.91, modeloVersion = "1.2.0", seudonimo = "6b1c9d3e-2f4a-4b8e-9c7d-1a2b3c4d5e6f",
        estado = EstadoLocal.ENVIANDO, estadoDesde = Instant.EPOCH,
    )
    private val lote = Lote(loteId = "local", seudonimo = evento.seudonimo, eventos = listOf(evento))

    @Before fun setUp() {
        servidor = MockWebServer().apply { start() }
        val retrofit = Retrofit.Builder().baseUrl(servidor.url("/"))
            .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
            .build()
        cliente = ClienteLotesHttp(retrofit.create(IngestaApi::class.java))
    }

    @After fun tearDown() = servidor.shutdown()

    private fun responder(codigo: Int, cuerpo: String = "", vararg cabeceras: Pair<String, String>) =
        servidor.enqueue(MockResponse().setResponseCode(codigo).setBody(cuerpo).apply {
            cabeceras.forEach { (k, v) -> addHeader(k, v) }
        })

    @Test fun `envia POST a la ruta del contrato con el seudonimo del lote en la cabecera`() = runTest {
        // Arrange
        responder(200, """{"loteId":"x","aceptados":[],"duplicados":[],"rechazados":[]}""")
        // Act
        cliente.enviar(lote)
        // Assert
        val peticion = servidor.takeRequest()
        assertEquals("POST", peticion.method)
        assertEquals(ruta, peticion.requestUrl?.encodedPath)
        assertEquals(lote.seudonimo, peticion.getHeader("X-KillaUru-Seudonimo"))
    }

    @Test fun `el cuerpo valida contra Lote y cada evento solo usa campos del contrato`() = runTest {
        // Arrange
        responder(200, """{"loteId":"x","aceptados":[],"duplicados":[],"rechazados":[]}""")
        // Act
        cliente.enviar(lote)
        // Assert — el esquema Evento es permisivo (D5): por eso también se comparan los nombres de campo
        val cuerpo = ValidadorContrato.bodyDe(servidor.takeRequest())
        assertEquals(emptyList(), ValidadorContrato.validarJson(cuerpo, ValidadorContrato.esquema(yaml, "Lote")))
        val enviado = Json.parseToJsonElement(cuerpo).jsonObject["eventos"]!!.jsonArray.first().jsonObject
        assertTrue(ValidadorContrato.propiedades(yaml, "Evento").containsAll(enviado.keys), "campos fuera del contrato: ${enviado.keys}")
        assertEquals("Bache", enviado["tipo"]!!.jsonPrimitive.content)
        // D3: el `loteId` lo genera el servidor; el local («local») no viaja.
        assertEquals(setOf("eventos"), Json.parseToJsonElement(cuerpo).jsonObject.keys)
        assertEquals(evento.seudonimo, enviado["seudonimo"]!!.jsonPrimitive.content)
    }

    @Test fun `el ejemplo 200 del contrato se traduce al dominio con duplicados y motivos`() = runTest {
        // Arrange — cuerpo tomado del `example` del YAML
        responder(200, ValidadorContrato.ejemploRespuesta(yaml, ruta, PathItem.HttpMethod.POST, "200"))
        // Act
        val respuesta = cliente.enviar(lote)
        // Assert
        assertIs<RespuestaLoteApi.Exitosa>(respuesta)
        assertEquals(listOf("0192f1b5-0a44-7d20-8c1e-5e3b9f2d6a70"), respuesta.respuesta.aceptados)
        assertEquals(emptyList(), respuesta.respuesta.duplicados)
        assertEquals(Rechazo(null, 2, "EsquemaInvalido"), respuesta.respuesta.rechazados[1])
    }

    @Test fun `400 lleva el codigo del ProblemDetails`() = runTest {
        // Arrange
        responder(400, """{"type":"t","title":"x","status":400,"codigo":"lote_invalido","correlacionId":"c"}""")
        // Act
        val respuesta = cliente.enviar(lote)
        // Assert
        assertEquals(RespuestaLoteApi.Error400("lote_invalido"), respuesta)
    }

    @Test fun `413 lleva el codigo del ProblemDetails`() = runTest {
        // Arrange
        responder(413, """{"type":"t","title":"x","status":413,"codigo":"lote_demasiado_grande","correlacionId":"c"}""")
        // Act
        val respuesta = cliente.enviar(lote)
        // Assert
        assertEquals(RespuestaLoteApi.Error413("lote_demasiado_grande"), respuesta)
    }

    @Test fun `429 y 503 entregan el Retry-After del servidor en milisegundos`() = runTest {
        // Arrange — FR-035: se reintenta tras Retry-After (segundos en la cabecera)
        responder(429, "{}", "Retry-After" to "120")
        responder(503, "{}", "Retry-After" to "30")
        // Act
        val limite = cliente.enviar(lote)
        val saturado = cliente.enviar(lote)
        // Assert
        assertEquals(RespuestaLoteApi.Error429(120_000L), limite)
        assertEquals(RespuestaLoteApi.Error503(30_000L), saturado)
    }

    @Test fun `401 y 403 del contrato llevan su codigo y no se reintentan como error de red`() = runTest {
        // Arrange — el contrato no trae ejemplo: los cuerpos usan los códigos que documenta 001 y su esquema Problema
        val problema = { status: Int, codigo: String -> """{"type":"https://killauru.pe/problemas/$codigo","title":"x","status":$status,"codigo":"$codigo","correlacionId":"c"}""" }
        val esquema = ValidadorContrato.esquema("001-plataforma-backend/contracts/plataforma.openapi.yaml", "Problema")
        listOf(problema(401, "token_invalido"), problema(403, "sin_permiso")).forEach { cuerpo ->
            assertEquals(emptyList(), ValidadorContrato.validarJson(cuerpo, esquema))
        }
        responder(401, problema(401, "token_invalido"))
        responder(403, problema(403, "sin_permiso"))
        // Act
        val noAutenticado = cliente.enviar(lote)
        val prohibido = cliente.enviar(lote)
        // Assert — no son ErrorRed: DecidirReintento no los repite con backoff
        assertEquals(RespuestaLoteApi.Error401("token_invalido"), noAutenticado)
        assertEquals(RespuestaLoteApi.Error403("sin_permiso"), prohibido)
    }

    @Test fun `la app no acepta lotes mas grandes que el maximo del contrato`() {
        // Arrange — `maxItems` de Lote.eventos en el YAML y los parámetros reales del APK
        val maximo = ValidadorContrato.abrir(yaml).components.schemas.getValue("Lote").properties.getValue("eventos").maxItems
        val parametros = File("src/main/assets/parametros.json").readText()
        fun conLote(n: Int) = parametros.replace(Regex(""""MaxEventosPorLote"\s*:\s*\d+"""), "\"MaxEventosPorLote\": $n")
        // Act
        val alMaximo = CargadorParametros.cargar(conLote(maximo))
        val pasado = CargadorParametros.cargar(conLote(maximo + 1))
        val delApk = assertNotNull(CargadorParametros.cargar(parametros))
        // Assert
        assertNotNull(alMaximo)
        assertNull(pasado)
        assertTrue(delApk.maxEventosPorLote <= maximo)
    }
}
