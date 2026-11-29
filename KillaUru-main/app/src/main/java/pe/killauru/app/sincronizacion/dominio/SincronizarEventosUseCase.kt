package pe.killauru.app.sincronizacion.dominio

import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.withContext
import pe.killauru.app.comun.dominio.ParametrosApp
import pe.killauru.app.comun.dominio.Reloj
import pe.killauru.app.deteccion.dominio.RepositorioEventos
import java.time.Duration
import javax.inject.Inject

/**
 * FR-021, FR-022, FR-029, FR-035…FR-038: sincroniza eventos en lotes y expira los viejos.
 * Si el servidor pide esperar (429/503) o falla (5xx, sin red), PARA y devuelve cuánto esperar; quien la llama
 * reprograma el envío (DT-05, 2026-11-28). Mientras esa espera no pase, no manda nada.
 * Un solo envío a la vez ([TurnoDeEnvio]); si Android lo corta, lo que quedó en `ENVIANDO` vuelve a `PENDING`.
 */
internal class SincronizarEventosUseCase @Inject constructor(
    private val repositorio: RepositorioEventos,
    private val enviarLote: EnviarLoteUseCase,
    private val parametros: ParametrosApp,
    private val reloj: Reloj,
    private val estado: EstadoReintentos,
    private val uniforme: Uniforme,
    private val turno: TurnoDeEnvio,
) {
    private val ttl = Duration.ofHours(168)
    private val lotesPorEnvio = 10 // hasta 10 × MaxEventosPorLote por sincronización (RNF-03: una semana sin señal)
    private val decidir = DecidirReintento(
        PoliticaReintento(parametros.backoffSegundos, parametros.jitterPorcentaje),
        ultimoPaso = parametros.backoffSegundos.lastIndex,
    )

    /** @return la espera antes del próximo intento, o null si no hace falta reintentar (u otro ya está enviando). */
    suspend fun ejecutar(soloVerMapa: Boolean, enAhorro: Boolean): Duration? {
        if (soloVerMapa || enAhorro) return null
        return turno.siEstaLibre { sincronizar() }
    }

    private suspend fun sincronizar(): Duration? {
        esperaPendiente()?.let { return it }

        reloj.ahoraConfiable()?.let { ahora ->
            repositorio.expirar(ahora.minus(ttl).toEpochMilli())
        }
        return enviarSinDejarEnviando()
    }

    /** Lo que falta de una espera pedida antes; sin hora confiable no se puede saber y se intenta. */
    private suspend fun esperaPendiente(): Duration? {
        val noAntesDe = estado.noAntesDe() ?: return null
        val ahora = reloj.ahoraConfiable() ?: return null
        return Duration.between(ahora, noAntesDe).takeIf { it > Duration.ZERO }
    }

    /** FR-038: si Android detiene el trabajo a mitad de un lote, sus eventos vuelven a `PENDING`. */
    private suspend fun enviarSinDejarEnviando(): Duration? = try {
        enviar()
    } catch (corte: CancellationException) {
        withContext(NonCancellable) { repositorio.recuperarEnviando() }
        throw corte
    }

    /** Toma y envía un lote a la vez (R-007: un seudónimo por lote); para al primero que pide esperar. */
    private suspend fun enviar(): Duration? {
        var paso = estado.paso()
        for (vuelta in 0 until lotesPorEnvio) {
            val lote = repositorio.tomarLote(parametros.maxEventosPorLote)
            if (lote.isEmpty()) return if (vuelta == 0) null else terminar(paso)
            val respuesta = enviarLote.ejecutar(lote.first().seudonimo, lote.map { it.eventoId }, lote)
            val decision = decidir.tras(respuesta, paso, uniforme.siguiente())
            paso = decision.paso
            decision.espera?.let { espera ->
                estado.guardar(paso, reloj.ahoraConfiable()?.plus(espera))
                return espera
            }
        }
        return terminar(paso)
    }

    private suspend fun terminar(paso: Int): Duration? {
        estado.guardar(paso, noAntesDe = null)
        return null
    }
}
