package pe.killauru.app.sincronizacion.datos

import kotlinx.coroutines.CompletableDeferred
import pe.killauru.app.sesion.dominio.RepositorioPreferencias
import pe.killauru.app.sincronizacion.dominio.ApiLotes
import pe.killauru.app.sincronizacion.dominio.Lote
import pe.killauru.app.sincronizacion.dominio.RespuestaLote
import pe.killauru.app.sincronizacion.dominio.RespuestaLoteApi
import pe.killauru.app.soporte.PreferenciasMemoria
import java.util.concurrent.atomic.AtomicInteger

/**
 * El servidor de las pruebas de T062: responde lo que diga [responder] (por defecto, acepta todo) y cuenta los lotes.
 * Con [retener], el lote se queda «en el aire» hasta [soltar]: así se ve qué pasa si Android corta el trabajo a
 * mitad del envío o si otro trabajo despierta mientras tanto.
 */
internal class ApiDePrueba : ApiLotes {
    @Volatile var responder: (Lote) -> RespuestaLoteApi = ::aceptarTodo
    val llamadas = AtomicInteger()
    @Volatile private var compuerta: CompletableDeferred<Unit>? = null

    fun retener() {
        compuerta = CompletableDeferred()
    }

    fun soltar() {
        compuerta?.complete(Unit)
    }

    override suspend fun enviar(lote: Lote): RespuestaLoteApi {
        llamadas.incrementAndGet()
        compuerta?.await()
        return responder(lote)
    }

    companion object {
        fun aceptarTodo(lote: Lote): RespuestaLoteApi =
            RespuestaLoteApi.Exitosa(RespuestaLote(lote.eventos.map { it.eventoId }, emptyList(), emptyList()))

        /** Lo que la app recibe ante un HTTP 500 (`ClienteLotesHttp`): sube la escalera de FR-036. */
        fun error500(@Suppress("UNUSED_PARAMETER") lote: Lote): RespuestaLoteApi =
            RespuestaLoteApi.ErrorRed(IllegalStateException("HTTP 500"))
    }
}

/** Preferencias en memoria que cuentan cuántas veces un trabajador empezó (lee «solo ver el mapa» al empezar). */
internal class PreferenciasContadas(
    private val base: PreferenciasMemoria = PreferenciasMemoria(),
) : RepositorioPreferencias by base {
    val lecturas = AtomicInteger()
    override suspend fun obtenerSoloVerMapa(): Boolean = base.obtenerSoloVerMapa().also { lecturas.incrementAndGet() }
}
