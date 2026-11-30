package pe.killauru.app.comun.datos.ubicacion

import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.Priority
import org.maplibre.android.location.engine.LocationEngineRequest

/**
 * FR-009 (2026-11-30): pedidos al proveedor combinado de Google (GPS + wifi + antenas + sensores), el mismo que usa
 * Google Maps. La detección pide alta precisión: 1 s en viaje y 10 s sin viaje (R-020).
 */
internal object PedidosUbicacion {
    private const val EN_VIAJE_MS = 1_000L
    private const val SIN_VIAJE_MS = 10_000L

    fun deteccion(enViaje: Boolean): LocationRequest {
        val intervaloMs = if (enViaje) EN_VIAJE_MS else SIN_VIAJE_MS
        return LocationRequest.Builder(Priority.PRIORITY_HIGH_ACCURACY, intervaloMs)
            .setMinUpdateIntervalMillis(intervaloMs)
            .build()
    }

    /** Traduce el pedido del punto del mapa (MapLibre) al de Google, con la misma prioridad e intervalo. */
    fun desdeMapa(pedido: LocationEngineRequest): LocationRequest =
        LocationRequest.Builder(prioridadGoogle(pedido.priority), pedido.interval)
            .setMinUpdateIntervalMillis(pedido.fastestInterval)
            .setMinUpdateDistanceMeters(pedido.displacement)
            .build()

    private fun prioridadGoogle(prioridadMapa: Int): Int = when (prioridadMapa) {
        LocationEngineRequest.PRIORITY_HIGH_ACCURACY -> Priority.PRIORITY_HIGH_ACCURACY
        LocationEngineRequest.PRIORITY_BALANCED_POWER_ACCURACY -> Priority.PRIORITY_BALANCED_POWER_ACCURACY
        LocationEngineRequest.PRIORITY_LOW_POWER -> Priority.PRIORITY_LOW_POWER
        else -> Priority.PRIORITY_PASSIVE
    }
}
