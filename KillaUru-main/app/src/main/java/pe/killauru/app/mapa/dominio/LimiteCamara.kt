package pe.killauru.app.mapa.dominio

import pe.killauru.app.comun.dominio.Coordenada
import pe.killauru.app.comun.dominio.Geodesia

/**
 * Hasta dónde puede alejarse de la PE-28A el centro del mapa. El mapa base descargado es una franja de 5 km a cada
 * lado de la vía (herramientas/cdn/region_corredor.py); más allá sale en blanco. Con el centro a [RADIO_METROS] como
 * máximo, el conductor ve los cerros de al lado sin llegar al borde de la franja.
 *
 * Es una regla pura: la pantalla la aplica cuando la cámara se detiene ([corregir]).
 */
internal class LimiteCamara(private val via: List<Coordenada>) {

    /** El centro permitido más cercano a [centro], o `null` si ya está dentro del radio (o no hay vía todavía). */
    fun corregir(centro: Coordenada): Coordenada? {
        val (enVia, distancia) = masCercano(centro) ?: return null
        if (distancia <= RADIO_METROS) return null
        val proporcion = RADIO_METROS / distancia
        return Coordenada(
            enVia.latitud + (centro.latitud - enVia.latitud) * proporcion,
            enVia.longitud + (centro.longitud - enVia.longitud) * proporcion,
        )
    }

    /** Punto de la vía más cercano a [punto] y su distancia en metros. */
    private fun masCercano(punto: Coordenada): Pair<Coordenada, Double>? =
        via.zipWithNext()
            .map { (inicio, fin) -> Triple(inicio, fin, Geodesia.proyectar(punto, inicio, fin)) }
            .minByOrNull { it.third.distanciaMetros }
            ?.let { (inicio, fin, proyeccion) -> interpolar(inicio, fin, proyeccion.fraccion) to proyeccion.distanciaMetros }

    private fun interpolar(inicio: Coordenada, fin: Coordenada, f: Double) =
        Coordenada(inicio.latitud + f * (fin.latitud - inicio.latitud), inicio.longitud + f * (fin.longitud - inicio.longitud))

    companion object {
        /** 2 km: con la franja de 5 km, queda margen para lo que se ve alrededor del centro al acercarse. */
        const val RADIO_METROS = 2_000.0
    }
}
