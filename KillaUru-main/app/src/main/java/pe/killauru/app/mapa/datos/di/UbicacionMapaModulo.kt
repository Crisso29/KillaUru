package pe.killauru.app.mapa.datos.di

import android.content.Context
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.android.qualifiers.ApplicationContext
import dagger.hilt.components.SingletonComponent
import org.maplibre.android.location.engine.LocationEngine
import org.maplibre.android.location.engine.LocationEngineDefault
import org.maplibre.android.location.engine.LocationEngineProxy
import pe.killauru.app.comun.datos.ubicacion.PlayServices
import pe.killauru.app.mapa.datos.MotorUbicacionGoogle

/**
 * FR-079 (2026-11-30): el punto del mapa usa el proveedor combinado de Google si el celular tiene Play Services;
 * si no, el motor propio de MapLibre. La pantalla solo conoce `LocationEngine`.
 */
@Module
@InstallIn(SingletonComponent::class)
internal object UbicacionMapaModulo {

    @Provides
    fun motorUbicacion(@ApplicationContext context: Context): LocationEngine =
        if (PlayServices.disponible(context)) LocationEngineProxy(MotorUbicacionGoogle(context))
        else LocationEngineDefault.getDefaultLocationEngine(context)
}
