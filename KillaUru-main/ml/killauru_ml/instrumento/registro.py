"""Registro de pruebas del instrumento (ml/datos/instrumentos.csv) y la regla del dataset: solo entra lo grabado con
un celular cuya última prueba, hecha antes de grabar, salió APTO y sigue vigente. La prueba misma (R00) nunca entra.
"""
from __future__ import annotations

import csv
import datetime
import pathlib
from dataclasses import dataclass

from killauru_ml.comun.config import leer_yaml

_RAIZ_ML = pathlib.Path(__file__).parents[2]
RUTA_REGISTRO = _RAIZ_ML / "datos" / "instrumentos.csv"
_COLUMNAS = ["fecha", "celular", "marca_modelo", "grabacion_id", "apto"]
RECORRIDO_PRUEBA = "R00"
SIN_VALIDAR, PRUEBA_INSTRUMENTO = "InstrumentoSinValidar", "PruebaInstrumento"


def registrar(fecha: datetime.date, celular: str, marca_modelo: str, grabacion_id: str, apto: bool,
              ruta: pathlib.Path = RUTA_REGISTRO) -> None:
    """Añade el resultado de una prueba; crea el archivo con cabecera si no existe."""
    nuevo = not ruta.exists() or ruta.stat().st_size == 0
    with ruta.open("a", newline="", encoding="utf-8") as archivo:
        escritor = csv.writer(archivo)
        if nuevo:
            escritor.writerow(_COLUMNAS)
        escritor.writerow([fecha.isoformat(), celular, marca_modelo, grabacion_id, "APTO" if apto else "NO APTO"])


@dataclass(frozen=True)
class RegistroInstrumentos:
    ruta: pathlib.Path = RUTA_REGISTRO
    vigencia_dias: int = 90

    @classmethod
    def por_defecto(cls, ruta: pathlib.Path | None = None) -> RegistroInstrumentos:
        """El registro de ml/datos con la vigencia de config/instrumento.yaml."""
        vigencia = int(leer_yaml(_RAIZ_ML / "config" / "instrumento.yaml", ["VigenciaDias"])["VigenciaDias"])
        return cls(ruta or RUTA_REGISTRO, vigencia)

    def motivos_de(self, meta: dict) -> list[str]:
        """Por qué una grabación no puede entrar al dataset por su instrumento; vacío si puede."""
        if meta.get("recorrido") == RECORRIDO_PRUEBA:
            return [PRUEBA_INSTRUMENTO]
        celular = meta.get("celular", {})
        try:
            fecha = datetime.date.fromisoformat(meta.get("fecha", ""))
        except ValueError:
            return [SIN_VALIDAR]
        return self.motivos(celular.get("alias", ""), celular.get("marcaModelo", ""), fecha)

    def motivos(self, celular: str, marca_modelo: str, fecha: datetime.date) -> list[str]:
        anteriores = sorted((p for p in self._pruebas() if p[1] == celular and p[2] == marca_modelo and p[0] <= fecha),
                            key=lambda prueba: prueba[0])
        if not anteriores:
            return [SIN_VALIDAR]
        ultima_fecha, *_, apto = anteriores[-1]
        vigente = (fecha - ultima_fecha).days <= self.vigencia_dias
        return [] if apto and vigente else [SIN_VALIDAR]

    def _pruebas(self) -> list[tuple[datetime.date, str, str, bool]]:
        if not self.ruta.exists():
            return []
        with self.ruta.open(newline="", encoding="utf-8") as archivo:
            return [(datetime.date.fromisoformat(fila["fecha"]), fila["celular"], fila["marca_modelo"],
                     fila["apto"] == "APTO") for fila in csv.DictReader(archivo)]
