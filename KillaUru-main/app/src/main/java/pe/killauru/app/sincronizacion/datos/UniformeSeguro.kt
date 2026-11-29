package pe.killauru.app.sincronizacion.datos

import pe.killauru.app.sincronizacion.dominio.Uniforme
import java.security.SecureRandom
import javax.inject.Inject

/** [Uniforme] con SecureRandom: cada celular reparte sus reintentos distinto y no vuelven todos a la vez. */
internal class UniformeSeguro @Inject constructor() : Uniforme {
    private val aleatorio = SecureRandom()
    override fun siguiente(): Double = aleatorio.nextDouble()
}
