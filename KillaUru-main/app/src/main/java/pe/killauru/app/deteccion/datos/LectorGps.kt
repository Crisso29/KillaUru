package pe.killauru.app.deteccion.datos

import android.annotation.SuppressLint
import android.content.Context
import android.location.Location
import android.location.LocationManager
import androidx.core.location.LocationListenerCompat
import androidx.core.location.LocationManagerCompat
import androidx.core.location.LocationRequestCompat
import com.google.android.gms.location.LocationCallback
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import pe.killauru.app.comun.datos.ubicacion.PedidosUbicacion
import pe.killauru.app.comun.datos.ubicacion.PlayServices
import java.util.concurrent.Executors

/**
 * FR-009, FR-010, R-020: lee la ubicación a 1 Hz (0,1 Hz cuando no hay viaje). Con Google Play Services usa el
 * proveedor combinado en alta precisión (2026-11-30); sin Play Services, el GPS con `LocationManagerCompat`.
 */
internal class LectorGps(
    private val context: Context,
    private val onFix: (Location) -> Unit,
) {
    private val usaGoogle = PlayServices.disponible(context)
    private val executor = Executors.newSingleThreadExecutor()
    private val oyenteGoogle = object : LocationCallback() {
        override fun onLocationResult(resultado: LocationResult) = resultado.locations.forEach(onFix)
    }
    private val oyenteGps = LocationListenerCompat { onFix(it) }

    fun iniciar(enViaje: Boolean) {
        try {
            if (usaGoogle) iniciarGoogle(enViaje) else iniciarGps(enViaje)
        } catch (_: SecurityException) {
            // Sin permiso de ubicación no hay lecturas; la política de detección ya lo informa.
        }
    }

    @SuppressLint("MissingPermission") // el SecurityException se atrapa en iniciar()
    private fun iniciarGoogle(enViaje: Boolean) {
        LocationServices.getFusedLocationProviderClient(context)
            .requestLocationUpdates(PedidosUbicacion.deteccion(enViaje), executor, oyenteGoogle)
    }

    @SuppressLint("MissingPermission")
    private fun iniciarGps(enViaje: Boolean) {
        val pedido = PedidosUbicacion.deteccion(enViaje)
        LocationManagerCompat.requestLocationUpdates(gestorGps(), LocationManager.GPS_PROVIDER,
            LocationRequestCompat.Builder(pedido.intervalMillis).setQuality(LocationRequestCompat.QUALITY_HIGH_ACCURACY).build(),
            executor, oyenteGps)
    }

    fun detener() {
        try {
            if (usaGoogle) LocationServices.getFusedLocationProviderClient(context).removeLocationUpdates(oyenteGoogle)
            else LocationManagerCompat.removeUpdates(gestorGps(), oyenteGps)
        } catch (_: SecurityException) {
            // El permiso pudo ser revocado mientras el servicio estaba activo.
        } finally {
            executor.shutdown()
        }
    }

    private fun gestorGps(): LocationManager = context.getSystemService(LocationManager::class.java)
}
