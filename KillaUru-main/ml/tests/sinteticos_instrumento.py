"""Prueba del instrumento sintética: un celular sobre la mesa pasa por los pasos de la prueba guiada del Grabador.

Se le pueden poner defectos conocidos (escala, sesgo, ruido, giroscopio, frecuencia, GPS) para comprobar que
`validar-instrumento` los encuentra. Semilla fija para TDD.
"""
from __future__ import annotations

import datetime
import json
import pathlib
from dataclasses import dataclass

import numpy as np
import pandas as pd

from tests.sinteticos import _meta

G_AYACUCHO = 9.7745          # m/s², Huamanga a 2761 m (WGS84 + aire libre)
_NS_POR_S = 1_000_000_000
_T0_NS = 1_761_000_000 * _NS_POR_S
_TRANSICION_S = 5            # cuenta regresiva del Grabador mientras se acomoda el celular
_LAT, _LON = -13.1627, -74.2242
_M_POR_GRADO = 111_320.0
PASOS = [
    ("quieto", 60, (0, 0, 1)), ("z-arriba", 10, (0, 0, 1)), ("z-abajo", 10, (0, 0, -1)),
    ("x-arriba", 10, (1, 0, 0)), ("x-abajo", 10, (-1, 0, 0)), ("y-arriba", 10, (0, 1, 0)),
    ("y-abajo", 10, (0, -1, 0)), ("giro", 15, (0, 0, 1)),
]


@dataclass(frozen=True)
class Celular:
    """Cómo mide el celular de mentira; los valores por omisión son los de un buen instrumento."""
    escala: tuple[float, float, float] = (1.0, 1.0, 1.0)
    sesgo: tuple[float, float, float] = (0.0, 0.0, 0.0)
    ruido: float = 0.01
    escala_giro: float = 1.0
    sesgo_giro: float = 0.0
    hz: float = 50.0
    gps_precision_m: float = 5.0
    gps_dispersion_m: float = 2.0
    pasos_omitidos: tuple[str, ...] = ()
    inclinacion_grados: float = 0.0        # apoyado en un libro: las seis posiciones no quedan derechas
    se_mueve_en: tuple[str, ...] = ()      # pasos en los que el celular se cae o se mueve mientras mide
    se_acomoda_en: tuple[str, ...] = ()    # pasos en los que se mueve los primeros 5 s de la medición y luego no
    sin_canto: bool = False                # no se sostiene de canto ni parado: queda plano


