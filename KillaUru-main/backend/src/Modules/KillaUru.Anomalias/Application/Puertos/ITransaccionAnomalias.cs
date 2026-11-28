namespace KillaUru.Anomalias.Application.Puertos;
/// <summary>Transacción del módulo con bloqueo ordenado y callbacks posteriores al commit.</summary>
internal interface ITransaccionAnomalias
{
    /// <remarks>
    /// <c>reprocesable</c>: true SOLO si lo que se guarda puede rehacerse desde otra copia (un reporte: su fila en recepción sigue
    /// «Recibido» hasta que se sella el lote). Entonces el commit no espera al disco y el lote va más rápido.
    /// Moderación y caducidad pasan false: no tienen copia de dónde rehacerse.
    /// </remarks>
    Task<T> EjecutarAsync<T>(IReadOnlyCollection<long> celdas, Guid? evento, Guid? seudonimo, Func<Task<T>> accion,
        bool reprocesable, CancellationToken ct);
    void AlConfirmar(Func<Task> accion);
}
