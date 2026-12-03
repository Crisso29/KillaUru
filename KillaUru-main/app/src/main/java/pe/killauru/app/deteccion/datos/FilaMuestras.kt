package pe.killauru.app.deteccion.datos

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.launch

/**
 * FR-009 — fila entre el hilo del sensor y el procesamiento: las muestras se procesan una por una y en el orden en
 * que llegan. Antes cada muestra abría su propia corrutina y varias escribían a la vez en [BufferVentanas]; la app se
 * cerraba («Attempt to read from null array», 2026-12-03) y las ventanas podían quedar con muestras desordenadas.
 */
internal class FilaMuestras<T>(scope: CoroutineScope, private val procesar: suspend (T) -> Unit) {
    // Sin límite: el consumidor tarda microsegundos por muestra y el sensor entrega 50 por segundo.
    private val canal = Channel<T>(Channel.UNLIMITED)

    init {
        scope.launch { for (muestra in canal) procesar(muestra) }
    }

    /** Desde cualquier hilo; nunca bloquea al sensor. */
    fun enviar(muestra: T) {
        canal.trySend(muestra)
    }
}
