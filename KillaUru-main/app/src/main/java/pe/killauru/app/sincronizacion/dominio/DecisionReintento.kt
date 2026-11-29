package pe.killauru.app.sincronizacion.dominio

import java.time.Duration

/**
 * Qué hacer después de enviar un lote (FR-035, FR-036).
 * @property espera null = seguir con el siguiente lote; si no, parar y reintentar tras esa espera.
 * @property paso escalón de la escalera de FR-036 que queda guardado (0 = la próxima falla espera 30 s).
 */
internal data class DecisionReintento(val espera: Duration?, val paso: Int)
