// FR-021 — las letras del mapa (nombres de pueblos) las sirve el propio panel, en public/fuentes, como la app (008).
// El estilo del CDN las pide a protomaps.github.io, que la CSP no permite; sin letras, MapLibre descarta las teselas
// enteras y el mapa queda vacío. Reglas puras, sin MapLibre.

export const RUTA_GLIFOS = '/fuentes/{fontstack}/{range}.pbf'

/** El mismo estilo, pero con las letras pedidas al origen del panel. */
export function conGlifosPropios<T extends { glyphs?: string }>(estilo: T, origen: string): T {
  return { ...estilo, glyphs: `${origen}${RUTA_GLIFOS}` }
}
