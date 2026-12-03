"""Validación del instrumento (celular + Grabador) antes de grabar el dataset — protocolo/validacion-instrumento.md.

Cada prueba le pone al celular sintético un defecto conocido y comprueba que el criterio que lo mide sale NO APTO y
los demás no se enteran. Patrón AAA.
"""
import pathlib

import pytest

from killauru_ml.instrumento.gravedad_local import gravedad_local
from killauru_ml.instrumento.limites import Limites
from killauru_ml.instrumento.validar import (
    Informe,
    InstrumentoError,
    lineas_informe,
    validar_instrumento,
)
from tests.sinteticos_instrumento import Celular, crear_prueba_instrumento

_LIMITES = Limites.leer(pathlib.Path("config/instrumento.yaml"))


def _validar(tmp_path: pathlib.Path, celular: Celular | None = None) -> Informe:
    return validar_instrumento(crear_prueba_instrumento(tmp_path, celular or Celular()), _LIMITES)


def _no_aptos(informe: Informe) -> set[str]:
    return {criterio.nombre for criterio in informe.criterios if not criterio.apto}


# --- Gravedad de referencia ---

def test_gravedad_en_el_ecuador_a_nivel_del_mar_es_la_normal_wgs84() -> None:
    # Arrange
    latitud, altitud = 0.0, 0.0
    # Act
    g = gravedad_local(latitud, altitud)
    # Assert
    assert g == pytest.approx(9.7803253, abs=1e-6)


def test_gravedad_en_huamanga_baja_por_la_altura() -> None:
    # Arrange
    latitud, altitud = -13.1627, 2761.0
    # Act
    g = gravedad_local(latitud, altitud)
    # Assert
    assert g == pytest.approx(9.7745, abs=0.001)


# --- Un buen celular ---

def test_un_celular_sin_defectos_es_apto_en_todo(tmp_path: pathlib.Path) -> None:
    # Arrange
    celular = Celular()
    # Act
    informe = _validar(tmp_path, celular)
    # Assert
    assert _no_aptos(informe) == set()
    assert informe.apto


def test_el_informe_trae_la_calibracion_medida_por_eje(tmp_path: pathlib.Path) -> None:
    # Arrange
    celular = Celular(escala=(1.01, 0.99, 1.0), sesgo=(0.1, -0.1, 0.05))
    # Act
    informe = _validar(tmp_path, celular)
    # Assert
    assert informe.calibracion["escala"] == pytest.approx([1.01, 0.99, 1.0], abs=0.002)
    assert informe.calibracion["sesgo_ms2"] == pytest.approx([0.1, -0.1, 0.05], abs=0.01)


# --- Cada defecto lo encuentra su criterio ---

@pytest.mark.parametrize(("celular", "criterio"), [
    (Celular(escala=(1.0, 1.0, 1.04)), "Escala por eje"),
    (Celular(sesgo=(0.5, 0.0, 0.0)), "Sesgo por eje"),
    (Celular(ruido=0.2), "Ruido del acelerómetro"),
    (Celular(sesgo_giro=0.05), "Sesgo del giroscopio"),
    (Celular(escala_giro=1.06), "Escala del giroscopio"),
    (Celular(hz=40.0), "Frecuencia de muestreo"),
    (Celular(gps_precision_m=30.0), "Precisión GPS"),
    (Celular(gps_dispersion_m=15.0), "Dispersión GPS (95 %)"),
])
def test_cada_defecto_sale_no_apto_en_su_criterio(tmp_path: pathlib.Path, celular: Celular, criterio: str) -> None:
    # Arrange: celular con un solo defecto
    # Act
    informe = _validar(tmp_path, celular)
    # Assert
    assert criterio in _no_aptos(informe)
    assert not informe.apto


def test_una_escala_mala_en_z_tambien_desvia_la_gravedad_en_reposo(tmp_path: pathlib.Path) -> None:
    # Arrange
    celular = Celular(escala=(1.0, 1.0, 1.05))
    # Act
    informe = _validar(tmp_path, celular)
    # Assert
    assert "Gravedad en reposo" in _no_aptos(informe)


def test_apoyado_inclinado_en_un_libro_sigue_midiendo_bien_sesgo_y_escala(tmp_path: pathlib.Path) -> None:
    # Arrange: nadie logra dejar el celular derecho de canto; se apoya 15° en un libro
    celular = Celular(inclinacion_grados=15, escala=(1.01, 0.99, 1.0), sesgo=(0.1, -0.1, 0.05))
    # Act
    informe = _validar(tmp_path, celular)
    # Assert
    assert _no_aptos(informe) == set()
    assert informe.calibracion["escala"] == pytest.approx([1.01, 0.99, 1.0], abs=0.002)
    assert informe.calibracion["sesgo_ms2"] == pytest.approx([0.1, -0.1, 0.05], abs=0.01)


def test_si_el_celular_se_cae_mientras_mide_lo_dice(tmp_path: pathlib.Path) -> None:
    # Arrange
    celular = Celular(se_mueve_en=("x-arriba",))
    # Act
    informe = _validar(tmp_path, celular)
    # Assert
    assert "Quietud en las posiciones" in _no_aptos(informe)


def test_si_se_acomoda_al_principio_y_luego_queda_quieto_se_usan_sus_3_segundos_mas_quietos(
        tmp_path: pathlib.Path) -> None:
    # Arrange: de canto se resbala los primeros 5 s y luego queda quieto (lo que pasó con el C1)
    celular = Celular(se_acomoda_en=("x-arriba",), escala=(1.01, 0.99, 1.0))
    # Act
    informe = _validar(tmp_path, celular)
    # Assert
    assert _no_aptos(informe) == set()
    assert informe.calibracion["escala"] == pytest.approx([1.01, 0.99, 1.0], abs=0.002)


def test_si_no_se_pone_de_canto_ni_parado_faltan_ejes(tmp_path: pathlib.Path) -> None:
    # Arrange: se quedó plano en los pasos de canto y parado
    celular = Celular(sin_canto=True)
    # Act
    informe = _validar(tmp_path, celular)
    # Assert: sin las seis direcciones el sesgo y la escala no se pueden medir; no se inventan números
    assert "Direcciones cubiertas" in _no_aptos(informe)
    assert {"Sesgo por eje", "Escala por eje"} <= _no_aptos(informe)
    assert informe.calibracion == {"sesgo_ms2": None, "escala": None}
    assert any("Escala por eje: sin medir" in linea for linea in lineas_informe(informe))


def test_si_falta_un_paso_de_la_prueba_lo_dice(tmp_path: pathlib.Path) -> None:
    # Arrange
    carpeta = crear_prueba_instrumento(tmp_path, Celular(pasos_omitidos=("giro",)))
    # Act / Assert
    with pytest.raises(InstrumentoError, match="prueba-giro"):
        validar_instrumento(carpeta, _LIMITES)


def test_un_celular_sin_giroscopio_no_sirve_y_lo_dice(tmp_path: pathlib.Path) -> None:
    # Arrange: celulares baratos como el Galaxy A12 traen solo acelerómetro; el modelo usa el giroscopio (features 15–17)
    carpeta = crear_prueba_instrumento(tmp_path)
    (carpeta / "giroscopio.csv").write_text("t_ns,x,y,z\n", encoding="utf-8")
    # Act / Assert
    with pytest.raises(InstrumentoError, match="no tiene giroscopio"):
        validar_instrumento(carpeta, _LIMITES)
