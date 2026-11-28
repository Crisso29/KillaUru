using KillaUru.Anomalias.Contracts;
using KillaUru.Ingesta.Application.Procesamiento;
using KillaUru.Ingesta.Application.Puertos;
using KillaUru.Ingesta.Domain;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace KillaUru.Ingesta.Infrastructure;

/// <summary>Acceso a las filas Recibido para el trabajador: carga, conteo y marcado (FR-013, FR-014).</summary>
internal sealed class PendientesRepositorio(IngestaDbContext db) : IPendientesRepositorio
{
    public async Task<IReadOnlyList<EventoPendiente>> RecibidosDelLoteAsync(Guid? loteId, CancellationToken ct)
    {
        var filas = loteId.HasValue
            ? await db.Set<EventoRecibidoFila>()
                .Where(f => f.LoteId == loteId && f.Estado == EstadoRecepcion.Recibido)
                .OrderBy(f => f.DetectadoUtc).ThenBy(f => f.EventoId)
                .ToListAsync(ct)
            : await db.Set<EventoRecibidoFila>()
                .Where(f => f.LoteId == null && f.Estado == EstadoRecepcion.Recibido)
                .OrderBy(f => f.DetectadoUtc).ThenBy(f => f.EventoId)
                .ToListAsync(ct);

        return filas.Select(MapearPendiente).ToList();
    }

    public async Task<int> ContarEnLaHoraAsync(Guid seudonimo, DateTimeOffset inicioHora, CancellationToken ct)
    {
        var fin = inicioHora.AddHours(1);
        return await db.Set<EventoRecibidoFila>()
            .CountAsync(f => f.Seudonimo == seudonimo
                          && f.DetectadoUtc >= inicioHora
                          && f.DetectadoUtc < fin, ct);
    }

    // Una sola instrucción para todo el lote (F4, 2026-11-28): antes eran N UPDATE, N idas y vueltas a la base.
    // Solo escribe estado y motivo; los datos del sensor no se tocan (MarcarLoteRepositorioTests).
    // Las tres listas viajan como PARÁMETROS, nunca pegadas al texto SQL: no hay inyección posible.
    // Una instrucción es atómica por sí misma (todo o nada) y confirma con un solo commit, como antes.
    private const string SqlMarcar = """
        UPDATE ingesta.evento_recibido AS e
        SET estado = m.estado, motivo = m.motivo
        FROM unnest(@ids, @estados, @motivos) AS m(evento_id, estado, motivo)
        WHERE e.evento_id = m.evento_id
        """;

    public async Task MarcarLoteAsync(IReadOnlyList<MarcaEvento> marcas, CancellationToken ct)
    {
        if (marcas.Count == 0) return;
        await db.Database.ExecuteSqlRawAsync(SqlMarcar,
        [
            new NpgsqlParameter<Guid[]>("ids", marcas.Select(m => m.EventoId).ToArray()),
            new NpgsqlParameter<short[]>("estados", marcas.Select(m => (short)m.Estado).ToArray()),
            new NpgsqlParameter<short?[]>("motivos", marcas.Select(m => m.Motivo).ToArray()),
        ], ct);
    }

    private static EventoPendiente MapearPendiente(EventoRecibidoFila fila)
    {
        var payload = System.Text.Json.JsonDocument.Parse(fila.Payload).RootElement;
        var evento = new EventoReportado(
            EventoId: fila.EventoId,
            DetectadoUtc: fila.DetectadoUtc,
            Latitud: payload.TryGetProperty("latitud", out var lat) && lat.TryGetDouble(out var latVal) ? latVal : null,
            Longitud: payload.TryGetProperty("longitud", out var lon) && lon.TryGetDouble(out var lonVal) ? lonVal : null,
            PrecisionMetros: payload.TryGetProperty("precisionMetros", out var pm) && pm.TryGetDouble(out var pmVal) ? pmVal : null,
            Tipo: payload.TryGetProperty("tipo", out var t) ? t.GetString() : null,
            Severidad: payload.TryGetProperty("severidad", out var sev) && sev.TryGetInt32(out var sevVal) ? sevVal : null,
            Confidence: payload.TryGetProperty("confidence", out var c) && c.TryGetDouble(out var cVal) ? cVal : null,
            ModeloVersion: payload.TryGetProperty("modeloVersion", out var mv) ? mv.GetString() : null,
            Seudonimo: fila.Seudonimo);
        return new EventoPendiente(evento, fila.ConSesion, fila.RecibidoUtc);
    }
}
