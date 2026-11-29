using Npgsql;

namespace KillaUru.Integracion.Tests.Ingesta;

/// <summary>Cómo terminó un evento: su fila de Ingesta (estado, motivo) y, si lo hay, su reporte en Anomalías.</summary>
internal sealed record EfectoEvento(Guid EventoId, short Estado, short? Motivo, Guid? AnomaliaId);

/// <summary>
/// Lee de un vistazo las dos mitades del procesamiento (005 → 004): `ingesta.evento_recibido` y
/// `anomalias.reporte_anomalia`, unidas por `evento_id`. Espera a que ninguna fila siga Recibido.
/// </summary>
internal static class EfectoProcesamiento
{
    private const string Sql = """
        SELECT e.evento_id, e.estado, e.motivo, r.anomalia_id
        FROM ingesta.evento_recibido e
        LEFT JOIN anomalias.reporte_anomalia r ON r.evento_id = e.evento_id
        WHERE e.evento_id = ANY(@ids)
        """;

    internal static async Task<IReadOnlyDictionary<Guid, EfectoEvento>> EsperarAsync(string cadena, IReadOnlyCollection<Guid> ids, TimeSpan? plazo = null)
    {
        await RecepcionEnBd.EsperarProcesadasAsync(cadena, ids, plazo ?? TimeSpan.FromSeconds(60));
        await using var conexion = new NpgsqlConnection(cadena);
        await conexion.OpenAsync(TestContext.Current.CancellationToken);
        await using var comando = new NpgsqlCommand(Sql, conexion);
        comando.Parameters.AddWithValue("ids", ids.ToArray());
        await using var lector = await comando.ExecuteReaderAsync(TestContext.Current.CancellationToken);
        var efectos = new Dictionary<Guid, EfectoEvento>();
        while (await lector.ReadAsync(TestContext.Current.CancellationToken))
        {
            efectos[lector.GetGuid(0)] = new(lector.GetGuid(0), lector.GetInt16(1),
                lector.IsDBNull(2) ? null : lector.GetInt16(2), lector.IsDBNull(3) ? null : lector.GetGuid(3));
        }

        return efectos;
    }

    internal static async Task<int> ReportesDeAsync(string cadena, Guid anomaliaId)
    {
        await using var conexion = new NpgsqlConnection(cadena);
        await conexion.OpenAsync(TestContext.Current.CancellationToken);
        await using var comando = new NpgsqlCommand("SELECT count(*) FROM anomalias.reporte_anomalia WHERE anomalia_id = @id", conexion);
        comando.Parameters.AddWithValue("id", anomaliaId);
        return Convert.ToInt32(await comando.ExecuteScalarAsync(TestContext.Current.CancellationToken), System.Globalization.CultureInfo.InvariantCulture);
    }
}
