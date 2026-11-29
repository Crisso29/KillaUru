package pe.killauru.app.mapa.dominio

import kotlin.test.Test
import kotlin.test.assertEquals

/**
 * T132, T133 · FR-079, FR-080: dónde mira el mapa al dibujarse (al abrirlo o tras girar el celular) y si sigue al
 * conductor. Se vuelve a donde estaba; la primera vez, a toda la vía. Seguir necesita el permiso de ubicación.
 */
class VistaInicialMapaTest {

    private val antes = CamaraMapa(lat = -13.2, lon = -74.3, zoom = 14.5, rumbo = 30.0)

    @Test
    fun `siguiendo y con permiso, vuelve a donde estaba y sigue al conductor`() {
        // Arrange
        val siguiendo = true

        // Act
        val inicio = vistaInicial(guardada = antes, siguiendo = siguiendo, hayPermiso = true)

        // Assert
        assertEquals(VistaInicial(camara = antes, seguir = true), inicio)
    }

    @Test
    fun `al girar el celular sin seguir, vuelve exactamente a donde estaba`() {
        // Arrange: el usuario movió el mapa con el dedo y luego giró el celular.
        val siguiendo = false

        // Act
        val inicio = vistaInicial(guardada = antes, siguiendo = siguiendo, hayPermiso = true)

        // Assert
        assertEquals(VistaInicial(camara = antes, seguir = false), inicio)
    }

    @Test
    fun `sin permiso de ubicación no puede seguir`() {
        // Arrange
        val hayPermiso = false

        // Act
        val inicio = vistaInicial(guardada = antes, siguiendo = true, hayPermiso = hayPermiso)

        // Assert
        assertEquals(VistaInicial(camara = antes, seguir = false), inicio)
    }

    @Test
    fun `la primera vez muestra toda la vía`() {
        // Arrange
        val guardada: CamaraMapa? = null

        // Act
        val inicio = vistaInicial(guardada = guardada, siguiendo = false, hayPermiso = true)

        // Assert: sin cámara guardada = encuadrar la PE-28A.
        assertEquals(VistaInicial(camara = null, seguir = false), inicio)
    }
}
