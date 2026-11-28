using Npgsql;
using KillaUru.Anomalias.Application.Puertos;
using KillaUru.Shared.Persistencia;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
namespace KillaUru.Anomalias.Infrastructure;
/// <summary>Orden global: evento, seudónimo y celdas ordenadas; comparte la transacción con Auditoría.</summary>
internal sealed class TransaccionAnomalias(AnomaliasDbContext db, IContextoTransaccion contexto) : ITransaccionAnomalias
{
    public async Task<T> EjecutarAsync<T>(IReadOnlyCollection<long> celdas, Guid? evento, Guid? seudonimo, Func<Task<T>> accion,
        bool reprocesable, CancellationToken ct)
    {
        db.ChangeTracker.Clear();
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        contexto.Unir(db.Database.GetDbConnection(), tx.GetDbTransaction());
        try
        {
            if (reprocesable) await NoEsperarAlDiscoAsync(ct);
            await BloquearAsync(celdas, evento, seudonimo, ct);
            var resultado = await accion();
            await db.SaveChangesAsync(ct);
            await contexto.ConfirmarAsync(ct);
            return resultado;
        }
        catch
        {
            if (contexto.Transaccion is not null) await contexto.RevertirAsync(CancellationToken.None);
            throw;
        }
    }
    /// <summary>
    /// El commit responde sin esperar a que el disco confirme (F3; ~38 % del tiempo era esa espera, k6 2026-11-22).
    /// Es seguro porque PostgreSQL escribe su diario en orden: cuando el sello del lote (Ingesta, commit normal)
    /// queda confirmado, todo lo anterior también. Si se corta la luz antes, el lote sigue «Recibido», el barredor
    /// lo reprocesa y el eventoId impide duplicados (RNF-06). SET LOCAL vale solo para esta transacción: la conexión
    /// vuelve al pool con el valor normal (EsperaDelDiscoTests).
    /// </summary>
    private Task<int> NoEsperarAlDiscoAsync(CancellationToken ct) =>
        db.Database.ExecuteSqlRawAsync("SET LOCAL synchronous_commit = off", ct);

    private async Task BloquearAsync(IReadOnlyCollection<long> celdas, Guid? evento, Guid? seudonimo, CancellationToken ct)
    {
        var claves = new List<string>();
        if (evento is not null) claves.Add("Aevento:" + evento);
        if (seudonimo is not null) claves.Add("Aseudonimo:" + seudonimo);
        claves.AddRange(celdas.Distinct().Order().Select(c => "Acelda:" + c));
        if (claves.Count == 0) return;
        // NpgsqlBatch conserva la secuencia de sentencias y elimina un viaje de red por bloqueo.
        await using var lote = new NpgsqlBatch((NpgsqlConnection)db.Database.GetDbConnection(),
            (NpgsqlTransaction)db.Database.CurrentTransaction!.GetDbTransaction());
        foreach (var clave in claves)
        {
            var comando = new NpgsqlBatchCommand("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))");
            comando.Parameters.Add(new NpgsqlParameter { Value = clave });
            lote.BatchCommands.Add(comando);
        }
        await lote.ExecuteNonQueryAsync(ct);
    }
    public void AlConfirmar(Func<Task> accion) => contexto.AlConfirmar(accion);
}
