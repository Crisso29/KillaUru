// Diseño 2026-12 — filtros, leyenda y panel flotan encima del mapa. Cuánto tapa cada tarjeta y desde qué borde, para
// que el mapa encuadre y centre solo en la parte libre. Reglas puras, sin MapLibre.

/** Una tarjeta, en píxeles desde la esquina superior izquierda del mapa. */
export interface Caja { left: number; top: number; right: number; bottom: number }
export interface Margenes { top: number; right: number; bottom: number; left: number }

type Lado = keyof Margenes

/** Lo mínimo que queda libre en cada sentido, aunque las tarjetas tapen más (ventana angosta). */
const LIBRE_MINIMO = 1 / 3

/** Lo que tapa una tarjeta desde cada borde: la banda entera de ese borde hasta el otro lado de la tarjeta. */
function tapadoDesde(ancho: number, alto: number, caja: Caja): Record<Lado, { margen: number; area: number }> {
  return {
    left: { margen: caja.right, area: caja.right * alto },
    right: { margen: ancho - caja.left, area: (ancho - caja.left) * alto },
    top: { margen: caja.bottom, area: caja.bottom * ancho },
    bottom: { margen: alto - caja.top, area: (alto - caja.top) * ancho },
  }
}

/**
 * Cada tarjeta tapa desde el borde que menos mapa le quita: el panel alto de la derecha tapa desde la derecha, la
 * leyenda baja desde abajo. Si las tarjetas dejan menos de un tercio libre, los márgenes se achican en proporción.
 */
export function margenesTapados({ ancho, alto }: { ancho: number; alto: number }, cajas: readonly Caja[]): Margenes {
  const margenes: Margenes = { top: 0, right: 0, bottom: 0, left: 0 }
  for (const caja of cajas) {
    const opciones = Object.entries(tapadoDesde(ancho, alto, caja)) as [Lado, { margen: number; area: number }][]
    const [lado, { margen }] = opciones.reduce((mejor, opcion) => (opcion[1].area < mejor[1].area ? opcion : mejor))
    margenes[lado] = Math.max(margenes[lado], margen)
  }
  return dejarLibre(margenes, ancho, alto)
}

function dejarLibre(margenes: Margenes, ancho: number, alto: number): Margenes {
  const enX = Math.min(1, (ancho * (1 - LIBRE_MINIMO)) / (margenes.left + margenes.right || 1))
  const enY = Math.min(1, (alto * (1 - LIBRE_MINIMO)) / (margenes.top + margenes.bottom || 1))
  return { top: margenes.top * enY, right: margenes.right * enX, bottom: margenes.bottom * enY, left: margenes.left * enX }
}
