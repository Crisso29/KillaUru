package pe.killauru.grabador

import android.annotation.SuppressLint
import android.content.Context
import android.location.Location
import android.location.LocationManager
import android.os.Looper
import androidx.core.location.LocationListenerCompat
import androidx.core.location.LocationManagerCompat
import androidx.core.location.LocationRequestCompat
import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.GoogleApiAvailability
import com.google.android.gms.location.LocationCallback
import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority

/**
 * T018 / FR-001, RF-01, R-001 — ubicación a 1 Hz con el mismo proveedor que la app (LectorGps): con Google Play
 * Services, el combinado en alta precisión; sin ellos, el GPS con `LocationManagerCompat`. Así el dataset ve el GPS que
 * verá el modelo en la app. El proveedor usado queda en `meta.json` (`parametros.gpsProveedor`).
 */
internal class GpsGrabacion(
    context: Context,
    private val onFix: (FixGps) -> Unit,
) {
    private val contexto = context.applicationContext
    private val usaFused = proveedor(contexto) == FUSED
    private val locationManager = contexto.getSystemService(Context.LOCATION_SERVICE) as LocationManager
    private val oyenteGps = LocationListenerCompat { entregar(it) }
    private val oyenteFused = object : LocationCallback() {
        override fun onLocationResult(resultado: LocationResult) = resultado.locations.forEach { entregar(it) }
    }

    private fun entregar(location: Location) = onFix(FixGps(
        location.elapsedRealtimeNanos, location.time, location.latitude, location.longitude, location.accuracy,
        if (location.hasSpeed()) location.speed else 0f, if (location.hasBearing()) location.bearing else 0f,
        altitudM = location.altitude.takeIf { location.hasAltitude() },
        precisionAltitudM = location.verticalAccuracyMeters.takeIf { location.hasVerticalAccuracy() },
    ))

    @SuppressLint("MissingPermission") // quien llama ya comprobó ACCESS_FINE_LOCATION
    fun iniciar() {
        if (usaFused) {
            val pedido = LocationRequest.Builder(Priority.PRIORITY_HIGH_ACCURACY, INTERVALO_MS)
                .setMinUpdateIntervalMillis(INTERVALO_MS).build()
            LocationServices.getFusedLocationProviderClient(contexto)
                .requestLocationUpdates(pedido, oyenteFused, Looper.getMainLooper())
        } else {
            val pedido = LocationRequestCompat.Builder(INTERVALO_MS)
                .setQuality(LocationRequestCompat.QUALITY_HIGH_ACCURACY).build()
            LocationManagerCompat.requestLocationUpdates(locationManager, LocationManager.GPS_PROVIDER, pedido,
                oyenteGps, Looper.getMainLooper())
        }
    }

    @SuppressLint("MissingPermission") // quitar el oyente no lee la ubicación
    fun detener() {
        if (usaFused) LocationServices.getFusedLocationProviderClient(contexto).removeLocationUpdates(oyenteFused)
        else LocationManagerCompat.removeUpdates(locationManager, oyenteGps)
    }

    companion object {
        const val FUSED = "fused"
        const val GPS = "gps"
        private const val INTERVALO_MS = 1_000L // 1 Hz

        fun proveedor(context: Context): String =
            if (GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(context) == ConnectionResult.SUCCESS) {
                FUSED
            } else {
                GPS
            }
    }
}
