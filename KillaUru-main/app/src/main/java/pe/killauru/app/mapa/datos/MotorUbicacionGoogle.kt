package pe.killauru.app.mapa.datos

import android.annotation.SuppressLint
import android.app.PendingIntent
import android.content.Context
import android.os.Looper
import com.google.android.gms.location.FusedLocationProviderClient
import com.google.android.gms.location.LocationCallback
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import org.maplibre.android.location.engine.LocationEngineCallback
import org.maplibre.android.location.engine.LocationEngineImpl
import org.maplibre.android.location.engine.LocationEngineRequest
import org.maplibre.android.location.engine.LocationEngineResult
import pe.killauru.app.comun.datos.ubicacion.PedidosUbicacion

/**
 * FR-079 (2026-11-30): el punto del conductor en el mapa sale del proveedor combinado de Google, igual que la
 * detección (FR-009). MapLibre lo usa a través de `LocationEngineProxy`. El permiso lo comprueba `UbicacionMapa`.
 */
@SuppressLint("MissingPermission")
internal class MotorUbicacionGoogle(context: Context) : LocationEngineImpl<LocationCallback> {
    private val cliente: FusedLocationProviderClient = LocationServices.getFusedLocationProviderClient(context)

    override fun createListener(callback: LocationEngineCallback<LocationEngineResult>): LocationCallback = oyentePara(callback)

    override fun getLastLocation(callback: LocationEngineCallback<LocationEngineResult>) {
        cliente.lastLocation
            .addOnSuccessListener { ubicacion -> ubicacion?.let { callback.onSuccess(LocationEngineResult.create(it)) } }
            .addOnFailureListener(callback::onFailure)
    }

    override fun requestLocationUpdates(request: LocationEngineRequest, listener: LocationCallback, looper: Looper?) {
        cliente.requestLocationUpdates(PedidosUbicacion.desdeMapa(request), listener, looper ?: Looper.getMainLooper())
    }

    override fun requestLocationUpdates(request: LocationEngineRequest, pendingIntent: PendingIntent) {
        cliente.requestLocationUpdates(PedidosUbicacion.desdeMapa(request), pendingIntent)
    }

    override fun removeLocationUpdates(listener: LocationCallback) {
        cliente.removeLocationUpdates(listener)
    }

    override fun removeLocationUpdates(pendingIntent: PendingIntent) {
        cliente.removeLocationUpdates(pendingIntent)
    }

    companion object {
        /** Pasa cada lote de posiciones de Google al punto del mapa. */
        fun oyentePara(callback: LocationEngineCallback<LocationEngineResult>): LocationCallback = object : LocationCallback() {
            override fun onLocationResult(resultado: LocationResult) = callback.onSuccess(LocationEngineResult.create(resultado.locations))
        }
    }
}
