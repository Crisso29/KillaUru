package pe.killauru.grabador

import org.json.JSONObject
import org.junit.Test
import java.time.LocalDate
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

/**
 * T019 / FR-002, FR-003, FR-005 y `formato-grabacion.md`: lo que el equipo llena antes de grabar (recorrido, celular,
 * soporte, sentido) da el nombre de la carpeta y el `meta.json`; un valor fuera de la lista no deja grabar. Patrón AAA.
 */
class FormularioGrabacionTest {
    private val aparato = Aparato(marcaModelo = "Samsung SM-A356E", ramGb = 8, android = "15")

    private fun formulario(soporte: String = "rejilla", recorrido: String = "R03") = FormularioGrabacion(
        recorrido = recorrido, celular = "C2", vehiculo = "V1", soporteTipo = soporte,
        soportePosicion = "centro-tablero", sentido = "VinchosAyacucho", anioLanzamiento = 2024,
    )

    @Test fun `la carpeta se llama fecha recorrido y celular`() {
        // Arrange + Act
        val id = formulario().grabacionId(LocalDate.of(2026, 10, 26))
        // Assert
        assertEquals("20261026-R03-C2", id)
    }

    @Test fun `el meta json lleva lo llenado y los datos del celular sin identificarlo`() {
        // Arrange
        val meta = formulario().metadatos(LocalDate.of(2026, 10, 26), aparato, grabadorVersion = "1.0.0")
        // Act
        val json = JSONObject(meta.toJson())
        // Assert
        assertEquals("20261026-R03-C2", json.getString("grabacionId"))
        assertEquals("2026-10-26", json.getString("fecha"))
        assertEquals("VinchosAyacucho", json.getJSONObject("tramo").getString("sentido"))
        assertEquals(268.0, json.getJSONObject("tramo").getDouble("kmInicio"))
        assertEquals(335.073, json.getJSONObject("tramo").getDouble("kmFin"))
        assertEquals("rejilla", json.getJSONObject("soporte").getString("tipo"))
        assertEquals("Samsung SM-A356E", json.getJSONObject("celular").getString("marcaModelo"))
        assertEquals(2024, json.getJSONObject("celular").getInt("anioLanzamiento"))
    }

    @Test fun `un formulario bien llenado no tiene errores`() {
        // Arrange + Act
        val errores = formulario().errores()
        // Assert
        assertTrue(errores.isEmpty())
    }

    @Test fun `un soporte fuera de la lista o un recorrido mal escrito no dejan grabar`() {
        // Arrange + Act
        val soporte = formulario(soporte = "bolsillo").errores()
        val recorrido = formulario(recorrido = "3").errores()
        // Assert
        assertFalse(soporte.isEmpty())
        assertFalse(recorrido.isEmpty())
    }

    @Test fun `solo se inicia o detiene con el vehiculo detenido`() {
        // Arrange + Act + Assert (FR-002; en marcha = más de 5 km/h como RN-03)
        assertTrue(VehiculoDetenido.sePuedeTocar(velocidadKmh = 0.5f))
        assertFalse(VehiculoDetenido.sePuedeTocar(velocidadKmh = 5f))
        assertFalse(VehiculoDetenido.sePuedeTocar(velocidadKmh = 30f))
    }

    @Test fun `detenido se puede parar aunque el gps marque unos km por hora de ruido`() {
        // Arrange: con el carro parado, el GPS del C1 marcó entre 0 y 3,4 km/h (grabación 20261203-R01-C1)
        val ruidoDelGps = 3.4f
        // Act
        val sePuede = VehiculoDetenido.sePuedeTocar(ruidoDelGps)
        // Assert
        assertTrue(sePuede)
    }
}
