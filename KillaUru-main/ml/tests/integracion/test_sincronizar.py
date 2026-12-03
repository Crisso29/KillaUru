"""`python -m killauru_ml sincronizar <carpeta> <carpeta>…`: desfase de cada celular respecto al primero, a partir
del golpe de sincronización. Patrón AAA.
"""
import pathlib

import pandas as pd
import pytest

from killauru_ml.__main__ import main
from tests.sinteticos import crear_grabacion


def _con_golpes(directorio: pathlib.Path, celular: str, golpes_s: list[float]) -> pathlib.Path:
    """Grabación lisa de 60 s con golpes secos en los segundos pedidos."""
    carpeta = crear_grabacion(directorio, patron="liso", celular_alias=celular)
    acel = pd.read_csv(carpeta / "acelerometro.csv")
    for t in golpes_s:
        acel.loc[int(t * 50), "z"] += 8.0
    acel.to_csv(carpeta / "acelerometro.csv", index=False)
    return carpeta


def test_dos_celulares_con_golpes_salen_con_0_y_el_desfase(
        tmp_path: pathlib.Path, capsys: pytest.CaptureFixture) -> None:
    # Arrange: C2 sintió los golpes 0,8 s después en su propio reloj
    c1 = _con_golpes(tmp_path, "C1", [10.0, 10.5, 11.1])
    c2 = _con_golpes(tmp_path, "C2", [10.8, 11.3, 11.9])
    # Act
    codigo = main(["sincronizar", str(c1), str(c2)])
    # Assert
    assert codigo == 0
    assert "C2: desfase +800.0 ms" in capsys.readouterr().out


def test_un_celular_sin_golpes_sale_con_1(tmp_path: pathlib.Path, capsys: pytest.CaptureFixture) -> None:
    # Arrange
    c1 = _con_golpes(tmp_path, "C1", [10.0, 10.5, 11.1])
    c2 = _con_golpes(tmp_path, "C2", [])
    # Act
    codigo = main(["sincronizar", str(c1), str(c2)])
    # Assert
    assert codigo == 1
    assert "C2" in capsys.readouterr().err
