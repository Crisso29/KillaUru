// Pruebas del celular simulado de k6 (001/T088). Corre con Node, sin k6:  node --test tests/carga/
// celular.mjs no importa nada de k6, así que estas reglas se prueban solas y k6 las usa tal cual.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearRecorrido, crearVehiculo, distanciaM, instantes, esperaTrasRespuesta } from './celular.mjs';

// Parámetros con la forma de app/src/main/assets/parametros.json.
const PARAMS = { BackoffSegundos: [30, 120, 600, 1800, 7200], JitterPorcentaje: 25 };

// Tramo recto de ~1,1 km hacia el norte y otro de ~1,1 km hacia el este.
const VIA = [[-74.0, -13.0], [-74.0, -12.99], [-73.99, -12.99]];

test('el recorrido empieza en el primer vértice y termina en el último', () => {
  // Arrange
  const recorrido = crearRecorrido(VIA);

  // Act
  const inicio = recorrido.posicion(0);
  const fin = recorrido.posicion(recorrido.longitudM);

  // Assert
  assert.deepEqual(inicio, VIA[0]);
  assert.ok(distanciaM(fin, VIA[2]) < 0.01);
});

test('al llegar al final el vehículo da la vuelta (ida y vuelta)', () => {
  // Arrange
  const recorrido = crearRecorrido(VIA);

  // Act
  const vuelta = recorrido.posicion(2 * recorrido.longitudM);
  const mitadDeVuelta = recorrido.posicion(1.5 * recorrido.longitudM);

  // Assert
  assert.ok(distanciaM(vuelta, VIA[0]) < 0.01);
  assert.ok(distanciaM(mitadDeVuelta, recorrido.posicion(0.5 * recorrido.longitudM)) < 0.01);
});

test('los puntos caen sobre la vía (interpolados entre vértices)', () => {
  // Arrange
  const recorrido = crearRecorrido(VIA);
  const primerTramo = distanciaM(VIA[0], VIA[1]);

  // Act
  const [lon, lat] = recorrido.posicion(primerTramo / 2);

  // Assert
  assert.equal(lon, -74.0);
  assert.ok(Math.abs(lat - -12.995) < 1e-9);
});

test('la velocidad entre dos detecciones nunca supera la del vehículo', () => {
  // Arrange: 90 km/h, como el más rápido del simulador; el servidor rechaza más de 150 km/h.
  const vehiculo = crearVehiculo(crearRecorrido(VIA), 90, 300, 0);

  // Act + Assert: muchos pares de instantes, incluidos los que cruzan la vuelta en el extremo.
  for (let t = 0; t < 600_000; t += 7_000) {
    const metros = distanciaM(vehiculo.posicionEn(t), vehiculo.posicionEn(t + 10_000));
    const kmh = (metros / 10) * 3.6;
    assert.ok(kmh <= 90 * 1.001, `${kmh} km/h en t=${t}`);
  }
});

test('los instantes de un lote van en orden, después del último enviado y sin pasar de ahora', () => {
  // Arrange
  const ultimo = 1_000_000;
  const ahora = ultimo + 3_600_000;

  // Act
  const lista = instantes(ultimo, ahora, 50, 1_000_000);

  // Assert
  assert.equal(lista.length, 50);
  assert.ok(lista[0] > ultimo);
  assert.equal(lista[49], ahora);
  lista.slice(1).forEach((t, i) => assert.ok(t > lista[i]));
});

test('con mucho tiempo acumulado, las detecciones se separan como máximo el paso dado', () => {
  // Arrange: una semana sin señal; el paso máximo reparte 500 detecciones en esa semana.
  const semana = 7 * 24 * 3_600_000;
  const paso = semana / 500;

  // Act
  const lista = instantes(0, semana, 50, paso);

  // Assert: el lote cubre solo las primeras 50 de la semana, no la semana entera.
  assert.equal(lista[0], paso);
  assert.equal(lista[49], 50 * paso);
});

test('200 no espera y reinicia la escalera de reintentos', () => {
  // Act
  const r = esperaTrasRespuesta({ status: 200 }, 3, PARAMS, 0.5);

  // Assert
  assert.deepEqual(r, { segundos: 0, paso: 0 });
});

test('503 con Retry-After espera ese mínimo más 0 a 25 % (FR-035)', () => {
  // Act
  const minimo = esperaTrasRespuesta({ status: 503, retryAfter: '10' }, 0, PARAMS, 0);
  const maximo = esperaTrasRespuesta({ status: 503, retryAfter: '10' }, 0, PARAMS, 1);

  // Assert: nunca menos de lo que pidió el servidor.
  assert.equal(minimo.segundos, 10);
  assert.equal(maximo.segundos, 12.5);
  assert.equal(maximo.paso, 0);
});

test('429 sin Retry-After usa el primer escalón (30 s) como mínimo', () => {
  // Act
  const r = esperaTrasRespuesta({ status: 429 }, 0, PARAMS, 0);

  // Assert
  assert.equal(r.segundos, 30);
});

test('5xx sin Retry-After o sin red sube la escalera 30 s → 2 min → … con ±25 % (FR-036)', () => {
  // Act
  const primero = esperaTrasRespuesta({ status: 500 }, 0, PARAMS, 0);
  const sinRed = esperaTrasRespuesta({ status: 0 }, 1, PARAMS, 1);
  const tope = esperaTrasRespuesta({ status: 502 }, 4, PARAMS, 0.5);

  // Assert
  assert.deepEqual(primero, { segundos: 22.5, paso: 1 });
  assert.deepEqual(sinRed, { segundos: 150, paso: 2 });
  assert.deepEqual(tope, { segundos: 7200, paso: 4 });
});

test('un 400 o 413 no se reintenta (la app descarta el lote)', () => {
  // Act
  const r = esperaTrasRespuesta({ status: 413 }, 2, PARAMS, 0.5);

  // Assert
  assert.deepEqual(r, { segundos: 0, paso: 0 });
});
