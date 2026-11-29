package pe.killauru.app.sincronizacion.datos

import pe.killauru.app.comun.datos.bd.PurgaDao
import pe.killauru.app.sincronizacion.dominio.PurgadorLocal
import javax.inject.Inject
import javax.inject.Singleton

/** [PurgadorLocal] sobre Room: las tres consultas de `PurgaDao` (data-model §5). */
@Singleton
internal class PurgadorLocalRoom @Inject constructor(
    private val dao: PurgaDao,
) : PurgadorLocal {
    override suspend fun purgarEventosFinales(anteriorAUtcMs: Long) {
        dao.purgarEventosFinales(anteriorAUtcMs)
    }

    override suspend fun purgarRecorridos(anteriorAUtcMs: Long) {
        dao.purgarRecorridos(anteriorAUtcMs)
    }

    override suspend fun purgarAnomaliasVencidas(anteriorAUtcMs: Long) {
        dao.purgarAnomaliasVencidas(anteriorAUtcMs)
    }
}
