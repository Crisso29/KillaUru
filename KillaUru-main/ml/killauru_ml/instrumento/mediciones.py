"""Las mediciones de la prueba del instrumento: reposo, seis posiciones, giro de 360°, tiempo y GPS."""
from __future__ import annotations

import numpy as np
import pandas as pd

from killauru_ml.instrumento.limites import Criterio, Limites
from killauru_ml.instrumento.pasos import EJES
from killauru_ml.lectura.integridad import verificar_integridad

_M_POR_GRADO = 111_320.0
_IEEE_ACEL, _IEEE_GIRO = "IEEE Std 1293", "IEEE Std 1431"


def reposo(acel: pd.DataFrame, giro: pd.DataFrame, g_local: float, lim: Limites) -> list[Criterio]:
    """Boca arriba y quieto: la aceleración debe ser la gravedad del lugar y el giroscopio debe marcar cero."""
    a, w = acel[EJES].to_numpy(), giro[EJES].to_numpy()
    return [
        Criterio("Gravedad en reposo", abs(float(np.linalg.norm(a.mean(axis=0))) - g_local),
                 lim.error_gravedad_ms2, "m/s²", "WGS84 + aire libre"),
        Criterio("Ruido del acelerómetro", float(a.std(axis=0).max()), lim.ruido_acel_ms2, "m/s²", _IEEE_ACEL),
        Criterio("Sesgo del giroscopio", float(np.abs(w.mean(axis=0)).max()), lim.sesgo_giro_rads, "rad/s", _IEEE_GIRO),
        Criterio("Ruido del giroscopio", float(w.std(axis=0).max()), lim.ruido_giro_rads, "rad/s", _IEEE_GIRO),
    ]


def seis_posiciones(medias: dict[str, np.ndarray], g_local: float, lim: Limites) -> tuple[list[Criterio], dict]:
    """Con cada eje hacia arriba y hacia abajo: sesgo = (arriba + abajo) / 2 y escala = (arriba − abajo) / 2g."""
    arriba = np.array([medias[f"{eje}-arriba"][i] for i, eje in enumerate(EJES)])
    abajo = np.array([medias[f"{eje}-abajo"][i] for i, eje in enumerate(EJES)])
    sesgo, escala = (arriba + abajo) / 2, (arriba - abajo) / (2 * g_local)
    criterios = [
        Criterio("Sesgo por eje", float(np.abs(sesgo).max()), lim.sesgo_acel_ms2, "m/s²", _IEEE_ACEL),
        Criterio("Escala por eje", float(np.abs(escala - 1).max() * 100), lim.error_escala_pct, "%", _IEEE_ACEL),
    ]
    return criterios, {"sesgo_ms2": sesgo.round(4).tolist(), "escala": escala.round(4).tolist()}


def giro_360(giro: pd.DataFrame, sesgo_z: float, lim: Limites) -> Criterio:
    """Una vuelta sobre la mesa: la velocidad angular en z, integrada en el tiempo, debe sumar 2π."""
    t_s = (giro["t_ns"].to_numpy() - int(giro["t_ns"].iloc[0])) / 1e9
    w = giro["z"].to_numpy() - sesgo_z
    angulo = float(np.sum((w[1:] + w[:-1]) / 2 * np.diff(t_s)))  # regla del trapecio
    error_pct = abs(abs(angulo) / (2 * np.pi) - 1) * 100
    return Criterio("Escala del giroscopio", error_pct, lim.error_giro_pct, "%", f"{_IEEE_GIRO} (giro de 360°)")


def tiempo(acel: pd.DataFrame, giro: pd.DataFrame, lim: Limites) -> list[Criterio]:
    """Frecuencia efectiva y huecos del sensor que peor muestrea (los mismos límites que `ingerir`)."""
    medidas = [verificar_integridad(t, t) for t in (acel["t_ns"].to_numpy(), giro["t_ns"].to_numpy())]
    return [
        Criterio("Frecuencia de muestreo", min(m.hz_efectivo for m in medidas), lim.frecuencia_min_hz, "Hz",
                 "FR-007, R-002", minimo=True),
        Criterio("Huecos", max(m.huecos_pct for m in medidas), lim.huecos_max_pct, "%", "FR-007"),
    ]


def gps_quieto(gps: pd.DataFrame, lim: Limites) -> list[Criterio]:
    """Con el celular quieto, la precisión que declara el GPS y cuánto se mueve la posición alrededor de la mediana."""
    lat, lon = gps["lat"].to_numpy(), gps["lon"].to_numpy()
    norte = (lat - np.median(lat)) * _M_POR_GRADO
    este = (lon - np.median(lon)) * _M_POR_GRADO * np.cos(np.radians(np.median(lat)))
    return [
        Criterio("Precisión GPS", float(np.median(gps["precision_m"])), lim.gps_precision_m, "m", "RN-11"),
        Criterio("Dispersión GPS (95 %)", float(np.percentile(np.hypot(norte, este), 95)), lim.gps_dispersion95_m,
                 "m", "RN-11"),
    ]
