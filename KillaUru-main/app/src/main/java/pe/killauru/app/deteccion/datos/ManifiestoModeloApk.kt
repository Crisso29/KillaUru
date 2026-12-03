package pe.killauru.app.deteccion.datos

import org.json.JSONObject

/**
 * FR-011: el manifiesto del modelo que viene en el APK (`assets/modelo/manifiesto.json`, formato de 009) sirve si trae
 * el umbral del prefiltro y el archivo del modelo existe. Es la misma clave que lee [DeteccionModulo].
 */
internal object ManifiestoModeloApk {
    fun valido(texto: String, existeArchivo: (String) -> Boolean): Boolean = runCatching {
        val json = JSONObject(texto)
        json.getJSONObject("prefiltro").getDouble("umbralPicoAPicoVerticalMs2")
        existeArchivo(json.getString("archivo"))
    }.getOrDefault(false)
}
