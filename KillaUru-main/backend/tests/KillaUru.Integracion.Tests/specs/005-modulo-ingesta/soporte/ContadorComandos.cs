using System.Data.Common;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Npgsql;

namespace KillaUru.Integracion.Tests.Ingesta;

/// <summary>Una instrucción tal como EF Core la mandó: el texto y una copia de sus parámetros.</summary>
internal sealed record ComandoEnviado(string Texto, IReadOnlyList<NpgsqlParameter> Parametros);

/// <summary>
/// Anota cada instrucción SQL que EF Core manda a la base: así se ve si un lote fue un solo viaje, y se puede
/// pedir a PostgreSQL el plan de esa misma consulta (<see cref="PlanDeConsulta"/>).
/// </summary>
internal sealed class ContadorComandos : DbCommandInterceptor
{
    private readonly List<ComandoEnviado> enviados = [];

    internal IReadOnlyList<ComandoEnviado> Enviados => enviados;

    public override ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(DbCommand command,
        CommandEventData eventData, InterceptionResult<DbDataReader> result, CancellationToken cancellationToken = default)
    {
        Anotar(command);
        return base.ReaderExecutingAsync(command, eventData, result, cancellationToken);
    }

    public override ValueTask<InterceptionResult<int>> NonQueryExecutingAsync(DbCommand command,
        CommandEventData eventData, InterceptionResult<int> result, CancellationToken cancellationToken = default)
    {
        Anotar(command);
        return base.NonQueryExecutingAsync(command, eventData, result, cancellationToken);
    }

    private void Anotar(DbCommand command) =>
        enviados.Add(new(command.CommandText, command.Parameters.Cast<NpgsqlParameter>().Select(p => p.Clone()).ToList()));
}
