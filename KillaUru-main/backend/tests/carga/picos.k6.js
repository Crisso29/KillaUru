// Picos (T075, EQ-06): un feriado largo, 600 colectivos recuperan la señal en Rumichaca a la vez y sincronizan.
// Cada celular hace lo que la app (001/T088): espera 0…ReanudarSincronizacionSegundosMax y sube sus 10 lotes
// seguidos; si el servidor responde 503 con Retry-After, espera eso (+0…25 %) y reenvía el mismo lote (FR-035).
// Antes cada VU mandaba lotes sin pausa durante un minuto: ningún celular hace eso.
// LOTES = lotes por celular. 10 es el peor caso (lo máximo que la app toma por sincronización: una semana
// sin señal); un viaje Pisco–Ayacucho de ~6 h a ~16 detecciones por hora (diseño §3.6) son 2.
//   k6 run picos.k6.js              → peor caso, 600 × 10 lotes = 300 000 eventos
//   k6 run -e LOTES=2 picos.k6.js   → viaje típico
import { sincronizarAlRecuperarSenal, umbralesComunes } from './comun.js';

const LOTES = Number(__ENV.LOTES || 10);

export const options = {
  scenarios: {
    recuperan_la_senal: { executor: 'per-vu-iterations', vus: 600, iterations: 1, maxDuration: '5m', exec: 'sincronizar' },
  },
  thresholds: { ...umbralesComunes },
};

export function sincronizar() {
  sincronizarAlRecuperarSenal(LOTES);
}
