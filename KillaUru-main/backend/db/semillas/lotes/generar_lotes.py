"""005/T004 · D2, D3: genera los lotes de ejemplo sobre la polilínea real de la PE-28A.

Sin `loteId` (lo pone el servidor) y con un solo seudónimo por lote. Los puntos salen del tramo demo (km 268 en
adelante), uno por kilómetro, detectados cada 90 s: unos 40 km/h, así Anomalías no los descarta por velocidad.
El servidor rechaza lo detectado hace más de 7 días: vuelve a correr este script antes de usarlos a mano.

    python db/semillas/lotes/generar_lotes.py
"""
import json
import math
import uuid
from datetime import UTC, datetime, timedelta
from pathlib import Path

AQUI = Path(__file__).resolve().parent
CORREDOR = AQUI.parents[1] / "datos" / "corredor_pe28a.geojson"
RADIO_M = 6371008.8  # el de GeodesiaLocal y del corredor
SEUDONIMO_BUENOS = "6b1c9d3e-2f4a-4b8e-9c7d-1a2b3c4d5e6f"  # el del quickstart
SEUDONIMO_ERRORES = "3f2e1d0c-9b8a-4765-8432-10fedcba9876"
OTRO_SEUDONIMO = "0d9c8b7a-6f5e-4d3c-8b2a-197f6e5d4c3b"

# Índice → (cambio, motivo esperado). El 43 repite el eventoId del 42: el servidor lo cuenta como duplicado.
ERRORES = {
    3: ("sin severidad", "EsquemaInvalido"),
    8: ("severidad de texto", "EsquemaInvalido"),
    13: ("confidence 0,74", "ConfidenceBajo"),
    18: ("precisión 35 m", "PrecisionGpsInsuficiente"),
    23: ("tipo desconocido", "TipoDesconocido"),
    28: ("detectado hace 8 días", "TimestampFueraDeRango"),
    33: ("a unos 550 m de la vía", "FueraDelCorredor"),
    38: ("otro seudónimo", "SeudonimoInconsistente"),
}


def distancia_m(a, b):
    """Haversine entre dos puntos [lon, lat]."""
    f1, f2 = math.radians(a[1]), math.radians(b[1])
    df, dl = f2 - f1, math.radians(b[0] - a[0])
    h = math.sin(df / 2) ** 2 + math.cos(f1) * math.cos(f2) * math.sin(dl / 2) ** 2
    return 2 * RADIO_M * math.asin(math.sqrt(h))


def puntos_cada_km(vertices, desde_km, cantidad):
    """Un vértice por kilómetro desde `desde_km`, recorriendo la polilínea."""
    puntos, acumulado, siguiente = [], 0.0, desde_km * 1000
    for previo, actual in zip(vertices, vertices[1:], strict=False):
        acumulado += distancia_m(previo, actual)
        if acumulado >= siguiente:
            puntos.append(actual)
            siguiente += 1000
            if len(puntos) == cantidad:
                return puntos
    raise ValueError("la vía no alcanza para tantos puntos")


def evento(nombre, punto, detectado, seudonimo):
    return {
        "eventoId": str(uuid.uuid5(uuid.NAMESPACE_URL, f"killauru/semillas/{nombre}")),
        "detectadoUtc": detectado.isoformat(timespec="milliseconds").replace("+00:00", "Z"),
        "latitud": punto[1], "longitud": punto[0], "precisionMetros": 6.5, "tipo": "Bache", "severidad": 3,
        "confidence": 0.91, "modeloVersion": "1.0.0", "seudonimo": seudonimo,
    }


def lote(nombre, vertices, desde_km, seudonimo, ahora):
    puntos = puntos_cada_km(vertices, desde_km, 50)
    inicio = ahora - timedelta(minutes=1) - timedelta(seconds=90 * 49)
    return [evento(f"{nombre}/{i}", p, inicio + timedelta(seconds=90 * i), seudonimo) for i, p in enumerate(puntos)]


def con_errores(eventos, vertices):
    e = eventos
    del e[3]["severidad"]
    e[8]["severidad"] = "alta"
    e[13]["confidence"] = 0.74
    e[18]["precisionMetros"] = 35.0
    e[23]["tipo"] = "Charco"
    e[28]["detectadoUtc"] = (datetime.fromisoformat(e[28]["detectadoUtc"]) - timedelta(days=8)) \
        .isoformat(timespec="milliseconds").replace("+00:00", "Z")
    e[33]["latitud"] += 0.005
    lejos = min(distancia_m([e[33]["longitud"], e[33]["latitud"]], v) for v in vertices)
    assert lejos > 200, f"el punto fuera del corredor quedó a {lejos:.0f} m de la vía"
    e[38]["seudonimo"] = OTRO_SEUDONIMO
    e[43]["eventoId"] = e[42]["eventoId"]
    return e


def escribir(nombre, contenido):
    (AQUI / nombre).write_text(json.dumps(contenido, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main():
    geo = json.loads(CORREDOR.read_text(encoding="utf-8"))
    vertices = geo["geometry"]["coordinates"]
    km_demo = geo["properties"]["demo_km_inicio"]
    ahora = datetime.now(UTC)
    escribir("lote-50-buenos.json", {"eventos": lote("buenos", vertices, km_demo, SEUDONIMO_BUENOS, ahora)})
    errores = con_errores(lote("errores", vertices, km_demo + 0.5, SEUDONIMO_ERRORES, ahora), vertices)
    escribir("lote-con-errores.json", {"eventos": errores})
    escribir("lote-con-errores.esperado.json", {
        "seudonimo": SEUDONIMO_ERRORES, "aceptados": 50 - len(ERRORES) - 1, "duplicados": 1,
        "rechazados": [{"indice": i, "motivo": m, "cambio": c} for i, (c, m) in ERRORES.items()],
    })


if __name__ == "__main__":
    main()
