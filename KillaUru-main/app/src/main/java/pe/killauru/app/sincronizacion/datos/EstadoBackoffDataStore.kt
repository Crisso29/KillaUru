package pe.killauru.app.sincronizacion.datos

import kotlinx.coroutines.flow.first
import pe.killauru.app.comun.datos.almacen.PreferenciasDataStore
import pe.killauru.app.sesion.dominio.RepositorioPreferencias
import pe.killauru.app.sincronizacion.dominio.EstadoReintentos
import java.time.Instant
import javax.inject.Inject
import javax.inject.Singleton

/** FR-035, FR-036: guarda en DataStore el escalón de la escalera y hasta cuándo no reintentar. */
@Singleton
internal class EstadoBackoffDataStore @Inject constructor(
    private val prefs: RepositorioPreferencias,
    private val ds: PreferenciasDataStore,
) : EstadoReintentos {
    override suspend fun paso(): Int = prefs.obtenerBackoffPaso()

    override suspend fun noAntesDe(): Instant? = ds.leer(PreferenciasDataStore.K_REINTENTO_NO_ANTES).first()?.let(Instant::ofEpochMilli)

    override suspend fun guardar(paso: Int, noAntesDe: Instant?) {
        prefs.guardarBackoffPaso(paso)
        if (noAntesDe == null) ds.borrar(PreferenciasDataStore.K_REINTENTO_NO_ANTES)
        else ds.guardar(PreferenciasDataStore.K_REINTENTO_NO_ANTES, noAntesDe.toEpochMilli())
    }
}
