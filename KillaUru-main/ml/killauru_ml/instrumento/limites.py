"""Límites de la validación del instrumento (config/instrumento.yaml) y el criterio que compara una medida."""
from __future__ import annotations

import pathlib
from dataclasses import dataclass

from killauru_ml.comun.config import leer_yaml

_CLAVES = {
    "AltitudReferenciaM": "altitud_referencia_m", "AsentarS": "asentar_s", "DuracionQuietoS": "duracion_quieto_s",
    "DuracionPosicionS": "duracion_posicion_s", "DuracionGiroS": "duracion_giro_s",
    "ErrorGravedadMaxMs2": "error_gravedad_ms2", "RuidoAcelMaxMs2": "ruido_acel_ms2",
    "SesgoGiroMaxRads": "sesgo_giro_rads", "RuidoGiroMaxRads": "ruido_giro_rads", "SesgoAcelMaxMs2": "sesgo_acel_ms2", "QuietudMaxMs2": "quietud_ms2", "VentanaQuietaS": "ventana_quieta_s",
    "ErrorEscalaMaxPct": "error_escala_pct", "ErrorGiroMaxPct": "error_giro_pct",
    "FrecuenciaMinimaHz": "frecuencia_min_hz", "HuecosMaximoPct": "huecos_max_pct",
    "GpsPrecisionMaxM": "gps_precision_m", "GpsDispersion95MaxM": "gps_dispersion95_m", "VigenciaDias": "vigencia_dias",
}


@dataclass(frozen=True)
class Limites:
    altitud_referencia_m: float
    asentar_s: float
    duracion_quieto_s: float
    duracion_posicion_s: float
    duracion_giro_s: float
    error_gravedad_ms2: float
    ruido_acel_ms2: float
    sesgo_giro_rads: float
    ruido_giro_rads: float
    sesgo_acel_ms2: float
    quietud_ms2: float
    ventana_quieta_s: float
    error_escala_pct: float
    error_giro_pct: float
    frecuencia_min_hz: float
    huecos_max_pct: float
    gps_precision_m: float
    gps_dispersion95_m: float
    vigencia_dias: int

    @classmethod
    def leer(cls, ruta: pathlib.Path) -> Limites:
        datos = leer_yaml(ruta, list(_CLAVES))
        return cls(**{campo: datos[clave] for clave, campo in _CLAVES.items()})


@dataclass(frozen=True)
class Criterio:
    """Una medida de la prueba contra su límite; `minimo` = el valor debe llegar al límite, no quedarse debajo."""
    nombre: str
    valor: float
    limite: float
    unidad: str
    norma: str
    minimo: bool = False

    @property
    def apto(self) -> bool:
        return bool(self.valor >= self.limite if self.minimo else self.valor <= self.limite)
