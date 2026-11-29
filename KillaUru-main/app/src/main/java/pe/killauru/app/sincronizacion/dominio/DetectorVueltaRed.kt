package pe.killauru.app.sincronizacion.dominio

import java.util.concurrent.atomic.AtomicBoolean

/**
 * FR-028: distingue «volvió la red» (de sin red a con red) de los demás avisos de Android, que también llegan
 * al registrarse o al pasar de wifi a datos. Los avisos llegan en otro hilo, por eso el estado es atómico.
 */
internal class DetectorVueltaRed(habiaRed: Boolean) {
    private val conRed = AtomicBoolean(habiaRed)

    fun sinRed() = conRed.set(false)

    /** @return true solo si antes no había red. */
    fun hayRed(): Boolean = !conRed.getAndSet(true)
}
