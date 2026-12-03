package pe.killauru.app.deteccion.datos

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import androidx.core.content.ContextCompat
import dagger.hilt.android.qualifiers.ApplicationContext
import pe.killauru.app.deteccion.dominio.PoliticaDeteccion
import pe.killauru.app.deteccion.dominio.SensoresCelular
import pe.killauru.app.sesion.dominio.RepositorioPreferencias
import javax.inject.Inject

/**
 * FR-008, FR-009 (HU-01 «0 toques»): al abrir la app enciende el servicio de detección si este celular debe detectar
 * (vehículo que detecta, sin «Solo ver el mapa», con permiso de ubicación y con giroscopio). Sin permiso no se enciende: Android no deja
 * arrancar un servicio de ubicación sin él. Dentro del servicio, los sensores siguen las reglas de [PoliticaDeteccion].
 */
internal class EncendedorDeteccion @Inject constructor(
    @ApplicationContext private val context: Context,
    private val prefs: RepositorioPreferencias,
    private val politica: PoliticaDeteccion,
    private val sensores: SensoresCelular,
) {
    suspend fun encenderSiCorresponde() {
        val estado = PoliticaDeteccion.EstadoDeteccion(
            categoria = prefs.obtenerCategoria(),
            soloVerMapa = prefs.obtenerSoloVerMapa(),
            enAhorro = false,
            tienePermiso = tienePermisoUbicacion(),
            tieneGiroscopio = sensores.tieneGiroscopio(),
        )
        if (politica.puedeDetectar(estado)) {
            ContextCompat.startForegroundService(context, Intent(context, ServicioDeteccion::class.java))
        }
    }

    private fun tienePermisoUbicacion() =
        ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
}
