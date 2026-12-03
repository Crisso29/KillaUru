package pe.killauru.app.comun.ui

import android.graphics.Bitmap
import android.graphics.Canvas
import androidx.activity.ComponentActivity
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import pe.killauru.app.comun.ui.tema.KillaUruTema
import pe.killauru.app.comun.ui.tema.Paleta
import pe.killauru.app.mapa.ui.DetallePantalla
import pe.killauru.app.sesion.ui.VerificarCorreoPantalla
import kotlin.test.assertEquals

/**
 * Cabina: todas las pantallas van sobre el mismo marco casi negro (antes unas eran gris superficie y otras negras).
 * Se mira el color del borde izquierdo, a media altura, donde no hay texto. Patrón AAA; Robolectric con dibujo real.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class FondoCabinaTest {
    @get:Rule val compose = createAndroidComposeRule<ComponentActivity>()

    private fun colorDelBorde(pantalla: @Composable () -> Unit): Color {
        compose.setContent { KillaUruTema { pantalla() } }
        compose.waitForIdle()
        val vista = compose.activity.window.decorView
        val dibujo = Bitmap.createBitmap(vista.width, vista.height, Bitmap.Config.ARGB_8888)
        vista.draw(Canvas(dibujo))
        return Color(dibujo.getPixel(1, vista.height / 2))
    }

    @Test fun `una pantalla con encabezado va sobre el marco casi negro`() {
        // Arrange + Act
        val color = colorDelBorde { PantallaApp("Crear cuenta") {} }
        // Assert
        assertEquals(Paleta.oscura.marco, color)
    }

    @Test fun `el formulario simple va sobre el marco casi negro`() {
        // Arrange + Act
        val color = colorDelBorde { MarcoFormulario {} }
        // Assert
        assertEquals(Paleta.oscura.marco, color)
    }

    @Test fun `revisa tu correo va sobre el marco casi negro`() {
        // Arrange + Act
        val correo = colorDelBorde { VerificarCorreoPantalla("a@b.pe", false, {}, {}) }
        // Assert
        assertEquals(Paleta.oscura.marco, correo)
    }

    @Test fun `el detalle del bache va sobre el marco casi negro`() {
        // Arrange + Act
        val color = colorDelBorde { DetallePantalla("a1") }
        // Assert
        assertEquals(Paleta.oscura.marco, color)
    }
}
