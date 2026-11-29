package pe.killauru.app.sincronizacion.dominio

import java.time.Duration

/**
 * DT-05 (2026-11-28): traduce la respuesta de un lote a una [DecisionReintento]. Regla pura; los tiempos los
 * calcula [PoliticaReintento] y el azar llega como `uniforme` ∈ [0, 1] para que sea reproducible.
 * - 200: sigue y la escalera vuelve a 0.
 * - 429 y 503 con `Retry-After`: para; espera ese mínimo + 0…25 % (FR-035). La escalera no cambia.
 * - 503 sin `Retry-After`, 5xx o sin red: para; espera el escalón actual ±25 % y sube uno, hasta [ultimoPaso] (FR-036).
 * - 400, 401, 403, 413: no son saturación; [EnviarLoteUseCase] ya los resolvió, así que sigue con el siguiente lote.
 */
internal class DecidirReintento(private val politica: PoliticaReintento, private val ultimoPaso: Int) {

    fun tras(respuesta: RespuestaLoteApi, paso: Int, uniforme: Double): DecisionReintento = when (respuesta) {
        is RespuestaLoteApi.Exitosa -> DecisionReintento(espera = null, paso = 0)
        is RespuestaLoteApi.Error429 -> pedidoPorServidor(respuesta.reintentarEn, paso, uniforme)
        is RespuestaLoteApi.Error503 ->
            respuesta.reintentarEn?.let { pedidoPorServidor(it, paso, uniforme) } ?: escalera(paso, uniforme)
        is RespuestaLoteApi.ErrorRed -> escalera(paso, uniforme)
        is RespuestaLoteApi.Error400, is RespuestaLoteApi.Error401,
        is RespuestaLoteApi.Error403, is RespuestaLoteApi.Error413 -> DecisionReintento(espera = null, paso = paso)
    }

    private fun pedidoPorServidor(milisegundos: Long, paso: Int, uniforme: Double) =
        DecisionReintento(politica.esperaRetryAfter(Duration.ofMillis(milisegundos), uniforme), paso)

    private fun escalera(paso: Int, uniforme: Double) =
        DecisionReintento(politica.espera(paso, uniforme), minOf(paso + 1, ultimoPaso))
}
