package pe.killauru.app.sincronizacion.datos

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import pe.killauru.app.sincronizacion.dominio.DetectorVueltaRed
import javax.inject.Inject

/** FR-028, FR-036: comprueba la conectividad y avisa cuando vuelve la red (R-009). */
internal class VigiaRed @Inject constructor(@dagger.hilt.android.qualifiers.ApplicationContext private val context: Context) {

    fun hayConexion(): Boolean {
        val cm = context.getSystemService(ConnectivityManager::class.java) ?: return false
        val red = cm.activeNetwork ?: return false
        val caps = cm.getNetworkCapabilities(red) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    /** Llama a [alVolver] cada vez que el celular pasa de no tener red a tenerla, mientras viva el proceso. */
    fun escuchar(alVolver: () -> Unit) {
        val cm = context.getSystemService(ConnectivityManager::class.java) ?: return
        val detector = DetectorVueltaRed(habiaRed = hayConexion())
        cm.registerDefaultNetworkCallback(object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                if (detector.hayRed()) alVolver()
            }

            override fun onLost(network: Network) = detector.sinRed()
        })
    }
}
