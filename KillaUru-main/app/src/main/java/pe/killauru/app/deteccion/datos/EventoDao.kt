package pe.killauru.app.deteccion.datos

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import kotlinx.coroutines.flow.Flow

@Dao
internal interface EventoDao {
    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun insertar(evento: EventoEntity)

    /**
     * R-007, BD-A6 (data-model §5): el lote es de UN seudónimo, el del pendiente más antiguo; hasta [max] eventos en
     * orden `detectadoUtc, eventoId`, y en la misma transacción pasan a ENVIANDO.
     */
    @Transaction
    suspend fun tomarLote(max: Int, ahoraMs: Long): List<EventoEntity> {
        val seudonimo = seudonimoMasAntiguo() ?: return emptyList()
        val lote = pendientesDe(seudonimo, max)
        marcarEnviando(lote.map { it.eventoId }, ahoraMs)
        return lote.map { it.copy(estado = 1, estadoDesde = ahoraMs) } // 1 = ENVIANDO (data-model §4)
    }

    @Query("SELECT seudonimo FROM evento WHERE estado = 0 ORDER BY detectadoUtc, eventoId LIMIT 1")
    suspend fun seudonimoMasAntiguo(): String?

    @Query("SELECT * FROM evento WHERE estado = 0 AND seudonimo = :seudonimo ORDER BY detectadoUtc, eventoId LIMIT :max")
    suspend fun pendientesDe(seudonimo: String, max: Int): List<EventoEntity>

    @Query("UPDATE evento SET estado = 1, estadoDesde = :ahoraMs WHERE eventoId IN (:ids)")
    suspend fun marcarEnviando(ids: List<String>, ahoraMs: Long)

    @Query("SELECT * FROM evento WHERE estado = 0 ORDER BY detectadoUtc")
    fun pendientesFlow(): Flow<List<EventoEntity>>

    @Query("SELECT COUNT(*) FROM evento WHERE estado = 0")
    suspend fun contarPendientes(): Int

    @Query("SELECT COUNT(*) FROM evento WHERE estado = 1")
    suspend fun contarEnviando(): Int

    @Query("UPDATE evento SET estado = 0, estadoDesde = :ahoraMs WHERE estado = 1")
    suspend fun recuperarEnviando(ahoraMs: Long)

    // Solo PENDING (data-model §5): ENVIANDO → EXPIRADO no es una transición válida y haría fallar todo el UPDATE.
    @Query("UPDATE evento SET estado = 4, estadoDesde = :ahoraMs WHERE estado = 0 AND detectadoUtc < :limiteMs")
    suspend fun expirar(limiteMs: Long, ahoraMs: Long)

    @Transaction
    suspend fun aplicarEstados(cambios: Map<String, Int>, ahoraMs: Long) {
        for ((id, estado) in cambios) {
            actualizarEstado(id, estado, ahoraMs)
        }
    }

    @Query("UPDATE evento SET estado = :estado, estadoDesde = :ahoraMs WHERE eventoId = :id")
    suspend fun actualizarEstado(id: String, estado: Int, ahoraMs: Long)
}
