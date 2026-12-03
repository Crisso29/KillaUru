package pe.killauru.grabador

import org.json.JSONObject
import org.junit.Test
import java.time.LocalDate
import kotlin.test.assertEquals

/**
 * Validación del instrumento (ml/protocolo/validacion-instrumento.md): el `meta.json` dice con qué sensor y con qué
 * GPS se midió, para saber qué celular validó cada prueba; la prueba del instrumento se graba como recorrido R00.
 * Patrón AAA.
 */
class InstrumentoGrabadorTest {
    private val aparato = Aparato(marcaModelo = "Samsung SM-A356E", ramGb = 8, android = "15")
    private val formulario = FormularioGrabacion(
        recorrido = "R03", celular = "C2", vehiculo = "V1", soporteTipo = "rejilla",
        soportePosicion = "centro-tablero", sentido = "VinchosAyacucho", anioLanzamiento = 2024,
    )
    private val acelerometro = FichaSensor("LSM6DSO Accelerometer", "STMicroelectronics", 0.0023956299f, 78.4532f, 2_000)

    @Test fun `el meta json lleva la ficha de cada sensor`() {
        // Arrange
        val meta = formulario.metadatos(LocalDate.of(2026, 12, 3), aparato, "1.1.0",
            sensores = mapOf("acelerometro" to acelerometro))
        // Act
        val ficha = JSONObject(meta.toJson()).getJSONObject("sensores").getJSONObject("acelerometro")
        // Assert
        assertEquals("LSM6DSO Accelerometer", ficha.getString("nombre"))
        assertEquals("STMicroelectronics", ficha.getString("fabricante"))
        assertEquals(0.0023956299, ficha.getDouble("resolucion"), 1e-9)
        assertEquals(78.4532, ficha.getDouble("rangoMaximo"), 1e-4)
        assertEquals(2_000, ficha.getInt("retardoMinimoUs"))
    }

    @Test fun `el meta json dice que proveedor de ubicacion se uso`() {
        // Arrange
        val meta = formulario.metadatos(LocalDate.of(2026, 12, 3), aparato, "1.1.0", gpsProveedor = "fused")
        // Act
        val parametros = JSONObject(meta.toJson()).getJSONObject("parametros")
        // Assert
        assertEquals("fused", parametros.getString("gpsProveedor"))
    }

    @Test fun `la prueba del instrumento se graba como recorrido R00`() {
        // Arrange
        val prueba = formulario.paraPruebaDeInstrumento()
        // Act
        val id = prueba.grabacionId(LocalDate.of(2026, 12, 3))
        // Assert
        assertEquals("20261203-R00-C2", id)
    }
}
