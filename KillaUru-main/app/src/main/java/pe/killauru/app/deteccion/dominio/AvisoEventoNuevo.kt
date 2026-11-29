package pe.killauru.app.deteccion.dominio

/** Puerto (T071, R-009): avisa que se guardó un evento nuevo para que se programe su envío. */
internal fun interface AvisoEventoNuevo {
    fun eventoGuardado()
}
