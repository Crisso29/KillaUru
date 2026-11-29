using System.Data.Common;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace KillaUru.Integracion.Tests.Ingesta;

/// <summary>Anota cada instrucción SQL que EF Core manda a la base: así se ve si un lote fue un solo viaje.</summary>
internal sealed class ContadorComandos : DbCommandInterceptor
{
    private readonly List<string> enviados = [];

    internal IReadOnlyList<string> Enviados => enviados;

    public override ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(DbCommand command,
        CommandEventData eventData, InterceptionResult<DbDataReader> result, CancellationToken cancellationToken = default)
    {
        enviados.Add(command.CommandText);
        return base.ReaderExecutingAsync(command, eventData, result, cancellationToken);
    }

    public override ValueTask<InterceptionResult<int>> NonQueryExecutingAsync(DbCommand command,
        CommandEventData eventData, InterceptionResult<int> result, CancellationToken cancellationToken = default)
    {
        enviados.Add(command.CommandText);
        return base.NonQueryExecutingAsync(command, eventData, result, cancellationToken);
    }
}
