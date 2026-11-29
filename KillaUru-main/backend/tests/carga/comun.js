// Piezas comunes de las pruebas de sistema (T073, D11). Se usan con k6 FUERA de la VM, contra «killauru-pruebas».
// Cada usuario virtual (VU) es UN celular que se porta como la app real (001/T088, 2026-11-28):
//   - va en un vehículo por la PE-28A a 40–90 km/h, de ida y vuelta: sus detecciones respetan una velocidad
//     plausible (RNF-03) y el servidor no las descarta por VelocidadImposible;
//   - cada lote lleva lo acumulado desde el envío anterior: al empezar, una semana sin señal (RNF-03);
//   - ante 429/503 reintenta el MISMO lote tras Retry-After + 0…25 % (FR-035); ante 5xx o sin red, 30 s → … → 2 h (FR-036);
//   - el mapa lo pide con If-None-Match y el ETag de la respuesta anterior, como el anónimo de la app (FR-044).
// Las reglas puras están en celular.mjs (probadas con Node); los números salen de los parámetros reales de la app.
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';
import { uuidv4 } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';
import { crearRecorrido, crearVehiculo, instantes, esperaTrasRespuesta } from './celular.mjs';

export const URL = __ENV.KU_URL_PRUEBAS || 'http://localhost:18080';

// Los mismos reintentos, jitter, tamaño de lote y reanudación que usa el celular.
export const PARAMS = JSON.parse(open('../../../app/src/main/assets/parametros.json'));

// D11: bajo carga normal no debe haber throttling de usuarios individuales.
// Cada función que hace HTTP suma 1 a esta métrica cuando recibe 429.
const tasa429 = new Rate('tasa_429');

// Polilínea de 004 (T002): [[lon, lat], ...]. El archivo es un Feature LineString (construir_corredor.py);
// se acepta también una FeatureCollection. Hasta el 2026-11-21 solo se leía .features[0] y ningún script arrancaba.
const geo = JSON.parse(open('../../db/datos/corredor_pe28a.geojson'));
const recorrido = crearRecorrido((geo.features ? geo.features[0] : geo).geometry.coordinates);

// Una semana sin señal = 10 lotes llenos (RNF-03). 6 días y no 7: el servidor descarta lo de más de 7 días
// (Anomalias:AntiguedadMaximaDias) y el envío no es instantáneo.
const ACUMULADO_MS = 6 * 24 * 3_600_000;
const PASO_MAX_MS = ACUMULADO_MS / (10 * PARAMS.MaxEventosPorLote);

// Estado del celular. En k6 cada VU tiene su propia copia de este módulo, así que es uno por VU.
let celular = null;

function estado() {
  if (celular) return celular;
  const ahora = Date.now();
  celular = {
    seudonimo: uuidv4(),     // D2: un lote = un seudónimo
    vehiculo: crearVehiculo(recorrido, 40 + Math.random() * 50, Math.random() * 2 * recorrido.longitudM, ahora),
    ultimoMs: ahora - ACUMULADO_MS,
    pendiente: null,         // cuerpo del lote que todavía no se entregó (se reenvía igual, mismos eventoId)
    paso: 0,                 // escalón de FR-036
    espera: 0,               // segundos que pidió la última respuesta antes de reintentar
    etag: null,              // ETag del último mapa recibido
  };
  return celular;
}

export function seudonimoDelVu() {
  return estado().seudonimo;
}

// Lote NUEVO con lo acumulado desde el último: detecciones en orden, sobre la vía y a velocidad plausible.
export function lote(cantidad = PARAMS.MaxEventosPorLote) {
  const c = estado();
  const tiempos = instantes(c.ultimoMs, Date.now(), cantidad, PASO_MAX_MS);
  c.ultimoMs = tiempos[tiempos.length - 1];
  const eventos = tiempos.map((ms, i) => {
    const [lon, lat] = c.vehiculo.posicionEn(ms);
    return {
      eventoId: uuidv4(),
      detectadoUtc: new Date(ms).toISOString(),
      latitud: lat, longitud: lon, precisionMetros: 6,
      tipo: i % 5 === 0 ? 'Hundimiento' : 'Bache', severidad: 1 + (i % 3), confidence: 0.9,
      modeloVersion: '1.0.0', seudonimo: c.seudonimo,
    };
  });
  return JSON.stringify({ eventos });
}

function anotarEspera(c, r) {
  const siguiente = esperaTrasRespuesta({ status: r.status, retryAfter: r.headers['Retry-After'] }, c.paso, PARAMS, Math.random());
  c.paso = siguiente.paso;
  c.espera = siguiente.segundos;
}

// Envía el lote pendiente (o uno nuevo). Si el servidor pide esperar, el lote queda pendiente para reenviarse igual.
// etiquetas: tags extra de k6 (p. ej. el escalón de progresiva-2000); los demás scripts no las pasan.
export function enviarLote(etiquetas = {}) {
  const c = estado();
  if (!c.pendiente) c.pendiente = lote();
  const r = http.post(`${URL}/api/v1/anomalies/batch`, c.pendiente, {
    headers: { 'Content-Type': 'application/json', 'X-KillaUru-Seudonimo': c.seudonimo },
    tags: { ruta: 'lote', ...etiquetas },
  });
  tasa429.add(r.status === 429);
  check(r, { 'lote 200': (x) => x.status === 200 });
  anotarEspera(c, r);
  if (c.espera === 0) c.pendiente = null; // entregado, o un 4xx que la app descarta
  return r;
}

export function consultarMapa(etiquetas = {}) {
  const c = estado();
  const headers = { 'X-KillaUru-Seudonimo': c.seudonimo };
  if (c.etag) headers['If-None-Match'] = c.etag;
  const r = http.get(`${URL}/api/v1/anomalies`, { headers, tags: { ruta: 'mapa', ...etiquetas } });
  tasa429.add(r.status === 429);
  check(r, { 'mapa 200/304': (x) => x.status === 200 || x.status === 304 });
  if (r.status === 200 && r.headers.Etag) c.etag = r.headers.Etag;
  anotarEspera(c, r);
  return r;
}

// Pausa hasta la próxima acción: la que pidió el servidor si pidió una, o la del ritmo normal del escenario.
export function esperar(segundosNormales) {
  const c = estado();
  sleep(c.espera > 0 ? c.espera : segundosNormales);
}

// Recupera la señal: espera 0…ReanudarSincronizacionSegundosMax (para no llegar todos a la vez) y sube hasta
// `lotes` lotes seguidos, como SincronizarEventosUseCase (toma 10 × MaxEventosPorLote pendientes).
export function sincronizarAlRecuperarSenal(lotes = 10, etiquetas = {}) {
  sleep(Math.random() * PARAMS.ReanudarSincronizacionSegundosMax);
  for (let enviados = 0; enviados < lotes;) {
    const r = enviarLote(etiquetas);
    if (estado().espera > 0) esperar(0);
    else if (r.status === 200) enviados++;
    else return; // 4xx que la app no reintenta
  }
}

// D11: cero 429 bajo carga normal (los límites de cuota están dimensionados para 300 VUs).
export const umbralesComunes = {
  'http_req_failed': ['rate<0.01'],
  'checks': ['rate>0.99'],
  'tasa_429': ['rate==0'],
};
