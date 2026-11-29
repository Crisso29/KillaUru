package pe.killauru.app.sincronizacion.dominio

import kotlinx.coroutines.test.runTest
import org.junit.Test
import pe.killauru.app.comun.dominio.Reloj
import pe.killauru.app.soporte.EventosMemoria
import java.time.Duration
import java.time.Instant
import kotlin.test.assertEquals
import kotlin.test.assertNull

/** FR-023, FR-033, RN-17: expiración a las 168 h, recuperación de envíos cortados y purga. Patrón AAA. */
class MantenimientoEventosTest {
    private fun reloj(ahora: Instant?) = object : Reloj {
        override fun ahoraConfiable() = ahora
        override fun monotonico() = Duration.ZERO
        override suspend fun anclarGps(utc: Instant, elapsed: Duration) = Unit
        override suspend fun anclarServidor(utc: Instant) = Unit
    }

    @Test fun `sin hora confiable no expira nada`() = runTest {
        // Arrange — el reloj del celular puede estar mal: no se borra nada con él
        val repo = EventosMemoria()
        // Act
        ExpirarPendientesUseCase(repo, reloj(null)).ejecutar()
        // Assert
        assertNull(repo.expiracion)
    }

    @Test fun `con hora confiable expira lo pendiente de hace mas de 168 horas`() = runTest {
        // Arrange
        val repo = EventosMemoria()
        // Act
        ExpirarPendientesUseCase(repo, reloj(Instant.parse("2026-01-08T00:00:00Z"))).ejecutar()
        // Assert — 168 h = 7 días antes
        assertEquals(Instant.parse("2026-01-01T00:00:00Z").toEpochMilli(), repo.expiracion)
    }

    @Test fun `recupera los envios que quedaron cortados`() = runTest {
        // Arrange
        val repo = EventosMemoria()
        // Act
        RecuperarEnviandoUseCase(repo).ejecutar()
        // Assert
        assertEquals(1, repo.recuperaciones)
    }

    @Test fun `la purga calcula los tres limites desde la hora confiable`() = runTest {
        // Arrange
        val limites = mutableMapOf<String, Long>()
        val purgador = object : PurgadorLocal {
            override suspend fun purgarEventosFinales(anteriorAUtcMs: Long) { limites["eventos"] = anteriorAUtcMs }
            override suspend fun purgarRecorridos(anteriorAUtcMs: Long) { limites["recorridos"] = anteriorAUtcMs }
            override suspend fun purgarAnomaliasVencidas(anteriorAUtcMs: Long) { limites["anomalias"] = anteriorAUtcMs }
        }
        // Act
        PurgarLocalUseCase(purgador, reloj(Instant.parse("2026-08-31T00:00:00Z"))).ejecutar()
        // Assert — 7 días para eventos y anomalías; 6 meses de calendario para recorridos (31 de agosto → 28 de febrero)
        val ms = { texto: String -> Instant.parse(texto).toEpochMilli() }
        assertEquals(mapOf("eventos" to ms("2026-08-24T00:00:00Z"), "anomalias" to ms("2026-08-24T00:00:00Z"),
            "recorridos" to ms("2026-02-28T00:00:00Z")), limites)
    }

    @Test fun `sin hora confiable no purga nada`() = runTest {
        // Arrange
        var llamadas = 0
        val purgador = object : PurgadorLocal {
            override suspend fun purgarEventosFinales(anteriorAUtcMs: Long) { llamadas++ }
            override suspend fun purgarRecorridos(anteriorAUtcMs: Long) { llamadas++ }
            override suspend fun purgarAnomaliasVencidas(anteriorAUtcMs: Long) { llamadas++ }
        }
        // Act
        PurgarLocalUseCase(purgador, reloj(null)).ejecutar()
        // Assert
        assertEquals(0, llamadas)
    }
}
