"""Resume una corrida de capacidad: por escalón, lo que llegó, lo que se procesó, la cola, latencias y recursos."""
import csv, json, sys, os

ESCALON_S = 180


def mib(texto):
    t = texto.strip()
    for suf, f in (('GiB', 1024), ('MiB', 1), ('KiB', 1 / 1024)):
        if t.endswith(suf):
            return float(t[:-len(suf)]) * f
    return 0.0


def filas(carpeta):
    with open(os.path.join(carpeta, 'monitor.csv'), encoding='utf-8') as f:
        out = []
        for r in csv.DictReader(f):
            try:
                out.append({'t': int(r['t']), 'pend': int(r['pendientes']), 'ret': int(r['retraso_s']),
                            'rec': int(r['recibidos']), 'cpu_api': float(r['cpu_api']), 'mem_api': mib(r['mem_api']),
                            'cpu_pg': float(r['cpu_pg']), 'mem_pg': mib(r['mem_pg'])})
            except (ValueError, KeyError, TypeError):
                pass
        return out


def metrica(datos, nombre):
    m = datos['metrics'].get(nombre)
    return m['values'] if m else {}


def resumir(carpeta, nucleos):
    datos = json.load(open(os.path.join(carpeta, 'resumen.json'), encoding='utf-8'))
    mon = filas(carpeta)
    t0 = mon[0]['t']
    escalones = sorted({int(k.split('escalon:')[1].rstrip('}')) for k in datos['metrics'] if 'escalon:' in k})
    print(f"\n### {nucleos} núcleo(s)\n")
    print('| Celulares | Llegan ev/s | Procesa ev/s | Cola al final | Retraso máx | Lote p95 | Mapa p95 | 5xx | 503 | Perdidas k6 | CPU API+BD | RAM API+BD |')
    print('|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|')
    for i, e in enumerate(escalones):
        a, b = t0 + i * ESCALON_S, t0 + (i + 1) * ESCALON_S
        tramo = [r for r in mon if a <= r['t'] <= b]
        if len(tramo) < 2:
            continue
        dt = tramo[-1]['t'] - tramo[0]['t']
        llegan = (tramo[-1]['rec'] - tramo[0]['rec']) / dt
        procesa = llegan - (tramo[-1]['pend'] - tramo[0]['pend']) / dt
        lote = metrica(datos, f'http_req_duration{{ruta:lote,escalon:{e}}}').get('p(95)', 0)
        mapa = metrica(datos, f'http_req_duration{{ruta:mapa,escalon:{e}}}').get('p(95)', 0)
        e5 = metrica(datos, f'errores_5xx{{escalon:{e}}}').get('rate', 0) * 100
        c503 = metrica(datos, f'contrapresion_503{{escalon:{e}}}').get('rate', 0) * 100
        caidas = metrica(datos, f'dropped_iterations{{escalon:{e}}}').get('count', 0)
        cpu = sum(r['cpu_api'] + r['cpu_pg'] for r in tramo) / len(tramo)
        ram = max(r['mem_api'] + r['mem_pg'] for r in tramo)
        print(f"| {e:,} | {llegan:.0f} | {procesa:.0f} | {tramo[-1]['pend']:,} | {max(r['ret'] for r in tramo)} s | "
              f"{lote:.0f} ms | {mapa:.0f} ms | {e5:.1f} % | {c503:.1f} % | {caidas:.0f} | {cpu:.0f} % | {ram/1024:.1f} GB |")
    fin = mon[-1]
    print(f"\nDespués de k6 (2 min): cola {fin['pend']:,}, retraso {fin['ret']} s.")


if __name__ == '__main__':
    base = os.path.join(os.environ['CLAUDE_JOB_DIR'], 'tmp', 'cap')
    for n in sys.argv[1:]:
        c = os.path.join(base, f'n{n}')
        if os.path.exists(os.path.join(c, 'resumen.json')):
            resumir(c, n)
