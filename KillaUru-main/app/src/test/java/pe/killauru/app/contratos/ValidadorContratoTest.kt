package pe.killauru.app.contratos

import org.junit.Test
import pe.killauru.app.soporte.EjemplosContrato
import pe.killauru.app.soporte.ValidadorContrato
import kotlin.test.assertTrue

/**
 * T017 / FR-078: los contratos que la app usa están, se pueden leer y sus ejemplos cumplen su propio esquema. Las
 * pruebas de contrato de la app (mapa, lotes, identidad, CDN) toman esos ejemplos como respuestas del servidor: un
 * ejemplo inválido haría pasar una prueba contra algo que el servidor real nunca enviaría.
 */
class ValidadorContratoTest {
    private val contratos = listOf(
        "001-plataforma-backend/contracts/plataforma.openapi.yaml",
        "003-modulo-identidad-accesos/contracts/identidad.openapi.yaml",
        "005-modulo-ingesta/contracts/ingesta.openapi.yaml",
        "006-modulo-consulta-mapa/contracts/mapa.openapi.yaml",
        "008-app-android/contracts/cdn.openapi.yaml",
    )

    @Test
    fun `todos los contratos esperados existen y se pueden parsear`() {
        // Arrange
        val faltantes = contratos.filterNot(ValidadorContrato::estaPresente)
        // Act / Assert
        assertTrue(faltantes.isEmpty(), "Faltan contratos: $faltantes. Ejecutar copiarContratos.")
        contratos.forEach { nombre ->
            val resultado = runCatching { ValidadorContrato.cargarYaml(nombre) }
            assertTrue(resultado.isSuccess, "No se pudo parsear '$nombre': ${resultado.exceptionOrNull()?.message}")
        }
    }

    @Test
    fun `cada ejemplo de cada contrato cumple su esquema`() {
        // Arrange
        val porContrato = contratos.associateWith(EjemplosContrato::de)

        // Act
        val errores = porContrato.flatMap { (nombre, ejemplos) ->
            ejemplos.flatMap { e -> ValidadorContrato.validarJson(e.ejemplo, e.esquema).map { "$nombre ${e.donde}: $it" } }
        }

        // Assert: cada contrato aporta ejemplos (si no, la prueba pasaría sin revisar nada) y todos son válidos.
        val conteo = porContrato.mapValues { it.value.size }
        assertTrue(conteo.values.all { it > 0 }, "Contratos sin ejemplos: $conteo")
        assertTrue(errores.isEmpty(), "Ejemplos que no cumplen su esquema ($conteo):\n${errores.joinToString("\n")}")
    }
}
