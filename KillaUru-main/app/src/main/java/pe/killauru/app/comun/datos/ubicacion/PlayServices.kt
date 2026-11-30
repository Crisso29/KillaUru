package pe.killauru.app.comun.datos.ubicacion

import android.content.Context
import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.GoogleApiAvailability

/** FR-009: sin Google Play Services (Android sin Google) la app vuelve al GPS de `LocationManagerCompat`. */
internal object PlayServices {
    fun disponible(context: Context): Boolean =
        GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(context) == ConnectionResult.SUCCESS
}
