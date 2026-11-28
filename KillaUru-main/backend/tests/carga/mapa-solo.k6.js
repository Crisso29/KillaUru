// Micro-prueba del mapa (006/T034, 2026-11-28): 50 usuarios consultando sin pausa durante 30 s, para medir cuántas
// consultas por segundo aguanta la API armando el GeoJSON. Con -e ETAG='"..."' manda If-None-Match y mide el 304.
//   k6 run -e KU_URL_PRUEBAS=http://localhost:18080 mapa-solo.k6.js
//   k6 run -e ETAG="$(curl -sI .../api/v1/anomalies | grep -i etag | cut -d' ' -f2)" mapa-solo.k6.js
import http from 'k6/http';
import { check } from 'k6';

const URL = __ENV.KU_URL_PRUEBAS || 'http://localhost:18080';
const ETAG = __ENV.ETAG;
const esperado = ETAG ? 304 : 200;

export const options = { vus: 50, duration: '30s', summaryTrendStats: ['avg', 'med', 'p(95)', 'max'] };

export default function () {
  const cabeceras = { 'X-KillaUru-Seudonimo': `00000000-0000-4000-8000-${String(__VU).padStart(12, '0')}` };
  if (ETAG) cabeceras['If-None-Match'] = ETAG.trim();
  const r = http.get(`${URL}/api/v1/anomalies`, { headers: cabeceras });
  check(r, { [`mapa ${esperado}`]: (x) => x.status === esperado });
}
