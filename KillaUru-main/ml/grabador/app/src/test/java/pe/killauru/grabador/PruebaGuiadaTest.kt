package pe.killauru.grabador

import org.junit.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

/**
 * La prueba guiada del instrumento (ml/config/instrumento.yaml): 5 s para acomodar el celular y luego se mide cada
 * paso; al empezar cada medición se pone la marca `prueba-<paso>` que lee `validar-instrumento`. Patrón AAA.
 */
class PruebaGuiadaTest {

    @Test fun `tiene los ocho pasos con las duraciones de la config de ml`() {
        // Arrange + Act
        val pasos = PruebaGuiada.PASOS.map { it.nombre to it.duracionS }
        // Assert
        assertEquals(listOf("quieto" to 60, "z-arriba" to 10, "z-abajo" to 10, "x-arriba" to 10, "x-abajo" to 10,
            "y-arriba" to 10, "y-abajo" to 10, "giro" to 15), pasos)
        assertEquals(199, PruebaGuiada.DURACION_TOTAL_S) // 8 pasos × 8 s de acomodar + 135 s de medir
    }

    @Test fun `al empezar hay 8 segundos para acomodar el celular y oir la instruccion`() {
        // Arrange + Act
        val momento = PruebaGuiada.momento(0L)
        // Assert
        assertEquals("quieto", momento.paso?.nombre)
        assertEquals(FasePrueba.ACOMODAR, momento.fase)
        assertEquals(8, momento.restanteS)
    }

    @Test fun `despues de acomodar se mide el paso`() {
        // Arrange: 8 s de acomodar + 60 de quieto + 8 de acomodar + 2 de medir
        val ms = (8 + 60 + 8 + 2) * 1_000L
        // Act
        val momento = PruebaGuiada.momento(ms)
        // Assert
        assertEquals("z-arriba", momento.paso?.nombre)
        assertEquals(FasePrueba.MEDIR, momento.fase)
        assertEquals(8, momento.restanteS)
    }

    @Test fun `al pasar el final la prueba termina`() {
        // Arrange + Act
        val momento = PruebaGuiada.momento(199_000L)
        // Assert
        assertNull(momento.paso)
        assertEquals(FasePrueba.TERMINADA, momento.fase)
    }

    @Test fun `la marca se pone justo cuando empieza a medir el paso`() {
        // Arrange: el reloj de la pantalla avanza de 7,9 s a 8,1 s
        val (antes, ahora) = 7_900L to 8_100L
        // Act
        val marcas = PruebaGuiada.marcasEntre(antes, ahora)
        // Assert
        assertEquals(listOf("prueba-quieto"), marcas)
    }

    @Test fun `si el reloj salta varios pasos no se pierde ninguna marca`() {
        // Arrange
        val (antes, ahora) = 0L to 100_000L // marcas en 8, 76 y 94 s
        // Act
        val marcas = PruebaGuiada.marcasEntre(antes, ahora)
        // Assert
        assertEquals(listOf("prueba-quieto", "prueba-z-arriba", "prueba-z-abajo"), marcas)
    }

    @Test fun `al acomodar la voz dice el numero de paso y que hacer`() {
        // Arrange: boca abajo no se ve la pantalla
        val paso = PruebaGuiada.PASOS[2]
        // Act
        val voz = PruebaGuiada.vozAlAcomodar(paso)
        // Assert
        assertEquals("Paso 3 de 8. Boca abajo: la pantalla mira a la mesa.", voz)
    }

    @Test fun `al terminar la voz lo dice`() {
        // Arrange + Act
        val voz = PruebaGuiada.VOZ_FIN
        // Assert
        assertEquals("Listo. Prueba terminada. Ya puedes tomar el celular.", voz)
    }
}
