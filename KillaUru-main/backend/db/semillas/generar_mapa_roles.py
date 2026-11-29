"""006/T003: genera `mapa-roles.sql`, anomalías en los 4 grupos del quickstart de 006 sobre la PE-28A real.

- dentro: el punto está dentro del polígono demo (la ve el anónimo);
- borde: FUERA del polígono demo, pero en una celda que lo toca (el anónimo NO la ve: se filtra punto a punto);
- fuera: lejos del tramo demo (solo conductores y administradores);
- no Activa: una por estado (PendienteConfirmacion, Expirada, Reparada, Descartada), solo para el administrador.

El tramo demo es más angosto que una celda (0,005° ≈ 550 m): ninguna celda queda entera dentro, todas las del demo
son de borde y el anónimo siempre se filtra punto a punto (`FuenteCeldasAnomalias`). La celda se calcula como
`Celda.IdDe` (KillaUru.Shared) y el polígono es el de `tramo_demo.geojson`, el mismo de `Mapa:PoligonoDemo`. `MapaRolesSemillaTests` aplica el SQL y comprueba con la API qué ve cada rol.

    python db/semillas/generar_mapa_roles.py
"""
import json
import math
import uuid
from pathlib import Path

AQUI = Path(__file__).resolve().parent
DATOS = AQUI.parent / "datos"
PASO, DESP_LAT, DESP_LON, BASE = 0.005, 18_000, 36_000, 100_000
RADIO_M = 6371008.8
ESTADOS_NO_ACTIVOS = {2: "PendienteConfirmacion", 3: "Expirada", 4: "Reparada", 5: "Descartada"}


def celda(lat, lon):
    return (math.floor(lat / PASO) + DESP_LAT) * BASE + math.floor(lon / PASO) + DESP_LON


def esquinas(lat, lon):
    i, j = math.floor(lat / PASO), math.floor(lon / PASO)
    return [(a * PASO, b * PASO) for a in (i, i + 1) for b in (j, j + 1)]


def contiene(poligono, lat, lon):
    """Rayo hacia el este (par/impar), sobre [lon, lat]."""
    dentro = False
    for (x1, y1), (x2, y2) in zip(poligono, poligono[1:] + poligono[:1], strict=True):
        if (y1 > lat) != (y2 > lat) and lon < (x2 - x1) * (lat - y1) / (y2 - y1) + x1:
            dentro = not dentro
    return dentro


def distancia_m(a, b):
    f1, f2 = math.radians(a[1]), math.radians(b[1])
    h = math.sin((f2 - f1) / 2) ** 2 + math.cos(f1) * math.cos(f2) * math.sin(math.radians(b[0] - a[0]) / 2) ** 2
    return 2 * RADIO_M * math.asin(math.sqrt(h))


def vertices_con_km(via):
    km = 0.0
    for previo, actual in zip([via[0], *via[:-1]], via, strict=True):
        km += distancia_m(previo, actual) / 1000
        yield actual, km


def grupo_de(poligono, lon, lat):
    if contiene(poligono, lat, lon):
        return "dentro"
    return "borde" if any(contiene(poligono, a, b) for a, b in esquinas(lat, lon)) else "fuera"


def elegir(via, poligono):
    """Vértices de la vía para cada grupo, cada uno en una celda distinta."""
    grupos, usadas = {"dentro": [], "borde": [], "fuera": []}, set()
    for (lon, lat), km in vertices_con_km(via):
        c = celda(lat, lon)
        grupo = grupo_de(poligono, lon, lat)
        if grupo == "fuera" and km > 150:
            continue  # «fuera» bien lejos del tramo demo (km 268 en adelante)
        if c not in usadas and len(grupos[grupo]) < (5 if grupo == "dentro" else 1):
            grupos[grupo].append((lon, lat, km))
            usadas.add(c)
    return grupos


def fila(nombre, estado, lon, lat, km):
    ident = uuid.uuid5(uuid.NAMESPACE_URL, f"killauru/semillas/mapa-roles/{nombre}")
    vence = "now() - interval '1 hour'" if estado == 3 else "now() + interval '3 days'"
    return (f"('{ident}', 1, {estado}, 0, 3, ST_SetSRID(ST_MakePoint({lon}, {lat}), 4326)::geography, "
            f"{celda(lat, lon)}, {km:.3f}, now() - interval '1 hour', {vence}, now() - interval '1 hour', now())"
            f", -- {nombre}")


def main():
    via = json.loads((DATOS / "corredor_pe28a.geojson").read_text(encoding="utf-8"))["geometry"]["coordinates"]
    poligono = json.loads((DATOS / "tramo_demo.geojson").read_text(encoding="utf-8"))["geometry"]["coordinates"][0]
    grupos = elegir(via, poligono)
    filas = [fila("dentro", 1, *grupos["dentro"][0]), fila("borde", 1, *grupos["borde"][0]),
             fila("fuera", 1, *grupos["fuera"][0])]
    filas += [fila(nombre.lower(), e, *grupos["dentro"][i]) for i, (e, nombre) in enumerate(ESTADOS_NO_ACTIVOS.items(), 1)]
    filas[-1] = filas[-1].replace("), --", ") --")
    (AQUI / "mapa-roles.sql").write_text(
        "-- Generado por db/semillas/generar_mapa_roles.py (006/T003). Datos sintéticos sobre la PE-28A real.\n"
        "-- Grupos del quickstart de 006: dentro, borde (fuera del polígono, celda que lo toca), fuera y no Activa.\n"
        "INSERT INTO anomalias.anomalia\n"
        "    (id, tipo, estado, persistencia, severidad_mostrada, posicion, celda, km_via,\n"
        "     ultima_deteccion_utc, vence_utc, estado_desde_utc, actualizada_utc)\nVALUES\n"
        + "\n".join(filas) + "\nON CONFLICT (id) DO NOTHING;\n", encoding="utf-8")


if __name__ == "__main__":
    main()
