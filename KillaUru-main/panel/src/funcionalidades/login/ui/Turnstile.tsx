// T031 — widget Cloudflare Turnstile (R-009): script cargado solo aquí, render=explicit
import { useEffect, useRef } from 'react'
import { entorno } from '@/config/entorno'
import { pedirPrioridad } from '@/compartido/ui/paisaje/turno'

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, opts: TurnstileOpts) => string
      reset: (widgetId: string) => void
    }
    onTurnstileLoad?: () => void
  }
}

interface TurnstileOpts {
  sitekey: string
  callback: (token: string) => void
  'error-callback': () => void
  theme: 'light' | 'dark'
}

interface Props {
  onToken: (token: string) => void
  resetRef: React.MutableRefObject<(() => void) | null>
}

const SCRIPT_ID = 'turnstile-script'
const URL_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileLoad'

export function Turnstile({ onToken, resetRef }: Props) {
  const contenedor = useRef<HTMLDivElement>(null)
  const widgetId = useRef<string | null>(null)
  // El desafío va primero: el paisaje del fondo (adorno) espera a que entregue el token o falle (ver `turno.ts`)
  useEffect(() => {
    const soltar = pedirPrioridad()
    const alToken = (token: string) => { soltar(); onToken(token) }
    const montar = () => { widgetId.current = montarWidget(contenedor.current, alToken, () => { widgetId.current = null; soltar() }) }
    if (window.turnstile) montar()
    else esperarScript(montar)
    return () => { widgetId.current = null; soltar() }
  }, [onToken])
  // Reiniciar el MISMO widget pide un desafío nuevo. Antes se olvidaba su id y el segundo intento fallido ya no
  // reiniciaba: se reenviaba un token usado y el servidor lo rechazaba siempre.
  resetRef.current = () => {
    if (window.turnstile && widgetId.current) window.turnstile.reset(widgetId.current)
  }
  return <div ref={contenedor} />
}

function montarWidget(contenedor: HTMLDivElement | null, onToken: (token: string) => void, onError: () => void): string | null {
  if (!contenedor || !window.turnstile) return null
  return window.turnstile.render(contenedor, { sitekey: entorno.turnstileSitekey, callback: onToken, 'error-callback': onError, theme: 'light' })
}

/**
 * El script se agrega una sola vez por página y avisa con `onTurnstileLoad` cuando está listo. El aviso se apunta
 * siempre al montaje vigente: si el login se desmonta y se vuelve a montar mientras el script carga, el aviso no debe
 * ir al montaje viejo, cuyo contenedor ya no existe (el widget no se dibujaba y «Entrar» no se activaba nunca).
 */
function esperarScript(alCargar: () => void) {
  window.onTurnstileLoad = alCargar
  if (document.getElementById(SCRIPT_ID)) return
  const script = document.createElement('script')
  Object.assign(script, { id: SCRIPT_ID, src: URL_SCRIPT, async: true, defer: true })
  document.head.appendChild(script)
}
