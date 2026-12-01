// Colores del fondo vivo, tomados del sistema KillaUru: petróleo #0F5C70, noche #040C11, ocre de línea #C9A24A.
// Noche va con el tema oscuro del panel; día, con el claro.

export type Modo = 'noche' | 'dia'

export interface Paleta {
  cieloAlto: string; cieloMedio: string; cieloBajo: string; astro: string; halo: string; horizonte: string
  lejana: string; nieve: string; nieveSombra: string; media: string; cercana: string; colina: string
  niebla: string; suelo: string; sueloLejos: string; asfalto: string; berma: string; linea: string; borde: string
  luzArbol: string; sombraArbol: string; tronco: string; pasto: readonly string[]; vineta: number
}

export const PALETAS: Record<Modo, Paleta> = {
  noche: {
    cieloAlto: '#030A0F', cieloMedio: '#0A2530', cieloBajo: '#1B4C59', astro: '#F4E7BF', halo: '#F4E7BF', horizonte: '#2F6B74',
    lejana: '#2A5361', nieve: '#B4CFD4', nieveSombra: '#3E6672', media: '#1C3D48', cercana: '#12303A', colina: '#0C252C',
    niebla: '#1E4E5A', suelo: '#0A1D21', sueloLejos: '#16404A', asfalto: '#0B1418', berma: '#1A2A2C', linea: '#C9A24A',
    borde: '#7E979C', luzArbol: '#1E4A4E', sombraArbol: '#081A1C', tronco: '#0A1416',
    pasto: ['#0F2B2A', '#123432', '#0C2423', '#16393A'], vineta: 0.55,
  },
  dia: {
    cieloAlto: '#5E9FB3', cieloMedio: '#A9CFD6', cieloBajo: '#EAF2EC', astro: '#FFF8E2', halo: '#FFE9B0', horizonte: '#FFF3D6',
    lejana: '#7FA3AE', nieve: '#F7FAF9', nieveSombra: '#93AEBD', media: '#6A9096', cercana: '#5F877F', colina: '#4A7262',
    niebla: '#D3E5E2', suelo: '#3D6447', sueloLejos: '#8FB39A', asfalto: '#3A4246', berma: '#8A8B78', linea: '#F5C451',
    borde: '#F1F4F2', luzArbol: '#5E8F5C', sombraArbol: '#24493A', tronco: '#3B3328',
    pasto: ['#4E7A4F', '#5C8A55', '#456F48', '#6B9658'], vineta: 0.18,
  },
}

/** Dorado, verde limón, naranja y crema: tan parecidos que de lejos se leen como un solo brillo cálido. */
export const LUCIERNAGAS = ['#F6D77A', '#DDEB8C', '#F2B66E', '#EFE3A0'] as const
