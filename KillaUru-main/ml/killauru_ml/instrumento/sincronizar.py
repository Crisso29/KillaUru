"""`sincronizar`: busca el golpe de sincronización en cada carpeta y da el desfase de cada celular respecto al primero."""
from __future__ import annotations

import pathlib

import numpy as np

from killauru_ml.lectura.grabacion import leer_grabacion
from killauru_ml.senal.sincronia import ParametrosGolpe, detectar_golpes, sincronia


def sincronizar_carpetas(carpetas: list[pathlib.Path], p: ParametrosGolpe) -> tuple[list[str], list[str]]:
    """Devuelve (líneas del informe, errores). Sin errores, todos los celulares quedan en la línea de tiempo del primero."""
    golpes: dict[str, list[int]] = {}
    errores: list[str] = []
    for carpeta in carpetas:
        alias, encontrados = _golpes_de(carpeta, p)
        if encontrados:
            golpes[alias] = encontrados
        else:
            errores.append(f"{alias}: no están los tres golpes en los primeros {p.ventana_s:g} s ({carpeta.name})")
    lineas, desalineados = _desfases(golpes, p)
    return lineas, errores + desalineados


def _golpes_de(carpeta: pathlib.Path, p: ParametrosGolpe) -> tuple[str, list[int]]:
    grabacion = leer_grabacion(carpeta)
    alias = grabacion.meta.get("celular", {}).get("alias", carpeta.name)
    acel = grabacion.acelerometro
    return alias, detectar_golpes(acel["t_ns"].to_numpy(dtype=np.int64), acel[["x", "y", "z"]].to_numpy(), p)


def _desfases(golpes: dict[str, list[int]], p: ParametrosGolpe) -> tuple[list[str], list[str]]:
    if not golpes:
        return [], []
    referencia, *otros = golpes
    lineas, errores = [f"{referencia}: referencia"], []
    for alias in otros:
        s = sincronia(golpes[referencia], golpes[alias], p)
        linea = (f"{alias}: desfase {s.desfase_ns / 1e6:+.1f} ms, dispersión {s.dispersion_ms:.1f} ms "
                 f"(≤ {p.dispersion_max_ms:g}) — {'APTO' if s.apto else 'NO APTO'}")
        (lineas if s.apto else errores).append(linea)
    return lineas, errores
