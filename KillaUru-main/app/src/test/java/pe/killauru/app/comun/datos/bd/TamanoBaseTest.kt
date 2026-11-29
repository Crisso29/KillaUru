package pe.killauru.app.comun.datos.bd

import android.content.Context
import androidx.room.withTransaction
import androidx.test.core.app.ApplicationProvider
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import pe.killauru.app.comun.datos.di.BdModulo
import pe.killauru.app.historial.datos.RecorridoEntity
import pe.killauru.app.mapa.datos.AnomaliaEntity
import pe.killauru.app.soporte.eventoGuardado
import pe.killauru.app.soporte.uuid
import java.io.File
import java.time.Duration
import java.time.Instant
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/**
 * T065 · FR-025; RNF-15, RNF-33, SC-002: el peor caso de data-model §«Presupuesto» en el archivo real `killauru.db`,
 * armado igual que en el celular (`BdModulo`: migraciones y disparadores). 14 días sin red detectando ~600 eventos
 * por hora = 85 000 eventos PENDING, más 5 000 anomalías del mapa y 400 recorridos: base + `-wal` < 25 MB, y al
 * cerrar y volver a abrir la app no falta ningún pendiente.
 */
@RunWith(RobolectricTestRunner::class)
class TamanoBaseTest {
    private val context: Context = ApplicationProvider.getApplicationContext()
    private val inicio = Instant.parse("2026-11-15T00:00:00Z")
    private var bd = abrir()

    private fun abrir(): KillaUruBd = BdModulo.proveerBd(context)

    @Before
    fun limpiar() {
        bd.close()
        context.deleteDatabase(KillaUruBd.NOMBRE)
        bd = abrir()
    }

    @After
    fun cerrar() {
        bd.close()
        context.deleteDatabase(KillaUruBd.NOMBRE)
    }

    /**
     * 85 000 eventos repartidos en 14 días, con un seudónimo por día (se rota cada 24 h). La app guarda cada bache en su
     * propia transacción; aquí van en tandas de [TANDA] (~10 min de detección) para que la prueba no tarde minutos. Lo
     * que importa es que haya muchas transacciones: con una sola, el `-wal` guardaría la base entera otra vez.
     */
    private suspend fun llenarEventos() {
        val paso = Duration.ofDays(DIAS).toMillis() / EVENTOS
        for (desde in 0 until EVENTOS step TANDA) {
            bd.withTransaction {
                for (i in desde until minOf(desde + TANDA, EVENTOS)) {
                    val evento = eventoGuardado("e$i", "dia${i * DIAS / EVENTOS}", inicio.toEpochMilli() + i * paso)
                    bd.eventoDao().insertar(evento.copy(lat = -13.16 + i * 1e-6, lon = -74.22 - i * 1e-6, severidad = 1 + i % 5))
                }
            }
        }
    }

    private suspend fun llenarMapaEHistorial() {
        val vence = inicio.plus(Duration.ofDays(DIAS + 3)).toEpochMilli()
        bd.anomaliaDao().upsert(List(ANOMALIAS) { i ->
            AnomaliaEntity(uuid("a$i"), 1 + i % 2, 1 + i % 5, i % 2, -13.0 - i * 1e-5, -74.0 - i * 1e-5, i * 0.07, vence, vence - 1, 0)
        })
        repeat(RECORRIDOS) { i ->
            val fin = inicio.toEpochMilli() - i * Duration.ofHours(10).toMillis()
            bd.recorridoDao().insertar(RecorridoEntity(0, fin - 3_600_000, fin, 260.0 + i % 10, 300.0, 40.0, i % 30))
        }
    }

    private fun megas(): Double {
        val base = context.getDatabasePath(KillaUruBd.NOMBRE)
        return (base.length() + File("${base.path}-wal").length()) / (1024.0 * 1024.0)
    }

    private fun pendientes(): Int = bd.openHelper.readableDatabase
        .query("SELECT COUNT(*) FROM evento WHERE estado = 0").use { it.moveToFirst(); it.getInt(0) }

    @Test
    fun `14 dias sin red caben en menos de 25 MB y no se pierde ningun pendiente`() = runBlocking {
        // Arrange: el peor caso del presupuesto.
        llenarEventos()
        bd.withTransaction { llenarMapaEHistorial() }

        // Act: se mide lo que ocupa en disco y luego la app se cierra y se vuelve a abrir.
        val ocupado = megas()
        bd.close()
        bd = abrir()

        // Assert: el archivo es real (no vacío) y está dentro de la meta; los 85 000 siguen PENDING.
        assertTrue(ocupado in MINIMO_MB..META_MB, "killauru.db + -wal = %.1f MB".format(ocupado))
        assertEquals(EVENTOS, pendientes())
    }

    private companion object {
        const val DIAS = 14L
        const val EVENTOS = 85_000
        const val ANOMALIAS = 5_000
        const val RECORRIDOS = 400
        const val TANDA = 100

        /** data-model §«Presupuesto»: meta de la prueba de llenado. */
        const val META_MB = 25.0

        /** Si ocupa menos de esto, no se escribió en el archivo (p. ej. una base en memoria). */
        const val MINIMO_MB = 5.0
    }
}
