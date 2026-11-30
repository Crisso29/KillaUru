package pe.killauru.app.mapa.ui

import dagger.hilt.EntryPoint
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import org.maplibre.android.location.engine.LocationEngine

/** FR-079: por aquí `UbicacionMapa` recibe el motor de ubicación que elige la capa de datos (Hilt). */
@EntryPoint
@InstallIn(SingletonComponent::class)
internal interface MotorUbicacionEntrada {
    fun motorUbicacion(): LocationEngine
}
