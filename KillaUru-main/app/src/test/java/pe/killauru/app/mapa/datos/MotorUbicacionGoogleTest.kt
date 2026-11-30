package pe.killauru.app.mapa.datos

import android.location.Location
import com.google.android.gms.location.LocationResult
import org.junit.Test
import org.junit.runner.RunWith
import org.maplibre.android.location.engine.LocationEngineCallback
import org.maplibre.android.location.engine.LocationEngineResult
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import kotlin.test.assertEquals

/** FR-079 (2026-11-30): el punto del mapa recibe las posiciones del motor de Google, igual que la detección. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class MotorUbicacionGoogleTest {

    private class CallbackAnotador : LocationEngineCallback<LocationEngineResult> {
        val recibidas = mutableListOf<Location>()
        override fun onSuccess(result: LocationEngineResult) { recibidas += result.locations }
        override fun onFailure(exception: Exception) = Unit
    }

    @Test
    fun `cada posicion de Google llega al punto del mapa`() {
        // Arrange
        val anotador = CallbackAnotador()
        val posicion = Location("fused").apply { latitude = -13.16; longitude = -74.22; accuracy = 4f }
        val oyente = MotorUbicacionGoogle.oyentePara(anotador)

        // Act
        oyente.onLocationResult(LocationResult.create(listOf(posicion)))

        // Assert
        assertEquals(listOf(posicion), anotador.recibidas)
    }
}
