package pe.killauru.app.sincronizacion.dominio

/** FR-023; BD-A4: borra lo que el celular ya no necesita guardar. Cada límite es exclusivo (`<`). */
internal interface PurgadorLocal {
    /** Eventos SYNCED, REJECTED_LOCAL y EXPIRADO_LOCAL con `estadoDesde` anterior a [anteriorAUtcMs]. Nunca PENDING ni ENVIANDO. */
    suspend fun purgarEventosFinales(anteriorAUtcMs: Long)

    /** Recorridos del historial que terminaron antes de [anteriorAUtcMs]. */
    suspend fun purgarRecorridos(anteriorAUtcMs: Long)

    /** Anomalías del mapa local que vencieron antes de [anteriorAUtcMs]. */
    suspend fun purgarAnomaliasVencidas(anteriorAUtcMs: Long)
}
