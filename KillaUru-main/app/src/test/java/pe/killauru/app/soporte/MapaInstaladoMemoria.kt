package pe.killauru.app.soporte

import pe.killauru.app.mapa.dominio.ArchivoMapa
import pe.killauru.app.mapa.dominio.ArchivosMapa
import pe.killauru.app.mapa.dominio.ManifiestoMapa
import pe.killauru.app.mapa.dominio.TipoArchivoMapa

/** Doble de [ArchivosMapa] para pantallas: solo dice qué mapa hay en el celular (o ninguno). */
internal class MapaInstaladoMemoria(var manifiesto: ManifiestoMapa? = null) : ArchivosMapa {
    override suspend fun instalado() = manifiesto
    override suspend fun etag(): String? = null
    override suspend fun descargar(archivo: ArchivoMapa, alProgresar: (Long) -> Unit) = false
    override suspend fun activar(manifiesto: ManifiestoMapa, etag: String?) { this.manifiesto = manifiesto }

    companion object {
        /** Un mapa v1 de 2,4 MB en total, como el de la CDN de la demo. */
        fun version1() = MapaInstaladoMemoria(
            ManifiestoMapa("1", publicadoUtcMs = 0L, atribucion = "© OpenStreetMap", archivos = listOf(
                ArchivoMapa(TipoArchivoMapa.PMTILES, "1", "https://cdn.killauru.app/mapa/corredor-pe28a.v1.pmtiles", 2_516_582L, "0".repeat(64)),
            )),
        )
    }
}
