package pe.killauru.app.sincronizacion.dominio

import pe.killauru.app.comun.dominio.ParametrosApp
import pe.killauru.app.comun.dominio.Reloj
import pe.killauru.app.deteccion.dominio.Evento
import pe.killauru.app.deteccion.dominio.RepositorioEventos
import java.time.Duration
import javax.inject.Inject

/**
 * FR-021, FR-022, FR-029, FR-035…FR-037: sincroniza eventos en lotes y expira los viejos.
 * Si el servidor pide esperar (429/503) o falla (5xx, sin red), PARA y devuelve cuánto esperar; quien la llama
 * reprograma el envío (DT-05, 2026-11-28). Mientras esa espera no pase, no manda nada.
 */
internal class SincronizarEventosUseCase @Inject constructor(
    private val repositorio: RepositorioEventos,
    private val enviarLote: EnviarLoteUseCase,
    private val parametros: ParametrosApp,
    private val reloj: Reloj,
    private val estado: EstadoReintentos,
    private val uniforme: Uniforme,
) {
    private val ttl = Duration.ofHours(168)
    private val decidir = DecidirReintento(
        PoliticaReintento(parametros.backoffSegundos, parametros.jitterPorcentaje),
        ultimoPaso = parametros.backoffSegundos.lastIndex,
    )

    /** @return la espera antes del próximo intento, o null si no hace falta reintentar. */
    suspend fun ejecutar(soloVerMapa: Boolean, enAhorro: Boolean): Duration? {
        if (soloVerMapa || enAhorro) return null
        esperaPendiente()?.let { return it }

        reloj.ahoraConfiable()?.let { ahora ->
            repositorio.expirar(ahora.minus(ttl).toEpochMilli())
        }

        val pendientes = repositorio.tomarLote("", parametros.maxEventosPorLote * 10)
        if (pendientes.isEmpty()) return null
        return enviar(pendientes)
    }

    /** Lo que falta de una espera pedida antes; sin hora confiable no se puede saber y se intenta. */
    private suspend fun esperaPendiente(): Duration? {
        val noAntesDe = estado.noAntesDe() ?: return null
        val ahora = reloj.ahoraConfiable() ?: return null
        return Duration.between(ahora, noAntesDe).takeIf { it > Duration.ZERO }
    }

    private suspend fun enviar(pendientes: List<Evento>): Duration? {
        var paso = estado.paso()
        for ((seudonimo, eventos) in pendientes.groupBy { it.seudonimo }) {
            for (lote in PlanParticion(parametros.maxEventosPorLote).partir(eventos.map { it.eventoId })) {
                val respuesta = enviarLote.ejecutar(seudonimo, lote, eventos.filter { it.eventoId in lote })
                val decision = decidir.tras(respuesta, paso, uniforme.siguiente())
                paso = decision.paso
                decision.espera?.let { espera ->
                    estado.guardar(paso, reloj.ahoraConfiable()?.plus(espera))
                    return espera
                }
            }
        }
        estado.guardar(paso, noAntesDe = null)
        return null
    }
}
