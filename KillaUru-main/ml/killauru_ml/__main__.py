"""T014 / FR-016 — despachador de etapas: python -m killauru_ml <etapa> [opciones].

Cada etapa implementada tiene su función `_etapa_*` en `_ETAPAS`; las demás responden 2 (pendiente). Los imports van
dentro de cada etapa para que `estado` o `validar-etiquetas` no carguen TensorFlow.
Códigos de salida: 0 correcto, 1 los datos (o la versión en la puerta) no pasan, 2 pendiente o necesita datos reales.
"""
from __future__ import annotations

import argparse
import json
import pathlib
import sys
from collections.abc import Callable

_PENDIENTE = 2


def _parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="python -m killauru_ml",
                                     description="Pipeline KillaUru ML — etapas del dataset y el modelo")
    etapas = parser.add_subparsers(dest="etapa", required=True)
    _agregar_datos(etapas)
    _agregar_instrumento(etapas)
    _agregar_modelo(etapas)
    return parser


def _agregar_datos(etapas: argparse._SubParsersAction) -> None:
    """Recolección, etiquetado, ventanas y partición."""
    ingerir = etapas.add_parser("ingerir", help="Verifica una grabación y la registra en el catálogo")
    ingerir.add_argument("carpeta", help="Ruta a la carpeta de grabación")
    ingerir.add_argument("--subir", action="store_true", help="Subir a R2 privado tras ingerir")
    ingerir.add_argument("--catalogo", default=None, help="Ruta alternativa del catálogo")
    ingerir.add_argument("--instrumentos", default=None, help="Ruta alternativa del registro de instrumentos")
    etapas.add_parser("candidatos", help="Lista picos candidatos para etiquetar")
    validar = etapas.add_parser("validar-etiquetas", help="Valida archivos de etiquetas")
    validar.add_argument("archivo", help="Ruta al archivo JSON de etiquetas")
    etapas.add_parser("acuerdo", help="Calcula κ de Cohen del doble etiquetado")
    etapas.add_parser("ventanas", help="Genera ventanas de 500 ms (data-model §5)")
    etapas.add_parser("particion", help="Verifica la partición declarada en config/particion.yaml")


def _agregar_instrumento(etapas: argparse._SubParsersAction) -> None:
    """Validación del celular como instrumento de medida y alineación de relojes entre celulares."""
    instrumento = etapas.add_parser("validar-instrumento", help="Valida un celular con la prueba guiada del Grabador")
    instrumento.add_argument("carpeta", help="Carpeta de la prueba del instrumento")
    instrumento.add_argument("--config", default="config", help="Carpeta con instrumento.yaml")
    instrumento.add_argument("--registrar", nargs="?", const="", default=None,
                             help="Anota el resultado en datos/instrumentos.csv (o en la ruta dada)")
    sincronizar = etapas.add_parser("sincronizar", help="Desfase entre celulares por el golpe de sincronización")
    sincronizar.add_argument("carpetas", nargs="+", help="Carpetas del mismo recorrido; la primera es la referencia")
    sincronizar.add_argument("--config", default="config", help="Carpeta con instrumento.yaml")


def _agregar_modelo(etapas: argparse._SubParsersAction) -> None:
    """Entrenamiento, publicación, seguimiento y la ejecución de punta a punta."""
    etapas.add_parser("entrenar", help="Entrena el MLP").add_argument("--version", required=True, help="Ej. 1.0.0")
    etapas.add_parser("evaluar", help="Evalúa el modelo cuantizado sobre prueba")
    etapas.add_parser("cuantizar", help="Exporta a TFLite int8 con TFLiteConverter")
    puerta = etapas.add_parser("puerta", help="Aplica las 7 condiciones de FR-028; si aprueba, escribe el manifiesto")
    puerta.add_argument("--version", required=True, help="Versión candidata en modelos/<versión>/")
    puerta.add_argument("--config", default="config", help="Carpeta con puerta.yaml")
    etapas.add_parser("estado", help="Muestra horas, ventanas y métricas de validación (FR-034)")
    todo = etapas.add_parser("todo", help="Ventanas → partición → entrenar → cuantizar → evaluar → puerta")
    todo.add_argument("--version", required=True, help="Versión candidata")
    todo.add_argument("--sintetico", action="store_true", help="Usar dataset sintético (CI/tests)")
    todo.add_argument("--verificar-huella", action="store_true", help="Falla si la huella cambia")


def _etapa_ingerir(args: argparse.Namespace) -> int:
    from killauru_ml.instrumento.registro import RegistroInstrumentos
    from killauru_ml.lectura.ingerir import ingerir
    catalogo = pathlib.Path(args.catalogo) if args.catalogo else None
    registro = RegistroInstrumentos.por_defecto(pathlib.Path(args.instrumentos) if args.instrumentos else None)
    fila = ingerir(pathlib.Path(args.carpeta), ruta_catalogo=catalogo, subir=args.subir, instrumentos=registro)
    print(f"{fila.grabacion_id}: {fila.estado} {fila.motivo}")
    return 0 if fila.estado == "Apta" else 1


