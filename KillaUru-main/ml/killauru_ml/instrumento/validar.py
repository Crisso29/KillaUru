"""`validar-instrumento`: lee una prueba guiada del Grabador y dice, criterio por criterio, si el celular es APTO."""
from __future__ import annotations

import json
import math
import pathlib
from dataclasses import asdict, dataclass

from killauru_ml.instrumento import mediciones
from killauru_ml.instrumento.autocalibracion import posiciones
from killauru_ml.instrumento.gravedad_local import gravedad_local
from killauru_ml.instrumento.limites import Criterio, Limites
from killauru_ml.instrumento.pasos import POSICIONES, InstrumentoError, tramo
from killauru_ml.lectura.grabacion import Grabacion, leer_grabacion

__all__ = ["Informe", "InstrumentoError", "escribir_informe", "lineas_informe", "validar_instrumento"]


@dataclass
class Informe:
    grabacion_id: str
    celular: str
    marca_modelo: str
    fecha: str
    criterios: list[Criterio]
    calibracion: dict[str, list[float]]

    @property
    def apto(self) -> bool:
        return all(criterio.apto for criterio in self.criterios)

    def a_dict(self) -> dict:
        criterios = [asdict(c) | {"apto": c.apto} for c in self.criterios]
        return asdict(self) | {"criterios": criterios, "apto": self.apto}


def validar_instrumento(carpeta: pathlib.Path, lim: Limites) -> Informe:
    """Mide reposo, seis posiciones, giro, tiempo y GPS; lanza InstrumentoError si la prueba está incompleta."""
    grabacion = leer_grabacion(carpeta)
    if grabacion.giroscopio.empty:
        raise InstrumentoError("Este celular no tiene giroscopio: no sirve como instrumento (el modelo lo usa).")
    if grabacion.gps.empty:
        raise InstrumentoError("La prueba no tiene GPS: enciende la ubicación y hazla al aire libre.")
    g = gravedad_local(float(grabacion.gps["lat"].median()), lim.altitud_referencia_m)
    criterios, calibracion = _criterios(grabacion, g, lim)
    celular = grabacion.meta.get("celular", {})
    return Informe(grabacion_id=grabacion.meta.get("grabacionId", carpeta.name), celular=celular.get("alias", ""),
                   marca_modelo=celular.get("marcaModelo", ""), fecha=grabacion.meta.get("fecha", ""),
                   criterios=criterios, calibracion=calibracion)


def _criterios(grabacion: Grabacion, g: float, lim: Limites) -> tuple[list[Criterio], dict]:
    marcas = grabacion.marcas
    acel_quieto = tramo(grabacion.acelerometro, marcas, "quieto", lim.duracion_quieto_s, lim.asentar_s)
    giro_quieto = tramo(grabacion.giroscopio, marcas, "quieto", lim.duracion_quieto_s, lim.asentar_s)
    tramos = {paso: tramo(grabacion.acelerometro, marcas, paso, lim.duracion_posicion_s, lim.asentar_s)
              for paso in POSICIONES}
    seis, calibracion = posiciones(tramos, g, lim)
    vuelta = tramo(grabacion.giroscopio, marcas, "giro", lim.duracion_giro_s, lim.asentar_s)
    criterios = [*mediciones.tiempo(grabacion.acelerometro, grabacion.giroscopio, lim),
                 *mediciones.reposo(acel_quieto, giro_quieto, g, lim), *seis,
                 mediciones.giro_360(vuelta, float(giro_quieto["z"].mean()), lim),
                 *mediciones.gps_quieto(grabacion.gps, lim)]
    return criterios, calibracion


def lineas_informe(informe: Informe) -> list[str]:
    """El informe para la terminal: una línea por criterio con su valor, su límite y la norma que lo respalda."""
    cabecera = f"{informe.grabacion_id} · {informe.marca_modelo} ({informe.celular}) · {informe.fecha}"
    filas = [f"{'APTO   ' if c.apto else 'NO APTO'}  {c.nombre}: {_valor(c)} "
             f"({'≥' if c.minimo else '≤'} {c.limite:g}) — {c.norma}" for c in informe.criterios]
    veredicto = "INSTRUMENTO APTO para grabar dataset" if informe.apto else "INSTRUMENTO NO APTO: no graba dataset"
    return [cabecera, *filas, veredicto]


def _valor(criterio: Criterio) -> str:
    return "sin medir" if math.isnan(criterio.valor) else f"{criterio.valor:.3f} {criterio.unidad}"


def escribir_informe(informe: Informe, carpeta: pathlib.Path) -> pathlib.Path:
    ruta = carpeta / "validacion-instrumento.json"
    datos = informe.a_dict()
    for criterio in datos["criterios"]:
        criterio["valor"] = None if math.isnan(criterio["valor"]) else criterio["valor"]  # JSON no admite NaN
    ruta.write_text(json.dumps(datos, indent=2, ensure_ascii=False), encoding="utf-8")
    return ruta
