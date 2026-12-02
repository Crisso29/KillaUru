// Diseño 2026-12 — Perfil del corredor (FR-019): la subida de la PE-28A con su altitud real y las anomalías activas
// encima, en su km. Debajo, una franja por cada tramo de 10 km pintada con la severidad más alta del tramo.
// Reemplaza a la «franja» de barras: la altitud explica por qué se juntan anomalías en las subidas.
import type { AnomaliaFeature } from '@/api/dtos/002-mapa'
import { NOMBRE_SEVERIDAD, PlacaKm, TablaOculta } from '@/compartido/ui'
import { formatearKm } from '@/compartido/formato/km'
import { PERFIL_CORREDOR } from '@/config/perfilCorredor'
import { agruparEnFranja, type TramoFranja } from '../modelo/franja'
import { altitudEnKm, escalaPerfil, puntoMasAlto } from '../modelo/perfil'
import { TEXTOS_RESUMEN } from '../textos'

const ANCHO = 1000, ALTO = 210, Y_FRANJA = ALTO + 10
const escala = escalaPerfil(PERFIL_CORREDOR, { ancho: ANCHO, alto: ALTO })
const TRAMOS = 34 // 0 a 33: el último tramo llega al km 335 (franja.ts recorta en 332,999)
// Pueblos de los extremos y placas cada 50 km, como en el prototipo (Ayacucho en el 333; la vía sigue 2 km más).
const PLACAS: Array<[number, string?]> = [[0, 'Pisco'], [50], [100], [150], [200], [250], [300], [333, 'Ayacucho']]
const textos = TEXTOS_RESUMEN.perfil

/** «4729» → «4 729»: el millar con espacio, como en las señales de la vía. */
const metros = (valor: number) => `${String(Math.round(valor)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} m`

export function PerfilCorredor({ anomalias }: { anomalias: AnomaliaFeature[] }) {
  const ordenadas = [...anomalias].sort((una, otra) => una.properties.kmVia - otra.properties.kmVia)
  return (
    <section className="card perfil-corredor" aria-label={TEXTOS_RESUMEN.franjaCorredor}>
      <div className="card-h"><h3>{TEXTOS_RESUMEN.franjaCorredor}</h3></div>
      <p className="card-sub">{textos.subtitulo}</p>
      <div className="card-b">
        <Dibujo anomalias={ordenadas} />
        <EjeKm />
        {anomalias.length === 0 && <p className="hint">{TEXTOS_RESUMEN.vacio.franja}</p>}
        <p className="perfil-fuente">{textos.fuente}</p>
        <TablaAnomalias anomalias={ordenadas} />
      </div>
    </section>
  )
}

/** El dibujo es decorativo: la misma información va en `TablaAnomalias` para el lector de pantalla. */
function Dibujo({ anomalias }: { anomalias: AnomaliaFeature[] }) {
  return (
    <svg viewBox={`0 -24 ${ANCHO} ${Y_FRANJA + 34}`} aria-hidden="true" focusable="false">
      <Relieve />
      <Cima />
      <Puntos anomalias={anomalias} />
      <Tramos franjas={agruparEnFranja(anomalias)} />
    </svg>
  )
}

/** Área azul de la vía, con una guía cada mil metros. */
function Relieve() {
  return (
    <g className="perfil-relieve">
      <defs>
        <linearGradient id="perfil-degradado" x1={0} y1={0} x2={0} y2={1}>
          <stop offset={0} className="perfil-degradado-alto" />
          <stop offset={1} className="perfil-degradado-bajo" />
        </linearGradient>
      </defs>
      {escala.guias.map((guia) => (
        <g key={guia}>
          <line className="perfil-guia" x1={0} x2={ANCHO} y1={escala.y(guia)} y2={escala.y(guia)} />
          <text x={0} y={escala.y(guia) - 5}>{metros(guia)}</text>
        </g>
      ))}
      <path className="perfil-area" d={escala.area} />
      <path className="perfil-linea" d={escala.linea} />
    </g>
  )
}

function Cima() {
  const { km, metros: alto } = puntoMasAlto(PERFIL_CORREDOR)
  const x = escala.x(km), y = escala.y(alto)
  return (
    <g className="perfil-cima">
      <line x1={x} x2={x} y1={y - 4} y2={-8} />
      <text x={x - 6} y={-12} textAnchor="end"><tspan fontWeight={600}>{metros(alto)}</tspan>, el punto más alto (km {km})</text>
    </g>
  )
}

/** Cada anomalía activa en su km y a la altura de la vía, con el color de su severidad. */
function Puntos({ anomalias }: { anomalias: AnomaliaFeature[] }) {
  return anomalias.map(({ properties: { id, kmVia, severidad } }) => {
    const x = escala.x(kmVia), y = escala.y(altitudEnKm(kmVia, PERFIL_CORREDOR))
    return (
      <g key={id} className="perfil-punto">
        <circle cx={x} cy={y} r={7} fill={`var(--s${severidad})`} />
        <text x={x} y={y - 13} textAnchor="middle">{Math.floor(kmVia)}</text>
      </g>
    )
  })
}

/** 34 tramos de 10 km: gris si no tiene anomalías, o el color de la más grave. */
function Tramos({ franjas }: { franjas: TramoFranja[] }) {
  const porTramo = new Map(franjas.map((franja) => [franja.tramo, franja]))
  const ancho = ANCHO / TRAMOS
  return Array.from({ length: TRAMOS }, (_, tramo) => {
    const franja = porTramo.get(tramo)
    return (
      <rect key={tramo} x={tramo * ancho + 1} y={Y_FRANJA} width={ancho - 3} height={10} rx={2}
        fill={franja ? `var(--s${franja.severidadMax})` : 'var(--line)'}>
        <title>{`km ${tramo * 10} a ${tramo * 10 + 10}${franja ? `: ${franja.cantidad} activa(s)` : ''}`}</title>
      </rect>
    )
  })
}

/** Placas «km» bajo el gráfico, en el mismo lugar que su km en el dibujo. */
function EjeKm() {
  return (
    <div className="perfil-eje" aria-hidden="true">
      {PLACAS.map(([km, pueblo]) => (
        <span key={km} className="perfil-placa" style={{ left: `${(escala.x(km) / ANCHO) * 100}%` }}>
          <PlacaKm km={km} />{pueblo && <b>{pueblo}</b>}
        </span>
      ))}
    </div>
  )
}

function TablaAnomalias({ anomalias }: { anomalias: AnomaliaFeature[] }) {
  return (
    <TablaOculta caption={TEXTOS_RESUMEN.franjaCorredor}>
      <thead><tr><th scope="col">Kilómetro</th><th scope="col">Altitud</th><th scope="col">Severidad</th></tr></thead>
      <tbody>
        {anomalias.map(({ properties: { id, kmVia, severidad } }) => (
          <tr key={id}><td>km {formatearKm(kmVia)}</td><td>{metros(altitudEnKm(kmVia, PERFIL_CORREDOR))}</td>
            <td>{NOMBRE_SEVERIDAD[severidad]}</td></tr>
        ))}
      </tbody>
    </TablaOculta>
  )
}
