"""Los pasos de la prueba guiada: cada uno empieza en su marca `prueba-<paso>` y dura lo que dice la config."""
from __future__ import annotations

import pandas as pd

EJES = ["x", "y", "z"]
POSICIONES = [f"{eje}-{lado}" for eje in EJES for lado in ("arriba", "abajo")]
_NS_POR_S = 1_000_000_000


class InstrumentoError(ValueError):
    """La carpeta no es una prueba del instrumento completa."""


def inicio_paso(marcas: pd.DataFrame, paso: str) -> int:
    filas = marcas.loc[marcas["origen"] == f"prueba-{paso}", "t_ns"]
    if filas.empty:
        raise InstrumentoError(f"Falta la marca «prueba-{paso}»: repite la prueba guiada completa.")
    return int(filas.iloc[0])


def tramo(senal: pd.DataFrame, marcas: pd.DataFrame, paso: str, duracion_s: float, asentar_s: float) -> pd.DataFrame:
    """Las muestras del paso, sin su primer `asentar_s` (la mano se retira y el celular se asienta)."""
    inicio = inicio_paso(marcas, paso)
    desde, hasta = inicio + int(asentar_s * _NS_POR_S), inicio + int(duracion_s * _NS_POR_S)
    return senal[(senal["t_ns"] >= desde) & (senal["t_ns"] < hasta)]
