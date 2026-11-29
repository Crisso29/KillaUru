package pe.killauru.app.sincronizacion.dominio

import pe.killauru.app.comun.dominio.Reloj
import java.time.Duration
import java.time.ZoneOffset
import javax.inject.Inject

/**
 * FR-023; BD-A4: purga diaria. Eventos finales y anomalías vencidas: 7 días; recorridos: 6 meses de calendario.
 * Solo con hora confiable: con el reloj del celular adelantado se borraría lo que todavía sirve.
 */
internal class PurgarLocalUseCase @Inject constructor(
    private val purgador: PurgadorLocal,
    private val reloj: Reloj,
) {
    suspend fun ejecutar() {
        val ahora = reloj.ahoraConfiable() ?: return
        val haceSieteDias = ahora.minus(SIETE_DIAS).toEpochMilli()
        purgador.purgarEventosFinales(haceSieteDias)
        purgador.purgarAnomaliasVencidas(haceSieteDias)
        purgador.purgarRecorridos(ahora.atOffset(ZoneOffset.UTC).minusMonths(MESES_HISTORIAL).toInstant().toEpochMilli())
    }

    private companion object {
        val SIETE_DIAS: Duration = Duration.ofDays(7)
        const val MESES_HISTORIAL = 6L
    }
}
