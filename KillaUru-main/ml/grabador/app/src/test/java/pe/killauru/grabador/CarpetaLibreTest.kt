package pe.killauru.grabador

import org.json.JSONObject
import org.junit.Test
import java.time.LocalDate
import kotlin.test.assertEquals

/**
 * Dos grabaciones (o dos pruebas del instrumento) el mismo día con el mismo recorrido y celular no deben compartir
 * carpeta: antes la segunda borraba la primera. La segunda se llama `…-2`, la tercera `…-3`. Patrón AAA.
 */
class CarpetaLibreTest {
    private val hoy = LocalDate.of(2026, 12, 3)
    private val prueba = FormularioGrabacion(
        recorrido = "R03", celular = "C1", vehiculo = "V1", soporteTipo = "rejilla",
        soportePosicion = "centro-tablero", sentido = "AyacuchoVinchos", anioLanzamiento = 2024,
    ).paraPruebaDeInstrumento()

    @Test fun `la primera prueba del dia usa el nombre de siempre`() {
        // Arrange
        val existentes = emptySet<String>()
        // Act
        val id = prueba.grabacionId(hoy) { it in existentes }
        // Assert
        assertEquals("20261203-R00-C1", id)
    }

    @Test fun `si ya hay pruebas ese dia la nueva no borra ninguna`() {
        // Arrange
        val existentes = setOf("20261203-R00-C1", "20261203-R00-C1-2")
        // Act
        val id = prueba.grabacionId(hoy) { it in existentes }
        // Assert
        assertEquals("20261203-R00-C1-3", id)
    }

    @Test fun `el meta json lleva el mismo nombre que la carpeta`() {
        // Arrange
        val id = prueba.grabacionId(hoy) { it == "20261203-R00-C1" }
        // Act
        val meta = JSONObject(prueba.metadatos(hoy, Aparato("samsung SM-A356E", 8, "14"), "1.1.3", grabacionId = id).toJson())
        // Assert
        assertEquals("20261203-R00-C1-2", meta.getString("grabacionId"))
    }
}
