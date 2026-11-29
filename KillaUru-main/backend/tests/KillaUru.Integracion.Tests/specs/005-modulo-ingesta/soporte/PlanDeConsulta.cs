using Npgsql;

namespace KillaUru.Integracion.Tests.Ingesta;

/// <summary>
/// Pide a PostgreSQL el plan (EXPLAIN) de una consulta que mandó EF Core, con sus mismos parámetros. Con
/// `enable_seqscan = off` el recorrido completo de la tabla se vuelve «carísimo»: si aun así el plan no usa el
/// índice, es que la consulta no PUEDE usarlo (no depende de cuántas filas tenga hoy la base de pruebas).
/// </summary>
internal static class PlanDeConsulta
{
    internal static async Task<string> DeAsync(string cadena, ComandoEnviado comando)
    {
        await using var conexion = new NpgsqlConnection(cadena);
        await conexion.OpenAsync(TestContext.Current.CancellationToken);
        await using (var sinRecorrido = new NpgsqlCommand("SET enable_seqscan = off", conexion))
        {
            await sinRecorrido.ExecuteNonQueryAsync(TestContext.Current.CancellationToken);
        }

        await using var explicar = new NpgsqlCommand("EXPLAIN " + comando.Texto, conexion);
        explicar.Parameters.AddRange(comando.Parametros.Select(p => p.Clone()).ToArray());
        await using var lector = await explicar.ExecuteReaderAsync(TestContext.Current.CancellationToken);
        var lineas = new List<string>();
        while (await lector.ReadAsync(TestContext.Current.CancellationToken))
        {
            lineas.Add(lector.GetString(0));
        }

        return string.Join('\n', lineas);
    }
}
