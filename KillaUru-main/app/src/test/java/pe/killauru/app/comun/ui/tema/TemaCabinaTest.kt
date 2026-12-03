package pe.killauru.app.comun.ui.tema

import androidx.compose.material3.MaterialTheme
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.test.junit4.createComposeRule
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import kotlin.test.assertEquals

/**
 * Dirección «Cabina» (elegida el 2026-12-02): la app se ve siempre oscura, como el panel en oscuro, para mirarla un
 * segundo al manejar. Las pantallas van sobre el marco casi negro; el menta (killa) es solo para la acción.
 * Patrón AAA; Robolectric con el celular en modo claro para probar que no sigue al sistema.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33], qualifiers = "notnight")
class TemaCabinaTest {
    @get:Rule val compose = createComposeRule()

    @Test fun `la app se ve oscura aunque el celular este en modo claro`() {
        // Arrange
        var fondo = Color.Unspecified
        var marca = Color.Unspecified
        // Act
        compose.setContent {
            KillaUruTema {
                fondo = MaterialTheme.colorScheme.background
                marca = MaterialTheme.colorScheme.primary
            }
        }
        // Assert
        assertEquals(Paleta.oscura.marco, fondo)
        assertEquals(Paleta.oscura.killa, marca)
    }

    @Test fun `las pantallas van sobre el marco casi negro y las tarjetas un tono arriba`() {
        // Arrange + Act
        val esquema = Paleta.oscura.esquemaMaterial(oscuro = true)
        // Assert
        assertEquals(Color(0xFF0B0D0E), esquema.background)
        assertEquals(Paleta.oscura.superficie, esquema.surface)
    }
}
