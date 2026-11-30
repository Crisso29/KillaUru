package pe.killauru.app.mapa.ui

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import androidx.core.content.ContextCompat
import org.maplibre.android.camera.CameraPosition
import org.maplibre.android.camera.CameraUpdateFactory
import org.maplibre.android.geometry.LatLng
import org.maplibre.android.location.LocationComponentActivationOptions
import org.maplibre.android.location.OnCameraTrackingChangedListener
import dagger.hilt.android.EntryPointAccessors
import org.maplibre.android.location.engine.LocationEngineRequest
import org.maplibre.android.location.modes.CameraMode
import org.maplibre.android.location.modes.RenderMode
import org.maplibre.android.maps.MapLibreMap
import org.maplibre.android.maps.Style
import pe.killauru.app.mapa.dominio.CamaraMapa

/**
 * T132, T133 · FR-079, FR-080: el punto de ubicación del conductor sobre el mapa y la cámara que lo sigue.
 * La posición solo se dibuja en el celular: no se guarda ni se envía.
 */
internal object UbicacionMapa {
    private const val CADA_MS = 1_000L
    private const val ZOOM_SIGUIENDO = 16.0
    private const val TRANSICION_MS = 750L

    fun hayPermiso(context: Context): Boolean =
        ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED

    /** Enciende el punto (flecha con el rumbo) si hay permiso. Se llama en cada estilo nuevo: el punto vive en el estilo. */
    @SuppressLint("MissingPermission") // el permiso se comprueba justo antes con hayPermiso
    fun activar(context: Context, mapa: MapLibreMap, estilo: Style, alDejarDeSeguir: () -> Unit) {
        if (!hayPermiso(context)) return
        val opciones = LocationComponentActivationOptions.builder(context, estilo)
            .conMotor(context)
            .locationEngineRequest(LocationEngineRequest.Builder(CADA_MS).setPriority(LocationEngineRequest.PRIORITY_HIGH_ACCURACY).build())
            .build()
        mapa.locationComponent.apply {
            activateLocationComponent(opciones)
            isLocationComponentEnabled = true
            renderMode = RenderMode.GPS
            // Mover el mapa con el dedo corta el seguimiento: aparece «Mi ubicación».
            addOnCameraTrackingChangedListener(object : OnCameraTrackingChangedListener {
                override fun onCameraTrackingDismissed() = alDejarDeSeguir()
                override fun onCameraTrackingChanged(currentMode: Int) = Unit
            })
        }
    }

    /** FR-079 (2026-11-30): con Play Services, el punto usa el proveedor combinado de Google, como la detección. */
    private fun LocationComponentActivationOptions.Builder.conMotor(context: Context) = useDefaultLocationEngine(false)
        .locationEngine(EntryPointAccessors.fromApplication(context, MotorUbicacionEntrada::class.java).motorUbicacion())

    /**
     * La cámara sigue al conductor con el norte arriba, a la altura de la calle (sin alejar si ya estaba más cerca).
     * MapLibre aplica el zoom del cambio de modo solo si ya hay una posición; al abrir, el GPS aún no respondió
     * (visto en el emulador), así que entonces se acerca antes y el seguimiento conserva ese zoom.
     */
    @SuppressLint("MissingPermission") // solo hay seguimiento si activar() encontró el permiso
    fun seguir(mapa: MapLibreMap) {
        val ubicacion = mapa.locationComponent
        if (!ubicacion.isLocationComponentActivated) return
        val zoom = maxOf(mapa.cameraPosition.zoom, ZOOM_SIGUIENDO)
        if (ubicacion.lastKnownLocation == null) mapa.moveCamera(CameraUpdateFactory.zoomTo(zoom))
        ubicacion.setCameraMode(CameraMode.TRACKING, TRANSICION_MS, zoom, null, null, null)
    }

    fun volverA(mapa: MapLibreMap, camara: CamaraMapa) {
        val posicion = CameraPosition.Builder()
            .target(LatLng(camara.lat, camara.lon)).zoom(camara.zoom).bearing(camara.rumbo).build()
        mapa.moveCamera(CameraUpdateFactory.newCameraPosition(posicion))
    }

    fun camaraDe(mapa: MapLibreMap): CamaraMapa? {
        val posicion = mapa.cameraPosition
        val centro = posicion.target ?: return null
        return CamaraMapa(lat = centro.latitude, lon = centro.longitude, zoom = posicion.zoom, rumbo = posicion.bearing)
    }
}
