// T110 — grupos de anomalías cercanas (FR-056). El ícono de cada grupo se dibuja a pedido; su nombre lleva
// la severidad más alta del grupo (su color) y la cantidad ya abreviada por MapLibre («12», «1.2k»).

const PREFIJO = 'grupo-'
// Solo lo que produce la capa: severidad 1–5 y `point_count_abbreviated` (dígitos, punto y «k»).
const FORMA = /^grupo-([1-5])-(\d+(?:\.\d)?k?)$/

export interface ClaveGrupo {
  severidad: number
  cantidad: string
}

export function claveGrupo(severidad: number, cantidad: string): string {
  return `${PREFIJO}${severidad}-${cantidad}`
}

export function leerClaveGrupo(clave: string): ClaveGrupo | null {
  const partes = FORMA.exec(clave)
  return partes ? { severidad: Number(partes[1]), cantidad: String(partes[2]) } : null
}

export function esClaveGrupo(clave: string): boolean {
  return clave.startsWith(PREFIJO)
}
