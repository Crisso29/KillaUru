/** Punto del lienzo SVG: [x, y]. */
export type Punto = readonly [number, number]

interface Bordes {
  izquierdo: Punto[]
  derecho: Punto[]
}

/** Dirección del eje en el punto `indice` (diferencia entre vecinos), normalizada. */
function direccion(eje: readonly Punto[], indice: number): Punto {
  const anterior = eje[Math.max(indice - 1, 0)]!
  const siguiente = eje[Math.min(indice + 1, eje.length - 1)]!
  const [dx, dy] = [siguiente[0] - anterior[0], siguiente[1] - anterior[1]]
  const largo = Math.hypot(dx, dy) || 1
  return [dx / largo, dy / largo]
}

/**
 * Bordes de la carretera en perspectiva: el ancho baja en línea recta de `anchoCerca` (primer punto, junto al
 * observador) a `anchoLejos` (último punto, al fondo del valle). Cada borde se aparta del eje por su perpendicular.
 */
export function bordesCalzada(eje: readonly Punto[], anchoCerca: number, anchoLejos: number): Bordes {
  const izquierdo: Punto[] = []
  const derecho: Punto[] = []
  eje.forEach(([x, y], indice) => {
    const avance = eje.length > 1 ? indice / (eje.length - 1) : 0
    const mitad = (anchoCerca + (anchoLejos - anchoCerca) * avance) / 2
    const [dx, dy] = direccion(eje, indice)
    izquierdo.push([x + dy * mitad, y - dx * mitad])
    derecho.push([x - dy * mitad, y + dx * mitad])
  })
  return { izquierdo, derecho }
}

/** `cantidad` puntos (al menos 2) repartidos a lo largo de una curva de Bézier cúbica, de su inicio a su final. */
export function muestrearCurva(control: readonly [Punto, Punto, Punto, Punto], cantidad: number): Punto[] {
  return Array.from({ length: cantidad }, (_, indice) => {
    const avance = indice / (cantidad - 1)
    const resto = 1 - avance
    // Pesos de Bernstein: cuánto tira cada punto de control en este avance.
    const pesos = [resto ** 3, 3 * resto ** 2 * avance, 3 * resto * avance ** 2, avance ** 3]
    const sumar = (eje: 0 | 1) => control.reduce((total, punto, orden) => total + pesos[orden]! * punto[eje], 0)
    return [sumar(0), sumar(1)] as Punto
  })
}

/** Trazo SVG cerrado de la calzada: sube por un borde y baja por el otro. */
export function trazoCalzada(eje: readonly Punto[], anchoCerca: number, anchoLejos: number): string {
  const { izquierdo, derecho } = bordesCalzada(eje, anchoCerca, anchoLejos)
  const contorno = [...izquierdo, ...derecho.reverse()]
  return contorno.map(([x, y], indice) => `${indice === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ') + 'Z'
}
