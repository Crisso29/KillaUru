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

/** «¿Creas una cuenta gratis?» en Cabina: la misma comparación de hoy, con la letra de Cabina. Patrón AAA; Robolectric. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class CuentaONoCabinaTest {
    @get:Rule val compose = createComposeRule()

    private fun mostrar() = compose.setContent {
        KillaUruTema { CuentaONoPantalla(onCrearCuenta = {}, onContinuarSinCuenta = {}, onYaTengoCuenta = {}) }
    }

    @Test fun `el titulo de cada columna va en Overpass`() {
        // Arrange
        mostrar()
        // Act
        val estilo = compose.estiloDe("Con cuenta")
        // Assert
        assertEquals(FuenteTitulos, estilo.fontFamily)
    }

    @Test fun `lo que incluye cada columna se lee en 16`() {
        // Arrange
        mostrar()
        // Act
        val estilo = compose.estiloDe("Los 333 km")
        // Assert
        assertEquals(16.sp, estilo.fontSize)
    }

    @Test fun `los enlaces del pie usan la letra de los botones`() {
        // Arrange
        mostrar()
        // Act
        val seguir = compose.estiloDe("Seguir sin cuenta")
        val yaTengo = compose.estiloDe("Ya tengo cuenta")
        // Assert
        assertEquals(18.sp, seguir.fontSize)
        assertEquals(18.sp, yaTengo.fontSize)
    }
}
