"""Sesgo y escala del acelerómetro sin necesitar posiciones perfectas (autocalibración por módulo).

Quieto, un acelerómetro ideal marca solo la gravedad: |a| = g, esté como esté puesto. Con varias posiciones quietas
en direcciones distintas (el celular apoyado en un libro, no hace falta que quede derecho) se buscan el sesgo b y la
escala s de cada eje tales que |(m − b) / s| = g en todas (mínimos cuadrados, Gauss-Newton). Es el método de
calibración multiposición sin plataforma de precisión; con las seis caras exactas da lo mismo que IEEE Std 1293.
"""
from __future__ import annotations

import numpy as np

from killauru_ml.instrumento.limites import Criterio, Limites

_ITERACIONES = 25
_CUBRE = 0.5          # una posición cubre una dirección si ese eje lleva más de la mitad de g (≤ 60° de inclinación)
_NORMA = "IEEE Std 1293 (multiposición)"


def autocalibrar(medias: np.ndarray, g: float) -> tuple[np.ndarray, np.ndarray]:
    """(sesgo m/s², escala) por eje, con `medias` = una fila por posición quieta."""
    sesgo, escala = np.zeros(3), np.ones(3)
    for _ in range(_ITERACIONES):
        corregida = (medias - sesgo) / escala
        modulo = np.linalg.norm(corregida, axis=1, keepdims=True)
        direccion = corregida / modulo
        jacobiano = np.hstack([-direccion / escala, -direccion * corregida / escala])
        paso, *_ = np.linalg.lstsq(jacobiano, g - modulo[:, 0], rcond=None)
        sesgo, escala = sesgo + paso[:3], escala + paso[3:]
    return sesgo, escala


def direcciones_cubiertas(medias: np.ndarray) -> int:
    """Cuántas de las 6 direcciones (±x, ±y, ±z) tienen una posición que apunta hacia ellas: hacen falta todas."""
    unitarias = medias / np.linalg.norm(medias, axis=1, keepdims=True)
    return int(np.sum(unitarias.max(axis=0) > _CUBRE) + np.sum(unitarias.min(axis=0) < -_CUBRE))


def posiciones(muestras: dict[str, np.ndarray], g: float, lim: Limites) -> tuple[list[Criterio], dict]:
    """Criterios de las seis posiciones y la calibración medida por eje."""
    medias = np.array([valores.mean(axis=0) for valores in muestras.values()])
    quietud = max(float(valores.std(axis=0).max()) for valores in muestras.values())
    cubiertas = direcciones_cubiertas(medias)
    criterios = [
        Criterio("Quietud en las posiciones", quietud, lim.quietud_ms2, "m/s²", _NORMA),
        Criterio("Direcciones cubiertas", cubiertas, 6, "de 6", _NORMA, minimo=True),
    ]
    if cubiertas < 6:  # el ajuste no tiene solución: se dice «sin medir», no se inventan números
        sin_medir = [Criterio(nombre, float("nan"), limite, unidad, _NORMA) for nombre, limite, unidad in
                     (("Sesgo por eje", lim.sesgo_acel_ms2, "m/s²"), ("Escala por eje", lim.error_escala_pct, "%"))]
        return criterios + sin_medir, {"sesgo_ms2": None, "escala": None}
    sesgo, escala = autocalibrar(medias, g)
    criterios += [
        Criterio("Sesgo por eje", float(np.abs(sesgo).max()), lim.sesgo_acel_ms2, "m/s²", _NORMA),
        Criterio("Escala por eje", float(np.abs(escala - 1).max() * 100), lim.error_escala_pct, "%", _NORMA),
    ]
    return criterios, {"sesgo_ms2": sesgo.round(4).tolist(), "escala": escala.round(4).tolist()}