def _etapa_validar_instrumento(args: argparse.Namespace) -> int:
    """0 = APTO (graba dataset); 1 = NO APTO o prueba incompleta. Deja validacion-instrumento.json en la carpeta."""
    from killauru_ml.instrumento.limites import Limites
    from killauru_ml.instrumento.validar import (
        InstrumentoError,
        escribir_informe,
        lineas_informe,
        validar_instrumento,
    )
    carpeta = pathlib.Path(args.carpeta)
    try:
        informe = validar_instrumento(carpeta, Limites.leer(pathlib.Path(args.config) / "instrumento.yaml"))
    except InstrumentoError as error:
        print(f"ERROR: {error}", file=sys.stderr)
        return 1
    print("\n".join(lineas_informe(informe)))
    escribir_informe(informe, carpeta)
    if args.registrar is not None:
        _registrar(informe, args.registrar)
    return 0 if informe.apto else 1


def _registrar(informe, ruta: str) -> None:
    """Anota la prueba en el registro de instrumentos que consulta `ingerir`."""
    import datetime

    from killauru_ml.instrumento.registro import RUTA_REGISTRO, registrar
    registrar(datetime.date.fromisoformat(informe.fecha), informe.celular, informe.marca_modelo,
              informe.grabacion_id, informe.apto, pathlib.Path(ruta) if ruta else RUTA_REGISTRO)


def _etapa_sincronizar(args: argparse.Namespace) -> int:
    """0 = todos los celulares alineados a ±20 ms; 1 = falta el golpe en alguno o no coinciden."""
    from killauru_ml.instrumento.sincronizar import sincronizar_carpetas
    from killauru_ml.senal.sincronia import ParametrosGolpe
    parametros = ParametrosGolpe.leer(pathlib.Path(args.config) / "instrumento.yaml")
    lineas, errores = sincronizar_carpetas([pathlib.Path(c) for c in args.carpetas], parametros)
    print("\n".join(lineas))
    for error in errores:
        print(f"ERROR: {error}", file=sys.stderr)
    return 1 if errores else 0


def _etapa_particion(_args: argparse.Namespace) -> int:
    from killauru_ml.particion.declaracion import CONJUNTOS, leer_declaracion
    declaracion = leer_declaracion(pathlib.Path("config/particion.yaml"))
    estado = "congelada" if declaracion.congelada else "borrador"
    conteos = ", ".join(f"{conjunto} {len(declaracion.recorridos(conjunto))}" for conjunto in CONJUNTOS)
    print(f"Dataset {declaracion.version} — {estado} — recorridos: {conteos} — huella {declaracion.huella()[:12]}")
    return 0


def _etapa_validar_etiquetas(args: argparse.Namespace) -> int:
    from killauru_ml.etiquetado.validar_etiquetas import EtiquetaError, validar_etiqueta
    ruta = pathlib.Path(args.archivo)
    errores = 0
    for etiqueta in json.loads(ruta.read_text()) if ruta.exists() else []:
        try:
            validar_etiqueta(etiqueta)
        except EtiquetaError as error:
            print(f"ERROR: {error}", file=sys.stderr)
            errores += 1
    return 0 if errores == 0 else 1


def _etapa_estado(_args: argparse.Namespace) -> int:
    from killauru_ml.estado import obtener_estado
    print(json.dumps(obtener_estado(), indent=2, ensure_ascii=False))
    return 0


def _etapa_todo(args: argparse.Namespace) -> int:
    if not args.sintetico:
        print("todo sin --sintetico requiere datos reales (T032).", file=sys.stderr)
        return _PENDIENTE
    from killauru_ml.pipeline.sintetico import ejecutar_todo_sintetico
    return ejecutar_todo_sintetico(args.version)


def _etapa_puerta(args: argparse.Namespace) -> int:
    """0 = aprobada (manifiesto escrito); 1 = rechazada."""
    from killauru_ml.modelo.etapa_puerta import ejecutar_puerta
    from killauru_ml.modelo.puerta import UmbralesPuerta
    umbrales = UmbralesPuerta.leer(pathlib.Path(args.config) / "puerta.yaml")
    return ejecutar_puerta(pathlib.Path("modelos") / args.version, umbrales)


_ETAPAS: dict[str, Callable[[argparse.Namespace], int]] = {
    "ingerir": _etapa_ingerir,
    "validar-instrumento": _etapa_validar_instrumento,
    "sincronizar": _etapa_sincronizar,
    "particion": _etapa_particion,
    "validar-etiquetas": _etapa_validar_etiquetas,
    "estado": _etapa_estado,
    "todo": _etapa_todo,
    "puerta": _etapa_puerta,
}


def _salida_utf8() -> None:
    """La consola de Windows usa cp1252 y no sabe escribir «≥» ni «²» de los informes."""
    for flujo in (sys.stdout, sys.stderr):
        if hasattr(flujo, "reconfigure"):
            flujo.reconfigure(encoding="utf-8")


def main(argv: list[str] | None = None) -> int:
    _salida_utf8()
    args = _parser().parse_args(argv)
    etapa = _ETAPAS.get(args.etapa)
    if etapa is None:
        print(f"Etapa '{args.etapa}' aún no implementada en esta fase.", file=sys.stderr)
        return _PENDIENTE
    return etapa(args)


if __name__ == "__main__":
    sys.exit(main())
