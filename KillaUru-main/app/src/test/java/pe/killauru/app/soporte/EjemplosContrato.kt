package pe.killauru.app.soporte

import com.fasterxml.jackson.databind.JsonNode
import com.fasterxml.jackson.databind.node.ObjectNode
import io.swagger.v3.core.util.Json31
import io.swagger.v3.oas.models.Operation
import io.swagger.v3.oas.models.media.MediaType

/** Un `example` del contrato y el esquema que debe cumplir, ambos como JSON. [donde] dice de qué parte del YAML sale. */
internal data class EjemploContrato(val donde: String, val ejemplo: String, val esquema: String)

/**
 * T017 / FR-078: junta TODOS los ejemplos de un contrato (esquemas de `components`, cuerpos de petición y de respuesta,
 * parámetros y cada propiedad suelta) con el esquema al que pertenecen, para validarlos con [ValidadorContrato.validarJson].
 * Un ejemplo que no cumple su esquema engaña a quien programa contra el contrato y a las pruebas que lo usan.
 */
internal object EjemplosContrato {
    private val CLAVES_DE_EJEMPLO = setOf("example", "examples")

    fun de(nombreYaml: String): List<EjemploContrato> {
        val api = ValidadorContrato.abrir(nombreYaml)
        val salida = mutableListOf<EjemploContrato>()
        api.components?.schemas?.forEach { (nombre, esquema) -> recorrer("components.$nombre", arbol(esquema), salida) }
        api.paths?.forEach { (ruta, item) ->
            item.readOperationsMap().forEach { (metodo, operacion) -> deOperacion("$metodo $ruta", operacion, salida) }
        }
        return salida
    }

    private fun deOperacion(donde: String, operacion: Operation, salida: MutableList<EjemploContrato>) {
        operacion.parameters?.forEach { p -> p.schema?.let { recorrer("$donde ?${p.name}", arbol(it), salida) } }
        operacion.requestBody?.content?.forEach { (tipo, media) -> deMedia("$donde petición $tipo", media, salida) }
        operacion.responses?.forEach { (codigo, respuesta) ->
            respuesta.content?.forEach { (tipo, media) -> deMedia("$donde $codigo $tipo", media, salida) }
        }
    }

    private fun deMedia(donde: String, media: MediaType, salida: MutableList<EjemploContrato>) {
        val esquema = media.schema?.let(::arbol) ?: return
        media.example?.let { salida += EjemploContrato(donde, Json31.mapper().writeValueAsString(it), esquema.toString()) }
        media.examples?.forEach { (nombre, ejemplo) ->
            ejemplo.value?.let { salida += EjemploContrato("$donde [$nombre]", Json31.mapper().writeValueAsString(it), esquema.toString()) }
        }
        recorrer(donde, esquema, salida)
    }

    /** Cada nodo del esquema con `example`/`examples` aporta sus ejemplos, validados contra ese mismo nodo sin ellos. */
    private fun recorrer(donde: String, nodo: JsonNode, salida: MutableList<EjemploContrato>) {
        if (nodo is ObjectNode && CLAVES_DE_EJEMPLO.any(nodo::has)) {
            val esquema = nodo.deepCopy().apply { remove(CLAVES_DE_EJEMPLO) }.toString()
            nodo.get("example")?.let { salida += EjemploContrato(donde, it.toString(), esquema) }
            nodo.get("examples")?.filter { nodo.get("examples").isArray }?.forEach { salida += EjemploContrato(donde, it.toString(), esquema) }
        }
        nodo.fields().forEach { (clave, hijo) -> if (clave !in CLAVES_DE_EJEMPLO) recorrer("$donde.$clave", hijo, salida) }
        if (nodo.isArray) nodo.forEachIndexed { i, hijo -> recorrer("$donde[$i]", hijo, salida) }
    }

    private fun arbol(esquema: Any): JsonNode =
        Json31.mapper().valueToTree<JsonNode>(esquema).also(ValidadorContrato::quitarTipoJuntoAConst)
}
