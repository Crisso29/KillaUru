"""Golpe de sincronización (R-003): tres golpes con los nudillos en el tablero, en los primeros 2 min, alinean los
relojes de los celulares. Se prueba que se encuentran entre la vibración del motor, que un bache suelto no se confunde
con ellos y que el desfase entre dos celulares se mide con menos de 20 ms de dispersión. Patrón AAA.
"""
import numpy as np
import pytest

from killauru_ml.senal.sincronia import ParametrosGolpe, detectar_golpes, sincronia

_HZ = 50
_P = ParametrosGolpe()


def _acelerometro(golpes_s: list[float], duracion_s: float = 180.0, t0_ns: int = 0, semilla: int = 5) -> tuple:
    """Celular en el soporte con el motor encendido (ruido 0,3 m/s²) y un golpe seco en cada instante pedido."""
    rng = np.random.default_rng(semilla)
    n = int(duracion_s * _HZ)
    t_ns = t0_ns + np.arange(n, dtype=np.int64) * (1_000_000_000 // _HZ)
    acel = np.tile([0.0, 0.0, 9.77], (n, 1)) + rng.normal(0, 0.3, (n, 3))
    for t in golpes_s:
        i = int(round(t * _HZ))
        acel[i, 2] += 8.0
        acel[i + 1, 2] -= 4.0
    return t_ns, acel


def test_encuentra_los_tres_golpes_entre_la_vibracion_del_motor() -> None:
    # Arrange
    t_ns, acel = _acelerometro([10.0, 10.5, 11.1])
    # Act
    golpes = detectar_golpes(t_ns, acel, _P)
    # Assert
    assert np.array(golpes) / 1e9 == pytest.approx([10.0, 10.5, 11.1], abs=0.02)


@pytest.mark.parametrize("golpes_s", [[], [30.0], [10.0, 10.5, 11.1 + 3.0], [130.0, 130.5, 131.1]],
                         ids=["sin golpes", "un bache suelto", "el tercero muy tarde", "despues de 2 min"])
def test_sin_los_tres_golpes_a_tiempo_no_encuentra_nada(golpes_s: list[float]) -> None:
    # Arrange
    t_ns, acel = _acelerometro(golpes_s)
    # Act
    golpes = detectar_golpes(t_ns, acel, _P)
    # Assert
    assert golpes == []


def test_mide_el_desfase_entre_dos_celulares_con_relojes_distintos() -> None:
    # Arrange: el celular B arrancó su reloj 3,217 s antes y empezó a grabar 1,3 s después
    a = detectar_golpes(*_acelerometro([10.0, 10.5, 11.1]), _P)
    b = detectar_golpes(*_acelerometro([8.7, 9.2, 9.8], t0_ns=4_517_000_000, semilla=6), _P)
    # Act
    resultado = sincronia(a, b, _P)
    # Assert
    assert resultado.desfase_ns / 1e9 == pytest.approx(3.217, abs=0.02)
    assert resultado.dispersion_ms <= 20
    assert resultado.apto


def test_si_los_golpes_no_coinciden_entre_celulares_no_es_apto() -> None:
    # Arrange: en B el segundo golpe llega 60 ms tarde (no es el mismo golpe)
    a = detectar_golpes(*_acelerometro([10.0, 10.5, 11.1]), _P)
    b = detectar_golpes(*_acelerometro([10.0, 10.56, 11.1], semilla=6), _P)
    # Act
    resultado = sincronia(a, b, _P)
    # Assert
    assert resultado.dispersion_ms > 20
    assert not resultado.apto
