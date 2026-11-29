package pe.killauru.app.mapa.ui

import org.maplibre.android.camera.CameraUpdateFactory
import org.maplibre.android.geometry.LatLng
import org.maplibre.android.geometry.LatLngBounds
import org.maplibre.android.maps.MapLibreMap
import pe.killauru.app.comun.dominio.Coordenada
import pe.killauru.app.mapa.dominio.LimiteCamara

/**
 * Que el conductor no arrastre el mapa fuera de la franja descargada (5 km a cada lado de la PE-28A), donde saldría en
 * blanco. Dos capas: mientras arrastra, el centro no sale del rectángulo de la vía con un margen; al soltar, si quedó
 * a más de [LimiteCamara.RADIO_METROS] de la vía, vuelve suave al borde de ese radio.
 */
internal object LimitesMapa {
    /** ≈ 2 km en grados: el mismo radio que [LimiteCamara], para el rectángulo grueso. */
    private const val MARGEN_GRADOS = 0.02

    /** Con 7 aún cabe la vía entera en la pantalla; más lejos se vería Perú entero, que no está descargado. */
    private const val ZOOM_MINIMO = 7.0
    private const val VUELTA_MS = 300

    /** [via] en pares (longitud, latitud); [siguiendo] evita pelear con la cámara que sigue al GPS. */
    fun aplicar(mapa: MapLibreMap, via: List<Pair<Double, Double>>, siguiendo: () -> Boolean) {
        if (via.size < 2) return
        mapa.setMinZoomPreference(ZOOM_MINIMO)
        mapa.setLatLngBoundsForCameraTarget(rectangulo(via))
        val limite = LimiteCamara(via.map { (lon, lat) -> Coordenada(lat, lon) })
        mapa.addOnCameraIdleListener {
            if (siguiendo()) return@addOnCameraIdleListener
            val centro = mapa.cameraPosition.target ?: return@addOnCameraIdleListener
            limite.corregir(Coordenada(centro.latitude, centro.longitude))?.let {
                mapa.animateCamera(CameraUpdateFactory.newLatLng(LatLng(it.latitud, it.longitud)), VUELTA_MS)
            }
        }
    }

    private fun rectangulo(via: List<Pair<Double, Double>>): LatLngBounds = LatLngBounds.from(
        via.maxOf { it.second } + MARGEN_GRADOS,
        via.maxOf { it.first } + MARGEN_GRADOS,
        via.minOf { it.second } - MARGEN_GRADOS,
        via.minOf { it.first } - MARGEN_GRADOS,
    )
}
