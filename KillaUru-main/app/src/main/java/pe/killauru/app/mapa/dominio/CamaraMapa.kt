package pe.killauru.app.mapa.dominio

/** T133 · FR-080: dónde mira el mapa (centro, acercamiento y giro), para volver ahí después de girar el celular. */
internal data class CamaraMapa(val lat: Double, val lon: Double, val zoom: Double, val rumbo: Double)
