"""R-003 — golpe de sincronización: tres golpes con los nudillos en el tablero, con el vehículo detenido y en los
primeros 2 min, que todos los celulares sienten a la vez. Cada celular tiene su propio reloj (`elapsedRealtimeNanos`);
el desfase entre los golpes de dos celulares es lo que hay que sumar para ponerlos en la misma línea de tiempo.
"""
from __future__ import annotations

import pathlib
from dataclasses import dataclass

import numpy as np

from killauru_ml.comun.config import leer_yaml

_NS_POR_S, _NS_POR_MS = 1_000_000_000, 1_000_000


@dataclass(frozen=True)
class ParametrosGolpe:
    ventana_s: float = 120.0          # solo se buscan en los primeros 2 min
    umbral_ms2: float = 3.0           # sacudida mínima sobre la gravedad (el motor en ralentí no llega a 1)
    intervalo_min_s: float = 0.2      # entre un golpe y el siguiente
    intervalo_max_s: float = 1.5
    dispersion_max_ms: float = 20.0   # los tres desfases deben coincidir con esta tolerancia

    @classmethod
    def leer(cls, ruta: pathlib.Path) -> ParametrosGolpe:
        claves = ["GolpeVentanaS", "GolpeUmbralMs2", "GolpeIntervaloMinS", "GolpeIntervaloMaxS", "SincroniaMaxMs"]
        datos = leer_yaml(ruta, claves)
        return cls(*(float(datos[clave]) for clave in claves))


@dataclass(frozen=True)
class Sincronia:
    desfase_ns: int
    dispersion_ms: float
    apto: bool


def detectar_golpes(t_ns: np.ndarray, acel: np.ndarray, p: ParametrosGolpe) -> list[int]:
    """Los `t_ns` de los tres golpes, o [] si no hay tres golpes seguidos con el ritmo esperado."""
    picos = _picos(t_ns, acel, p)
    for i in range(len(picos) - 2):
        intervalos_s = np.diff(picos[i:i + 3]) / _NS_POR_S
        if np.all((intervalos_s >= p.intervalo_min_s) & (intervalos_s <= p.intervalo_max_s)):
            return [int(t) for t in picos[i:i + 3]]
    return []


def _picos(t_ns: np.ndarray, acel: np.ndarray, p: ParametrosGolpe) -> np.ndarray:
    """Un instante por sacudida: las muestras seguidas del mismo golpe se juntan y queda la más fuerte."""
    dentro = t_ns < t_ns[0] + p.ventana_s * _NS_POR_S
    modulo = np.linalg.norm(acel[dentro], axis=1)
    sacudida, t = np.abs(modulo - np.median(modulo)), t_ns[dentro]
    picos: list[int] = []
    for i in np.flatnonzero(sacudida > p.umbral_ms2):
        if picos and t[i] - t[picos[-1]] < p.intervalo_min_s * _NS_POR_S:
            picos[-1] = i if sacudida[i] > sacudida[picos[-1]] else picos[-1]
        else:
            picos.append(i)
    return t[picos]


def sincronia(golpes_ref: list[int], golpes_otro: list[int], p: ParametrosGolpe) -> Sincronia:
    """Desfase del otro celular respecto al de referencia (mediana de los tres) y cuánto se aparta el peor golpe."""
    diferencias = np.array(golpes_otro, dtype=np.int64) - np.array(golpes_ref, dtype=np.int64)
    desfase = int(np.median(diferencias))
    dispersion_ms = float(np.abs(diferencias - desfase).max() / _NS_POR_MS)
    return Sincronia(desfase_ns=desfase, dispersion_ms=dispersion_ms, apto=dispersion_ms <= p.dispersion_max_ms)
