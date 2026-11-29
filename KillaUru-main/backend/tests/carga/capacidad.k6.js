// Capacidad: ¿cuántos celulares MANEJANDO A LA VEZ aguanta el servidor? (pedido del autor, 2026-11-29)
// Cada escalón simula N celulares en ruta con el ritmo de la app y se sostiene ESCALON_S segundos:
//   - EVENTOS_HORA detecciones por hora (diseño §3.6 y RN-15: ~16), subidas en LOTES_HORA lotes;
//   - MAPA_HORA consultas del mapa por hora (IntervaloActualizacionAnomaliasMin = 15 → 4), con ETag.
// No usa VUs fijos sino llegadas por segundo (constant-arrival-rate): N celulares = N × LOTES_HORA / 3 600 lotes/s.
// Cada lote es de un celular distinto (seudónimo nuevo) que va a 40–90 km/h por la PE-28A: el servidor no lo
// descarta por VelocidadImposible ni por el tope de RN-15.
// Se aguanta un escalón si: lote p95 < 300 ms (RNF-02), mapa p95 < 250 ms (RNF-01), errores < 1 % y la cola de
// procesamiento no crece (eso lo mide aparte el monitor de la base: k6 solo ve la recepción).
//   k6 run -e SALIDA=<carpeta> capacidad.k6.js
//   k6 run -e ESCALONES=1000,2000 -e ESCALON_S=30 capacidad.k6.js   (humo)
import http from 'k6/http';
import { check } from 'k6';
import { Counter, Rate } from 'k6/metrics';
import { uuidv4 } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.1.0/index.js';
import { crearRecorrido, crearVehiculo, instantes } from './celular.mjs';

const URL = __ENV.KU_URL_PRUEBAS || 'http://localhost:18080';
const ESCALONES = (__ENV.ESCALONES || '5000,10000,15000,20000,30000,40000,50000,60000').split(',').map(Number);
const ESCALON_S = Number(__ENV.ESCALON_S || 180);
const EVENTOS_HORA = Number(__ENV.EVENTOS_HORA || 16);
const LOTES_HORA = Number(__ENV.LOTES_HORA || 4);
const MAPA_HORA = Number(__ENV.MAPA_HORA || 4);
const EVENTOS_POR_LOTE = Math.max(1, Math.round(EVENTOS_HORA / LOTES_HORA));
const VENTANA_MS = 3_600_000 / LOTES_HORA; // lo detectado desde el lote anterior

const geo = JSON.parse(open('../../db/datos/corredor_pe28a.geojson'));
const recorrido = crearRecorrido((geo.features ? geo.features[0] : geo).geometry.coordinates);

const errores5xx = new Rate('errores_5xx');
const contrapresion = new Rate('contrapresion_503');
const eventosEnviados = new Counter('eventos_enviados');

function escenarios() {
  const lista = {};
  ESCALONES.forEach((celulares, i) => {
    const comun = { executor: 'constant-arrival-rate', timeUnit: '1h', duration: `${ESCALON_S}s`,
      startTime: `${i * ESCALON_S}s`, gracefulStop: '10s', tags: { escalon: String(celulares) } };
    lista[`lotes_${celulares}`] = { ...comun, exec: 'subirLote', rate: celulares * LOTES_HORA,
      preAllocatedVUs: 50, maxVUs: 1500 };
    lista[`mapa_${celulares}`] = { ...comun, exec: 'mirarMapa', rate: celulares * MAPA_HORA,
      preAllocatedVUs: 50, maxVUs: 1500 };
  });
  return lista;
}

// Umbrales informativos por escalón: obligan a k6 a reportar cada uno por separado en el resumen.
function porEscalon(metrica, filtro, limite) {
  const prefijo = filtro ? `${filtro},` : '';
  return Object.fromEntries(ESCALONES.map((e) => [`${metrica}{${prefijo}escalon:${e}}`, [limite]]));
}

export const options = {
  scenarios: escenarios(),
  thresholds: {
    ...porEscalon('http_req_duration', 'ruta:lote', 'p(95)<300'),
    ...porEscalon('http_req_duration', 'ruta:mapa', 'p(95)<250'),
    ...porEscalon('errores_5xx', '', 'rate<0.01'),
    ...porEscalon('contrapresion_503', '', 'rate<=1'),
    ...porEscalon('dropped_iterations', '', 'count>=0'),
    ...porEscalon('eventos_enviados', '', 'count>=0'),
  },
  summaryTrendStats: ['avg', 'med', 'p(95)', 'p(99)', 'max'],
};

function registrar(r) {
  const defensa = r.status === 503 && r.headers['Retry-After'] !== undefined;
  contrapresion.add(defensa);
  errores5xx.add(r.status >= 500 && !defensa);
}

// Un celular en ruta sube lo detectado desde su último envío.
export function subirLote() {
  const ahora = Date.now();
  const seudonimo = uuidv4();
  const vehiculo = crearVehiculo(recorrido, 40 + Math.random() * 50, Math.random() * 2 * recorrido.longitudM, ahora);
  const eventos = instantes(ahora - VENTANA_MS, ahora, EVENTOS_POR_LOTE, VENTANA_MS).map((ms, i) => {
    const [lon, lat] = vehiculo.posicionEn(ms);
    return { eventoId: uuidv4(), detectadoUtc: new Date(ms).toISOString(), latitud: lat, longitud: lon,
      precisionMetros: 6, tipo: i % 5 === 0 ? 'Hundimiento' : 'Bache', severidad: 1 + (i % 3), confidence: 0.9,
      modeloVersion: '1.0.0', seudonimo };
  });
  const r = http.post(`${URL}/api/v1/anomalies/batch`, JSON.stringify({ eventos }), {
    headers: { 'Content-Type': 'application/json', 'X-KillaUru-Seudonimo': seudonimo }, tags: { ruta: 'lote' },
  });
  check(r, { 'lote 200': (x) => x.status === 200 });
  if (r.status === 200) eventosEnviados.add(eventos.length);
  registrar(r);
}

// El mapa con el ETag que ya tiene el celular (el último que vio este VU): casi siempre 304.
let etag = null;
export function mirarMapa() {
  const headers = { 'X-KillaUru-Seudonimo': uuidv4() };
  if (etag) headers['If-None-Match'] = etag;
  const r = http.get(`${URL}/api/v1/anomalies`, { headers, tags: { ruta: 'mapa' } });
  check(r, { 'mapa 200/304': (x) => x.status === 200 || x.status === 304 });
  if (r.status === 200 && r.headers.Etag) etag = r.headers.Etag;
  registrar(r);
}

export function handleSummary(datos) {
  const carpeta = __ENV.SALIDA || '.';
  const texto = textSummary(datos, { indent: ' ', enableColors: false });
  return { stdout: texto, [`${carpeta}/resumen.txt`]: texto, [`${carpeta}/resumen.json`]: JSON.stringify(datos, null, 2) };
}
