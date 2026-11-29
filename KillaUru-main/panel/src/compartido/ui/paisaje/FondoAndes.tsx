import { useId } from 'react'
import { ALTO, ANCHO, CALZADA, CORDILLERAS, RAYAS } from './escena'

/**
 * Fondo de las pantallas de acceso: la vía Los Libertadores cruzando los Andes bajo la luna (Killa). Es decorativo
 * (`aria-hidden`), se dibuja con SVG en el navegador (sin imágenes que descargar) y toma sus colores de las variables
 * `--paisaje-*`, así sigue al tema claro u oscuro. `useId` evita choques de ids si se monta dos veces.
 */
export function FondoAndes() {
  const unico = useId().replace(/:/g, '')
  return (
    <svg className="fondo-andes" viewBox={`0 0 ${ANCHO} ${ALTO}`} preserveAspectRatio="xMidYMid slice"
      aria-hidden="true" focusable="false">
      <Definiciones unico={unico} />
      <rect width={ANCHO} height={ALTO} fill={`url(#${unico}cielo)`} />
      <Luna unico={unico} />
      {CORDILLERAS.map((cordillera, indice) => (
        <g key={cordillera.trazo.slice(0, 24)}>
          <path d={cordillera.trazo} fill={cordillera.color} />
          {cordillera.nevada && <Nieve unico={unico} indice={indice} trazo={cordillera.trazo} cumbre={cordillera.cumbre} />}
          <path d={cordillera.trazo} fill={`url(#${unico}sombra)`} />
          {indice < 2 && <rect y={cordillera.cumbre + 140} width={ANCHO} height={260} fill={`url(#${unico}neblina)`} />}
        </g>
      ))}
      <Carretera />
    </svg>
  )
}

function Definiciones({ unico }: { unico: string }) {
  return (
    <defs>
      <DegradadosCielo unico={unico} />
      <DegradadosRelieve unico={unico} />
      <DegradadoNieve unico={unico} />
    </defs>
  )
}

function DegradadosCielo({ unico }: { unico: string }) {
  return (
    <>
      <linearGradient id={`${unico}cielo`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--paisaje-cielo-alto)" />
        <stop offset="0.75" stopColor="var(--paisaje-cielo-bajo)" />
      </linearGradient>
      <radialGradient id={`${unico}halo`}>
        <stop offset="0" stopColor="var(--paisaje-luna)" stopOpacity="0.45" />
        <stop offset="1" stopColor="var(--paisaje-luna)" stopOpacity="0" />
      </radialGradient>
    </>
  )
}

/** Nieve que se deshace hacia abajo: sin borde recto, como un manto en las cumbres. */
function DegradadoNieve({ unico }: { unico: string }) {
  return (
    <linearGradient id={`${unico}nieve`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="var(--paisaje-nieve)" />
      <stop offset="0.45" stopColor="var(--paisaje-nieve)" stopOpacity="0.85" />
      <stop offset="1" stopColor="var(--paisaje-nieve)" stopOpacity="0" />
    </linearGradient>
  )
}

function DegradadosRelieve({ unico }: { unico: string }) {
  return (
    <>
      {/* Ladera: la parte baja de cada cerro queda en penumbra; da volumen sin texturas. */}
      <linearGradient id={`${unico}sombra`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--paisaje-sombra)" stopOpacity="0" />
        <stop offset="1" stopColor="var(--paisaje-sombra)" stopOpacity="0.32" />
      </linearGradient>
      <linearGradient id={`${unico}neblina`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--paisaje-neblina)" stopOpacity="0" />
        <stop offset="0.6" stopColor="var(--paisaje-neblina)" stopOpacity="0.55" />
        <stop offset="1" stopColor="var(--paisaje-neblina)" stopOpacity="0" />
      </linearGradient>
    </>
  )
}

function Luna({ unico }: { unico: string }) {
  return (
    <g>
      <circle cx="1270" cy="170" r="130" fill={`url(#${unico}halo)`} />
      <circle cx="1270" cy="170" r="38" fill="var(--paisaje-luna)" />
    </g>
  )
}

interface PropsNieve { unico: string; indice: number; trazo: string; cumbre: number }

/** Nieve: una franja que se desvanece bajo la cumbre más alta, recortada con la silueta del cerro: solo blanquea las crestas altas. */
function Nieve({ unico, indice, trazo, cumbre }: PropsNieve) {
  const recorte = `${unico}recorte${indice}`
  return (
    <>
      <clipPath id={recorte}><path d={trazo} /></clipPath>
      <rect y={cumbre} width={ANCHO} height={120} fill={`url(#${unico}nieve)`} clipPath={`url(#${recorte})`} />
    </>
  )
}

function Carretera() {
  return (
    <g>
      <path d={CALZADA} fill="var(--paisaje-asfalto)" />
      {RAYAS.map(({ desde, hasta, grosor }) => (
        <line key={`${desde[0]}-${desde[1]}`} x1={desde[0]} y1={desde[1]} x2={hasta[0]} y2={hasta[1]}
          stroke="var(--road-fill)" strokeWidth={grosor} strokeLinecap="butt" />
      ))}
    </g>
  )
}
