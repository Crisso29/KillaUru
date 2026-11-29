package pe.killauru.app.mapa.dominio

/**
 * T132, T133 · FR-079, FR-080: cómo se dibuja el mapa al abrirlo o tras girar el celular.
 * @property camara a dónde volver; null = encuadrar toda la PE-28A (la primera vez).
 * @property seguir si la cámara sigue al conductor (necesita el permiso de ubicación).
 */
internal data class VistaInicial(val camara: CamaraMapa?, val seguir: Boolean)

internal fun vistaInicial(guardada: CamaraMapa?, siguiendo: Boolean, hayPermiso: Boolean) =
    VistaInicial(camara = guardada, seguir = siguiendo && hayPermiso)