def crear_prueba_instrumento(directorio: pathlib.Path, celular: Celular | None = None) -> pathlib.Path:
    """Escribe la carpeta `20261203-R00-C1` con los cinco archivos y devuelve su ruta."""
    celular = celular or Celular()
    carpeta = directorio / "20261203-R00-C1"
    carpeta.mkdir(parents=True, exist_ok=True)
    meta = _meta("20261203-R00-C1", "R00", "C1", "AyacuchoVinchos", False) | {"fecha": "2026-12-03"}
    (carpeta / "meta.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    rng = np.random.default_rng(1293)
    direcciones, giro_z, marcas, sacudida = _linea_de_tiempo(celular)
    t_ns = _T0_NS + np.rint(np.arange(len(direcciones), dtype=np.int64) * _NS_POR_S / celular.hz).astype(np.int64)
    _escribir(carpeta / "acelerometro.csv", t_ns, _acelerometro(rng, direcciones, celular) + rng.normal(0, 1, direcciones.shape) * sacudida[:, None])
    _escribir(carpeta / "giroscopio.csv", t_ns, _giroscopio(rng, giro_z, celular))
    _gps(rng, t_ns, celular).to_csv(carpeta / "gps.csv", index=False)
    pd.DataFrame({"t_ns": [t_ns[i] for i, _ in marcas], "origen": [o for _, o in marcas]}).to_csv(
        carpeta / "marcas.csv", index=False)
    return carpeta


def _linea_de_tiempo(celular: Celular) -> tuple[np.ndarray, np.ndarray, list[tuple[int, str]], np.ndarray]:
    """Hacia dónde apunta la gravedad, cuánto gira y cuánto se sacude el celular, muestra por muestra, y las marcas."""
    direcciones: list[tuple[float, float, float]] = []
    sacudida: list[float] = []
    giro_z: list[float] = []
    marcas: list[tuple[int, str]] = []
    for paso, duracion_s, direccion in PASOS:
        muestras = int((_TRANSICION_S + duracion_s) * celular.hz)
        inicio = int(_TRANSICION_S * celular.hz)
        if paso not in celular.pasos_omitidos:
            marcas.append((len(direcciones) + inicio, f"prueba-{paso}"))
        direcciones += [_puesto(paso, direccion, celular)] * muestras
        sacudida += _sacudida(paso, celular, inicio, muestras)
        giro_z += [0.0] * inicio + _giro(paso, muestras - inicio, celular.hz)
    return np.array(direcciones, dtype=float), np.array(giro_z), marcas, np.array(sacudida)


def _sacudida(paso: str, celular: Celular, inicio: int, muestras: int) -> list[float]:
    """Cuánto se sacude en cada muestra del paso: todo el paso si se cae, solo al principio si se acomoda."""
    if paso in celular.se_mueve_en:
        return [1.5] * muestras
    acomodo = int(5 * celular.hz) if paso in celular.se_acomoda_en else 0
    return [0.0] * inicio + [1.5] * acomodo + [0.0] * (muestras - inicio - acomodo)


def _puesto(paso: str, direccion: tuple[int, int, int], celular: Celular) -> tuple[float, float, float]:
    """Cómo queda el celular: plano si no se sostiene de canto; inclinado si se apoya en un libro."""
    if celular.sin_canto and paso[0] in "xy":
        return (0.0, 0.0, 1.0)
    if paso in ("quieto", "giro") or not celular.inclinacion_grados:
        return direccion
    angulo = np.radians(celular.inclinacion_grados)
    hacia = np.array([0.0, 0.0, 1.0]) if paso[0] in "xy" else np.array([1.0, 0.0, 0.0])
    return tuple(np.array(direccion) * np.cos(angulo) + hacia * np.sin(angulo))


def _giro(paso: str, muestras: int, hz: float) -> list[float]:
    """En el paso «giro» da una vuelta completa en 10 s, entre los segundos 2,5 y 12,5 del paso."""
    velocidad = np.zeros(muestras)
    if paso == "giro":
        velocidad[int(2.5 * hz):int(12.5 * hz)] = 2 * np.pi / 10
    return velocidad.tolist()


def _acelerometro(rng: np.random.Generator, direcciones: np.ndarray, celular: Celular) -> np.ndarray:
    verdad = direcciones * G_AYACUCHO
    return verdad * np.array(celular.escala) + np.array(celular.sesgo) + rng.normal(0, celular.ruido, verdad.shape)


def _giroscopio(rng: np.random.Generator, giro_z: np.ndarray, celular: Celular) -> np.ndarray:
    lectura = rng.normal(0, 0.002, (len(giro_z), 3)) + celular.sesgo_giro
    lectura[:, 2] += giro_z * celular.escala_giro
    return lectura


def _gps(rng: np.random.Generator, t_ns: np.ndarray, celular: Celular) -> pd.DataFrame:
    """Un fix por segundo con el celular quieto: la posición solo se mueve por el error del GPS."""
    t_gps = t_ns[:: int(celular.hz)]
    error_m = rng.normal(0, celular.gps_dispersion_m, (len(t_gps), 2))
    return pd.DataFrame({
        "t_ns": t_gps, "utc_ms": 1_764_720_000_000 + np.arange(len(t_gps)) * 1000,
        "lat": _LAT + error_m[:, 0] / _M_POR_GRADO, "lon": _LON + error_m[:, 1] / _M_POR_GRADO,
        "precision_m": celular.gps_precision_m, "velocidad_ms": 0.0, "rumbo": 0.0,
    })


def _escribir(ruta: pathlib.Path, t_ns: np.ndarray, xyz: np.ndarray) -> None:
    pd.DataFrame({"t_ns": t_ns, "x": xyz[:, 0], "y": xyz[:, 1], "z": xyz[:, 2]}).to_csv(ruta, index=False)


def registro_con_c1_validado(directorio: pathlib.Path) -> pathlib.Path:
    """Registro de instrumentos donde el C1 de `tests/sinteticos.py` pasó su prueba antes de grabar (2026-10-01)."""
    from killauru_ml.instrumento.registro import registrar
    ruta = directorio / "instrumentos.csv"
    registrar(datetime.date(2026, 10, 1), "C1", "Samsung Galaxy A34", "20261001-R00-C1", True, ruta)
    return ruta
