using Npgsql;

namespace KillaUru.Integracion.Tests.Ingesta;

/// <summary>Una fila de `ingesta.evento_recibido` armada a mano para una prueba (sin <c>RecibidoUtc</c>: ahora).</summary>
internal sealed record FilaSembrada(Guid EventoId, Guid? LoteId, DateTimeOffset DetectadoUtc, Guid? Seudonimo, short Estado = 0,
    DateTimeOffset? RecibidoUtc = null);

/// <summary>
/// Siembra filas exactas (lote nulo, hora límite, estado) y las borra al final. La base es compartida por toda la
/// ejecución: una fila Recibido olvidada envejece y pone en 503 a `/health/ready` (`ChequeoColaIngesta`).
/// </summary>
internal static class FilasRecibidasEnBd
{
    private const string Payload =
        """{"latitud":-13.3562,"longitud":-74.4154,"precisionMetros":6,"tipo":"Bache","severidad":3,"confidence":0.91,"modeloVersion":"1.0.0"}""";

    private const string SqlInsertar = """
        INSERT INTO ingesta.evento_recibido
            (evento_id, lote_id, recibido_utc, detectado_utc, seudonimo, con_sesion, estado, payload)
        VALUES (@id, @lote, COALESCE(@recibido, now()), @detectado, @seudonimo, false, @estado, @payload::jsonb)
        """;

    internal static async Task SembrarAsync(string cadena, params FilaSembrada[] filas)
    {
        await using var conexion = await AbrirAsync(cadena);
        foreach (var f in filas)
        {
            await using var comando = new NpgsqlCommand(SqlInsertar, conexion);
            comando.Parameters.AddWithValue("id", f.EventoId);
            comando.Parameters.AddWithValue("lote", (object?)f.LoteId ?? DBNull.Value);
            comando.Parameters.AddWithValue("detectado", f.DetectadoUtc);
            comando.Parameters.Add(new NpgsqlParameter("recibido", NpgsqlTypes.NpgsqlDbType.TimestampTz) { Value = (object?)f.RecibidoUtc ?? DBNull.Value });
            comando.Parameters.AddWithValue("seudonimo", (object?)f.Seudonimo ?? DBNull.Value);
            comando.Parameters.AddWithValue("estado", f.Estado);
            comando.Parameters.AddWithValue("payload", Payload);
            await comando.ExecuteNonQueryAsync(TestContext.Current.CancellationToken);
        }
    }

    internal static async Task BorrarAsync(string cadena, IEnumerable<Guid> ids)
    {
        await using var conexion = await AbrirAsync(cadena);
        await using var comando = new NpgsqlCommand("DELETE FROM ingesta.evento_recibido WHERE evento_id = ANY(@ids)", conexion);
        comando.Parameters.AddWithValue("ids", ids.ToArray());
        await comando.ExecuteNonQueryAsync(TestContext.Current.CancellationToken);
    }

    private static async Task<NpgsqlConnection> AbrirAsync(string cadena)
    {
        var conexion = new NpgsqlConnection(cadena);
        await conexion.OpenAsync(TestContext.Current.CancellationToken);
        return conexion;
    }
}
