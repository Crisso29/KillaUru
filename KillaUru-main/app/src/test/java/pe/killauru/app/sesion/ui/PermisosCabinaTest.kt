package pe.killauru.app.sesion.ui

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.unit.sp
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import pe.killauru.app.comun.ui.estiloDe
import pe.killauru.app.comun.ui.tema.FuenteTitulos
import pe.killauru.app.comun.ui.tema.KillaUruTema
import kotlin.test.assertEquals

/** Permisos en Cabina: las mismas tres filas de hoy, con la letra de Cabina. Patrón AAA; Robolectric. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class PermisosCabinaTest {
    @get:Rule val compose = createComposeRule()

    private fun mostrar() = compose.setContent {
        KillaUruTema {
            PermisosPantalla(
                tieneUbicacion = true, tieneNotificaciones = false, tieneBateria = false,
                onSolicitarUbicacion = {}, onSolicitarNotificaciones = {}, onSolicitarBateria = {}, onContinuar = {},
            )
        }
    }

    @Test fun `el nombre de cada permiso va en Overpass`() {
        // Arrange
        mostrar()
        // Act
        val estilo = compose.estiloDe("Notificaciones")
        // Assert
        assertEquals(FuenteTitulos, estilo.fontFamily)
    }

    @Test fun `para que sirve y el estado permitido se leen en 16`() {
        // Arrange
        mostrar()
        // Act
        val paraQue = compose.estiloDe("Para que Android no apague la detección en viajes largos.")
        val permitido = compose.estiloDe("Permitido")
        // Assert
        assertEquals(16.sp, paraQue.fontSize)
        assertEquals(16.sp, permitido.fontSize)
    }
}
