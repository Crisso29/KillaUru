"""Regla del dataset: solo entra lo grabado con un celular cuya última prueba del instrumento salió APTO y sigue
vigente (90 días); la propia prueba (recorrido R00) nunca entra. Patrón AAA.
"""
import datetime
import pathlib

import pytest

from killauru_ml.__main__ import main
from killauru_ml.instrumento.registro import RegistroInstrumentos, registrar
from killauru_ml.lectura.ingerir import ingerir
from tests.sinteticos import crear_grabacion
from tests.sinteticos_instrumento import crear_prueba_instrumento

_MODELO = "Samsung Galaxy A34"  # el de tests/sinteticos.py


def _registro(tmp_path: pathlib.Path, *pruebas: tuple[str, bool]) -> RegistroInstrumentos:
    ruta = tmp_path / "instrumentos.csv"
    for fecha, apto in pruebas:
        registrar(datetime.date.fromisoformat(fecha), "C1", _MODELO, f"{fecha.replace('-', '')}-R00-C1", apto, ruta)
    return RegistroInstrumentos(ruta, vigencia_dias=90)


def _ingerir(tmp_path: pathlib.Path, registro: RegistroInstrumentos, recorrido: str = "R01"):
    carpeta = crear_grabacion(tmp_path / "grabaciones", recorrido=recorrido)  # fecha 2026-10-26, C1
    return ingerir(carpeta, ruta_catalogo=tmp_path / "catalogo.csv", instrumentos=registro)


def test_con_prueba_apto_vigente_la_grabacion_entra(tmp_path: pathlib.Path) -> None:
    # Arrange
    registro = _registro(tmp_path, ("2026-10-20", True))
    # Act
    fila = _ingerir(tmp_path, registro)
    # Assert
    assert fila.estado == "Apta"


@pytest.mark.parametrize("pruebas", [(), (("2026-07-01", True),), (("2026-10-01", True), ("2026-10-20", False)),
                                     (("2026-10-30", True),)],
                         ids=["sin prueba", "prueba vencida", "la ultima salio no apto", "prueba posterior"])
def test_sin_prueba_apto_vigente_la_grabacion_no_entra(tmp_path: pathlib.Path, pruebas: tuple) -> None:
    # Arrange
    registro = _registro(tmp_path, *pruebas)
    # Act
    fila = _ingerir(tmp_path, registro)
    # Assert
    assert fila.estado == "NoApta"
    assert "InstrumentoSinValidar" in fila.motivo


def test_la_prueba_del_instrumento_nunca_entra_al_dataset(tmp_path: pathlib.Path) -> None:
    # Arrange
    registro = _registro(tmp_path, ("2026-10-20", True))
    # Act
    fila = _ingerir(tmp_path, registro, recorrido="R00")
    # Assert
    assert fila.estado == "NoApta"
    assert "PruebaInstrumento" in fila.motivo


def test_validar_instrumento_con_registrar_anota_el_resultado(tmp_path: pathlib.Path) -> None:
    # Arrange
    carpeta = crear_prueba_instrumento(tmp_path)  # 2026-12-03, C1
    ruta = tmp_path / "instrumentos.csv"
    # Act
    codigo = main(["validar-instrumento", str(carpeta), "--registrar", str(ruta)])
    # Assert
    assert codigo == 0
    assert RegistroInstrumentos(ruta, vigencia_dias=90).motivos("C1", _MODELO, datetime.date(2026, 12, 10)) == []
