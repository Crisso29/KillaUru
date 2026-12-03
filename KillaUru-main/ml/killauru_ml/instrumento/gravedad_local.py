"""Gravedad de referencia del lugar de la prueba: Somigliana (WGS84) más la corrección de aire libre."""
import math

_G_ECUADOR = 9.7803253359      # m/s², gravedad normal en el ecuador (WGS84)
_K = 0.00193185265241          # constante de Somigliana (WGS84)
_E2 = 0.00669437999013         # primera excentricidad al cuadrado (WGS84)
_AIRE_LIBRE = 3.086e-6         # m/s² que se pierden por cada metro de altura


def gravedad_local(latitud_grados: float, altitud_m: float) -> float:
    """Lo que debe marcar un acelerómetro perfecto en reposo en ese lugar, en m/s²."""
    seno2 = math.sin(math.radians(latitud_grados)) ** 2
    normal = _G_ECUADOR * (1 + _K * seno2) / math.sqrt(1 - _E2 * seno2)
    return normal - _AIRE_LIBRE * altitud_m
