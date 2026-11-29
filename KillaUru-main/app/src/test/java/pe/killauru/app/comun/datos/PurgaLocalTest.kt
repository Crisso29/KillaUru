package pe.killauru.app.comun.datos

import androidx.test.core.app.ApplicationProvider
import kotlinx.coroutines.test.runTest
import org.junit.After
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import pe.killauru.app.comun.dominio.Reloj
import pe.killauru.app.historial.datos.RecorridoEntity
import pe.killauru.app.mapa.datos.AnomaliaEntity
import pe.killauru.app.sincronizacion.datos.PurgadorLocalRoom
import pe.killauru.app.sincronizacion.dominio.PurgarLocalUseCase
import pe.killauru.app.soporte.bdEnMemoriaConReglas
import pe.killauru.app.soporte.eventoGuardado
import pe.killauru.app.soporte.uuid
import java.time.Duration
import java.time.Instant
import java.time.ZoneOffset
import kotlin.test.assertEquals

/**
 * T064 · FR-023; BD-A4: la purga diaria con la base real (Room en memoria con los disparadores) y un reloj falso.
 * Los límites se prueban al milisegundo: lo que tiene justo 7 días se queda, un milisegundo más y se va. Lo que aún
 * no llegó al servidor (PENDING, ENVIANDO) nunca se borra: sería perder un reporte.
 */
@RunWith(RobolectricTestRunner::class)
class PurgaLocalTest {
    private val bd = bdEnMemoriaConReglas(ApplicationProvider.getApplicationContext())
    private val ahora = Instant.parse("2026-11-29T12:00:00Z")
    private val haceSieteDias = ahora.minus(Duration.ofDays(7)).toEpochMilli()

    @After
    fun cerrar() = bd.close()

    private fun purga(hora: Instant? = ahora) = PurgarLocalUseCase(PurgadorLocalRoom(bd.purgaDao()), object : Reloj {
        override fun ahoraConfiable() = hora
        override fun monotonico() = Duration.ZERO
        override suspend fun anclarGps(utc: Instant, elapsed: Duration) = Unit
        override suspend fun anclarServidor(utc: Instant) = Unit
    })

    /**
     * Evento en [estado] desde [desdeMs], por el camino que permiten los disparadores: nace PENDING (0) y, si hace falta,
     * pasa a ENVIANDO (1) y de ahí a SYNCED (2).
     */
    private suspend fun evento(nombre: String, estado: Int, desdeMs: Long) {
        val dao = bd.eventoDao()
        dao.insertar(eventoGuardado(nombre, "s", desdeMs - 1).copy(estadoDesde = desdeMs))
        if (estado >= 1) dao.marcarEnviando(listOf(uuid(nombre)), desdeMs)
        if (estado == 2) dao.actualizarEstado(uuid(nombre), 2, desdeMs)
    }

    /** Nombres (en el orden de la lista) de los eventos que siguen en la tabla. */
    private fun quedan(): List<String> {
        val ids = mutableSetOf<String>()
        bd.openHelper.readableDatabase.query("SELECT eventoId FROM evento").use { c -> while (c.moveToNext()) ids += c.getString(0) }
        return listOf("menos1ms", "justo", "mas1ms", "pendiente", "enviando").filter { uuid(it) in ids }
    }

    @Test
    fun `un evento final se borra un milisegundo despues de cumplir 7 dias`() = runTest {
        // Arrange: SYNCED (2) en los tres bordes.
        evento("menos1ms", 2, haceSieteDias + 1)
        evento("justo", 2, haceSieteDias)
        evento("mas1ms", 2, haceSieteDias - 1)

        // Act
        purga().ejecutar()

        // Assert
        assertEquals(listOf("menos1ms", "justo"), quedan())
    }

    @Test
    fun `lo que no llego al servidor nunca se borra aunque sea muy viejo`() = runTest {
        // Arrange: un año sin red (el aviso de > 72 h se encarga de avisarle al conductor).
        val haceUnAno = ahora.minus(Duration.ofDays(365)).toEpochMilli()
        evento("pendiente", 0, haceUnAno)
        evento("enviando", 1, haceUnAno)

        // Act
        purga().ejecutar()

        // Assert
        assertEquals(listOf("pendiente", "enviando"), quedan())
    }

    @Test
    fun `un recorrido se borra pasados 6 meses y uno de 6 meses justos se queda`() = runTest {
        // Arrange: 6 meses de calendario (29 de mayo), no 180 días.
        val seisMeses = ahora.atOffset(ZoneOffset.UTC).minusMonths(6).toInstant()
        listOf(seisMeses, seisMeses.minus(Duration.ofDays(1))).forEach { fin ->
            bd.recorridoDao().insertar(RecorridoEntity(0, fin.toEpochMilli() - 60_000, fin.toEpochMilli(), 268.0, 270.0, 2.0, 1))
        }

        // Act
        purga().ejecutar()

        // Assert
        assertEquals(listOf(seisMeses.toEpochMilli()), bd.recorridoDao().todos().map { it.finUtc })
    }

    @Test
    fun `una anomalia vencida hace mas de 7 dias se borra y la de 7 dias justos se queda`() = runTest {
        // Arrange
        fun anomalia(nombre: String, venceMs: Long) = AnomaliaEntity(uuid(nombre), 1, 3, 0, -13.16, -74.22, 268.5, venceMs, venceMs - 1, 1)
        bd.anomaliaDao().upsert(listOf(anomalia("justo", haceSieteDias), anomalia("vieja", haceSieteDias - 1)))

        // Act
        purga().ejecutar()

        // Assert: `vigentes(0)` devuelve todo lo que quedó en la tabla.
        assertEquals(listOf(uuid("justo")), bd.anomaliaDao().vigentes(0).map { it.id })
    }

    @Test
    fun `sin hora confiable no se borra nada`() = runTest {
        // Arrange: con el reloj del celular adelantado se borrarían cosas que aún sirven.
        evento("mas1ms", 2, haceSieteDias - 1)

        // Act
        purga(hora = null).ejecutar()

        // Assert
        assertEquals(listOf("mas1ms"), quedan())
    }
}
