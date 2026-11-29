package pe.killauru.app.sincronizacion.dominio

import pe.killauru.app.comun.dominio.ParametrosApp
import pe.killauru.app.comun.dominio.Reloj
import java.time.Duration
import java.time.Instant
import javax.inject.Inject

/**
 * T071 · FR-028, RNF-33, R-009: al volver la red, la escalera de FR-036 vuelve a 0 y el envío sale en ≤ [ventana]
 * (ReanudarSincronizacionSegundosMax = 60 s), en un momento al azar para que no vuelvan todos los celulares juntos.
 * Una espera corta que pidió el servidor (≤ [ventana], FR-035) se cumple entera; una más larga es de la escalera
 * por falta de red y se olvida. Si ya hay un envío en curso, no hace nada.
 */
internal class ReanudarAlVolverRedUseCase(
    private val estado: EstadoReintentos,
    private val programador: ProgramadorSincronizacion,
    private val turno: TurnoDeEnvio,
    private val reloj: Reloj,
    private val uniforme: Uniforme,
    private val ventana: Duration,
) {
    @Inject constructor(
        estado: EstadoReintentos, programador: ProgramadorSincronizacion, turno: TurnoDeEnvio,
        reloj: Reloj, uniforme: Uniforme, parametros: ParametrosApp,
    ) : this(estado, programador, turno, reloj, uniforme, Duration.ofSeconds(parametros.reanudarSincronizacionSegundosMax.toLong()))

    suspend fun ejecutar() {
        if (turno.ocupado) return
        val ahora = reloj.ahoraConfiable()
        val espera = maxOf(alAzar(), esperaCortaPendiente(ahora) ?: Duration.ZERO)
        estado.guardar(paso = 0, noAntesDe = ahora?.plus(espera))
        programador.reintentarEn(espera)
    }

    private fun alAzar(): Duration = Duration.ofMillis((uniforme.siguiente() * ventana.toMillis()).toLong())

    private suspend fun esperaCortaPendiente(ahora: Instant?): Duration? {
        val noAntesDe = estado.noAntesDe() ?: return null
        if (ahora == null) return null
        return Duration.between(ahora, noAntesDe).takeIf { it > Duration.ZERO && it <= ventana }
    }
}
