using KillaUru.Anomalias.Contracts;
using KillaUru.Anomalias.Contracts.Lecturas;
using Microsoft.Extensions.DependencyInjection;

namespace KillaUru.Integracion.Tests.Mapa;

/// <summary>
/// Envuelve la lectura REAL de Anomalías y cuenta cuántas veces el mapa por celdas va a la base
/// (`ActivasPorCeldasAsync`, la única lectura de PostgreSQL de ese camino). Lo demás pasa tal cual.
/// </summary>
internal sealed class LecturaContada(IAnomaliaLectura real, LecturaContada.Contador contador) : IAnomaliaLectura
{
    /// <summary>Compartido por todas las peticiones de un host.</summary>
    internal sealed class Contador
    {
        private int consultas;

        internal int Consultas => Volatile.Read(ref consultas);

        internal void Sumar() => Interlocked.Increment(ref consultas);

        internal void Reiniciar() => Interlocked.Exchange(ref consultas, 0);
    }

    /// <summary>Cambia el registro de <see cref="IAnomaliaLectura"/> por la versión contada.</summary>
    internal static void Registrar(IServiceCollection servicios, Contador contador)
    {
        var original = servicios.Single(d => d.ServiceType == typeof(IAnomaliaLectura));
        servicios.Remove(original);
        servicios.AddScoped<IAnomaliaLectura>(sp => new LecturaContada(
            (IAnomaliaLectura)ActivatorUtilities.CreateInstance(sp, original.ImplementationType!), contador));
    }

    public Task<IReadOnlyList<AnomaliaVisible>> ActivasPorCeldasAsync(IReadOnlyCollection<long> celdas, CancellationToken ct)
    {
        contador.Sumar();
        return real.ActivasPorCeldasAsync(celdas, ct);
    }

    public Task<IReadOnlyList<AnomaliaCambio>> FiltrarAsync(FiltroAnomalias filtro, CancellationToken ct) => real.FiltrarAsync(filtro, ct);

    public Task<IReadOnlyList<AnomaliaCambio>> CambiosDesdeAsync(DateTimeOffset desde, CancellationToken ct) =>
        real.CambiosDesdeAsync(desde, ct);

    public IReadOnlySet<long> CeldasDelCorredor() => real.CeldasDelCorredor();

    public Task<ResumenDia> ResumenDelDiaAsync(DateOnly diaLocal, CancellationToken ct) => real.ResumenDelDiaAsync(diaLocal, ct);
}
