"""`python -m killauru_ml validar-instrumento <carpeta>`: informe APTO / NO APTO por criterio. Patrón AAA."""
import json
import pathlib

import pytest

from killauru_ml.__main__ import main
from tests.sinteticos_instrumento import Celular, crear_prueba_instrumento


def test_un_celular_bueno_sale_con_0_y_deja_el_informe(tmp_path: pathlib.Path, capsys: pytest.CaptureFixture) -> None:
    # Arrange
    carpeta = crear_prueba_instrumento(tmp_path)
    # Act
    codigo = main(["validar-instrumento", str(carpeta)])
    # Assert
    assert codigo == 0
    assert "APTO" in capsys.readouterr().out
    informe = json.loads((carpeta / "validacion-instrumento.json").read_text(encoding="utf-8"))
    assert informe["apto"] is True
    assert informe["marca_modelo"] == "Samsung Galaxy A34"


def test_un_celular_con_defecto_sale_con_1_y_nombra_el_criterio(
        tmp_path: pathlib.Path, capsys: pytest.CaptureFixture) -> None:
    # Arrange
    carpeta = crear_prueba_instrumento(tmp_path, Celular(escala_giro=1.10))
    # Act
    codigo = main(["validar-instrumento", str(carpeta)])
    # Assert
    assert codigo == 1
    assert "NO APTO  Escala del giroscopio" in capsys.readouterr().out


def test_una_prueba_incompleta_sale_con_1_y_dice_que_falta(
        tmp_path: pathlib.Path, capsys: pytest.CaptureFixture) -> None:
    # Arrange
    carpeta = crear_prueba_instrumento(tmp_path, Celular(pasos_omitidos=("x-abajo",)))
    # Act
    codigo = main(["validar-instrumento", str(carpeta)])
    # Assert
    assert codigo == 1
    assert "prueba-x-abajo" in capsys.readouterr().err
