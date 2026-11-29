package pe.killauru.app.mapa.dominio

import org.junit.Test
import pe.killauru.app.comun.dominio.Coordenada
import pe.killauru.app.comun.dominio.Geodesia
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

/**
 * El mapa base descargado es una franja de 5 km alrededor de la PE-28A (herramientas/cdn/region_corredor.py):
 * fuera de ella el mapa sale en blanco. El centro de la cámara puede alejarse de la vía hasta [LimiteCamara.RADIO_METROS];
 * si se pasa, vuelve al borde de ese radio, en la misma dirección en que el conductor arrastró el mapa.
 */
class LimiteCamaraTest {
    // Vía recta de oeste a este sobre la latitud -13 (0,1° ≈ 10,8 km)
    private val limite = LimiteCamara(listOf(Coordenada(-13.0, -75.0), Coordenada(-13.0, -74.9)))

    @Test
    fun `sobre la via la camara no se corrige`() {
        // Act
        val corregida = limite.corregir(Coordenada(-13.0, -74.95))

        // Assert
        assertNull(corregida)
    }

    @Test
    fun `a 1 km de la via se ven los cerros y no se corrige`() {
        // Act: 0,009° de latitud ≈ 1 km al sur
        val corregida = limite.corregir(Coordenada(-13.009, -74.95))

        // Assert
        assertNull(corregida)
    }

    @Test
    fun `a 10 km de la via vuelve al borde del radio en la misma direccion`() {
        // Arrange: 0,09° ≈ 10 km al norte
        val lejos = Coordenada(-12.91, -74.95)

        // Act
        val corregida = assertNotNull(limite.corregir(lejos))

        // Assert: queda al norte de la vía, a RADIO_METROS de ella y sin moverse de este a oeste.
        val distancia = Geodesia.distanciaMetros(Coordenada(-13.0, -74.95), corregida)
        assertEquals(LimiteCamara.RADIO_METROS, distancia, 20.0)
        assertTrue(corregida.latitud > -13.0)
        assertEquals(-74.95, corregida.longitud, 1e-6)
    }

    @Test
    fun `pasado el final de la via se mide desde su extremo`() {
        // Arrange: 20 km al este del último punto
        val alEste = Coordenada(-13.0, -74.7)

        // Act
        val corregida = assertNotNull(limite.corregir(alEste))

        // Assert
        assertEquals(LimiteCamara.RADIO_METROS, Geodesia.distanciaMetros(Coordenada(-13.0, -74.9), corregida), 20.0)
        assertTrue(corregida.longitud > -74.9)
    }

    @Test
    fun `en una via con curva se mide desde el tramo mas cercano`() {
        // Arrange: la vía va al este y luego dobla al norte. Un centro a ~1 km del segundo tramo (y a más de 5 km del
        // primero) y otro a ~1 km del primero (y a más de 9 km del segundo): los dos deben quedarse donde están.
        val enL = LimiteCamara(listOf(Coordenada(-13.0, -75.0), Coordenada(-13.0, -74.9), Coordenada(-12.9, -74.9)))

        // Act
        val juntoAlSegundo = enL.corregir(Coordenada(-12.95, -74.89))
        val juntoAlPrimero = enL.corregir(Coordenada(-13.009, -74.99))

        // Assert
        assertNull(juntoAlSegundo)
        assertNull(juntoAlPrimero)
    }

    @Test
    fun `sin via no hay limite`() {
        // Act / Assert: antes de descargar la vía no se corrige nada
        assertNull(LimiteCamara(emptyList()).corregir(Coordenada(0.0, 0.0)))
    }
}
