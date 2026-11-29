// Celular simulado (001/T088, 2026-11-28; .mjs para que Node lo lea como módulo en cualquier versión): reglas puras que k6 usa para portarse como la app real.
// No importa nada de k6, así que también corre en Node (celular.test.mjs).
//   - Recorrido: el vehículo avanza por la polilínea a velocidad constante, de ida y vuelta, así que dos
//     detecciones nunca están más lejos de lo que el vehículo pudo recorrer (VelocidadImposible > 150 km/h).
//   - Instantes: un lote lleva lo acumulado desde el último envío, en orden y sin pasar de «ahora».
//   - Reintentos: FR-035 (429/503 → Retry-After + 0…25 %) y FR-036 (5xx o sin red → 30 s → … → 2 h, ±25 %).

const RADIO_TIERRA_M = 6_371_008.8; // el mismo que el eje canónico (backend/db/datos/README.md)

const radianes = (grados) => (grados * Math.PI) / 180;

// Distancia sobre la esfera entre dos puntos [lon, lat], en metros.
export function distanciaM([lon1, lat1], [lon2, lat2]) {
  const dLat = radianes(lat2 - lat1);
  const dLon = radianes(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radianes(lat1)) * Math.cos(radianes(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * RADIO_TIERRA_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

// Polilínea [[lon, lat], …] recorrida de ida y vuelta: posicion(d) da el punto a d metros del inicio.
export function crearRecorrido(vertices) {
  const acumulado = [0];
  for (let i = 1; i < vertices.length; i++) acumulado.push(acumulado[i - 1] + distanciaM(vertices[i - 1], vertices[i]));
  const longitudM = acumulado[acumulado.length - 1];

  function sobreLaVia(d) {
    let i = 1;
    while (i < acumulado.length - 1 && acumulado[i] < d) i++;
    const tramo = acumulado[i] - acumulado[i - 1];
    const f = tramo === 0 ? 0 : (d - acumulado[i - 1]) / tramo;
    const [lon0, lat0] = vertices[i - 1];
    const [lon1, lat1] = vertices[i];
    return [lon0 + f * (lon1 - lon0), lat0 + f * (lat1 - lat0)];
  }

  function posicion(distancia) {
    const ciclo = ((distancia % (2 * longitudM)) + 2 * longitudM) % (2 * longitudM);
    return ciclo <= longitudM ? sobreLaVia(ciclo) : sobreLaVia(2 * longitudM - ciclo);
  }

  return { longitudM, posicion };
}

// Vehículo a velocidadKmh constante que en el instante t0Ms estaba a inicioM metros del inicio de la vía.
export function crearVehiculo(recorrido, velocidadKmh, inicioM, t0Ms) {
  const metrosPorMs = velocidadKmh / 3_600;
  return { posicionEn: (ms) => recorrido.posicion(inicioM + (ms - t0Ms) * metrosPorMs) };
}

// Instantes (ms) de `cantidad` detecciones después de ultimoMs: separadas a lo más pasoMaxMs y la última
// nunca después de ahoraMs. Si queda poco tiempo, se reparten en lo que queda.
export function instantes(ultimoMs, ahoraMs, cantidad, pasoMaxMs) {
  const paso = Math.min(pasoMaxMs, (ahoraMs - ultimoMs) / cantidad);
  return Array.from({ length: cantidad }, (_, i) => Math.round(ultimoMs + (i + 1) * paso));
}

const conJitter = (segundos, factor) => Math.round(segundos * factor * 1000) / 1000;

// Cuánto espera el celular antes de reintentar, y en qué escalón queda. uniforme ∈ [0, 1].
//   respuesta: { status, retryAfter } (retryAfter = cabecera Retry-After, en segundos, o undefined)
//   params: BackoffSegundos y JitterPorcentaje de app/src/main/assets/parametros.json
export function esperaTrasRespuesta({ status, retryAfter }, paso, params, uniforme) {
  const jitter = params.JitterPorcentaje / 100;
  const pasos = params.BackoffSegundos;
  const minimo = Number(retryAfter);

  if (status === 429 || (status === 503 && retryAfter !== undefined)) {
    // FR-035: Retry-After es un mínimo del servidor; el jitter solo suma (nunca adelanta).
    const base = Number.isFinite(minimo) && minimo > 0 ? minimo : pasos[0];
    return { segundos: conJitter(base, 1 + uniforme * jitter), paso };
  }
  if (status === 0 || status >= 500) {
    // FR-036: escalera con ±25 % y tope en el último escalón.
    const escalon = Math.min(paso, pasos.length - 1);
    return { segundos: conJitter(pasos[escalon], 1 + (2 * uniforme - 1) * jitter), paso: Math.min(paso + 1, pasos.length - 1) };
  }
  // 200, o un 4xx que la app no reintenta (400, 413…): sigue normal.
  return { segundos: 0, paso: 0 };
}
