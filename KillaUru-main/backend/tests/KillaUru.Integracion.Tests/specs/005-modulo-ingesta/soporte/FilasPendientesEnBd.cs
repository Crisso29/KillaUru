using Npgsql;

namespace KillaUru.Integracion.Tests.Ingesta;

/// <summary>
/// Siembra filas «Recibido» en <c>ingesta.evento_recibido</c> y toma una foto de cada una para comparar antes y
/// después de marcar. La foto separa lo que marcar PUEDE cambiar (estado, motivo) de todo lo demás (datos del sensor).
/// </summary>
internal static class FilasPendientesEnBd
{
    // Datos del sensor realistas: confidence ≥ 0,75 (RN-04), sobre la PE-28A.
    private const string Payload =
        """{"latitud":-13.3562,"longitud":-74.4154,"precisionMetros":6,"tipo":"Bache","severidad":3,"confidence":0.91,"modeloVersion":"1.0.0"}""";

    private const string SqlInsertar = """
        INSERT INTO ingesta.evento_recibido
            (evento_id, lote_id, recibido_utc, detectado_utc, seudonimo, con_sesion, estado, payload)
        SELECT id, @lote, now(), now() - interval '1 minute', @seudonimo, false, 0, @payload::jsonb
        FROM unnest(@ids) AS id
        """;

    // to_jsonb(fila) sin estado ni motivo = todo lo que marcar NO debe tocar, en una sola cadena comparable.
    private const string SqlFoto = """
        SELECT evento_id, estado, motivo, (to_jsonb(e) - 'estado' - 'motivo')::text
        FROM ingesta.evento_recibido e WHERE evento_id = ANY(@ids)
        """;

    internal static async Task<Guid[]> SembrarAsync(string cadena, Guid loteId, int cantidad)
    {
        var ids = Enumerable.Range(0, cantidad).Select(_ => Guid.CreateVersion7()).ToArray();
        await using var conexion = await AbrirAsync(cadena);
        await using var comando = new NpgsqlCommand(SqlInsertar, conexion);
        comando.Parameters.AddWithValue("lote", loteId);
        comando.Parameters.AddWithValue("seudonimo", Guid.NewGuid());
        comando.Parameters.AddWithValue("payload", Payload);
        comando.Parameters.AddWithValue("ids", ids);
        await comando.ExecuteNonQueryAsync(TestContext.Current.CancellationToken);
        return ids;
    }

    internal static async Task<IReadOnlyDictionary<Guid, FotoFila>> FotoAsync(string cadena, IEnumerable<Guid> ids)
    {
        await using var conexion = await AbrirAsync(cadena);
        await using var comando = new NpgsqlCommand(SqlFoto, conexion);
        comando.Parameters.AddWithValue("ids", ids.ToArray());
        await using var lector = await comando.ExecuteReaderAsync(TestContext.Current.CancellationToken);
        var fotos = new Dictionary<Guid, FotoFila>();
        while (await lector.ReadAsync(TestContext.Current.CancellationToken))
        {
            short? motivo = lector.IsDBNull(2) ? null : lector.GetInt16(2);
            fotos[lector.GetGuid(0)] = new FotoFila(lector.GetInt16(1), motivo, lector.GetString(3));
        }

        return fotos;
    }

    private static async Task<NpgsqlConnection> AbrirAsync(string cadena)
    {
        var conexion = new NpgsqlConnection(cadena);
        await conexion.OpenAsync(TestContext.Current.CancellationToken);
        return conexion;
    }
}
