using KillaUru.Anomalias.Contracts;
using KillaUru.Anomalias.Contracts.Lecturas;
using KillaUru.Mapa.Application;
using KillaUru.Mapa.Application.Puertos;
using KillaUru.Mapa.Domain;
using KillaUru.Mapa.Infrastructure;
using Microsoft.Extensions.Caching.Hybrid;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Microsoft.Extensions.Time.Testing;
using NSubstitute;

namespace KillaUru.Mapa.Tests.Infrastructure;

/// <summary>
/// Fuente de celdas real (con HybridCache real) sobre un Anomalías simulado: deja contar cuántas veces se consulta
/// la base y con qué celdas (006/T034).
/// </summary>
internal sealed class EscenarioFuenteCeldas : IDisposable
{
    internal const long CeldaA = 1_000L;
    internal const long CeldaB = 2_000L;
    internal const long CeldaVacia = 3_000L;

    private readonly ServiceProvider _proveedor;

    internal IAnomaliaLectura Anomalias { get; } = Substitute.For<IAnomaliaLectura>();
    internal VersionesCelda Versiones { get; } = new(new FakeTimeProvider());
    internal FuenteCeldasCacheada Fuente { get; }

    /// <summary>Zona demo: el cuadrado lon 0..1 / lat 0..1. Fuera de ella, el anónimo no ve nada (FR-004).</summary>
    internal EscenarioFuenteCeldas()
    {
        _proveedor = new ServiceCollection().AddHybridCache().Services.BuildServiceProvider();
        var zona = new ZonaDemo(new PoligonoGeo([[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0], [0.0, 0.0]]));
        var opciones = Options.Create(new MapaOptions { PoligonoDemo = [[0, 0], [1, 0], [1, 1], [0, 0]] });
        Fuente = new FuenteCeldasCacheada(new FuenteCeldasAnomalias(Anomalias, zona),
            _proveedor.GetRequiredService<HybridCache>(), Substitute.For<IMetricasMapa>(), Versiones, opciones);
        Anomalias.ActivasPorCeldasAsync(Arg.Any<IReadOnlyCollection<long>>(), Arg.Any<CancellationToken>())
            .Returns(llamada => Activas(llamada.Arg<IReadOnlyCollection<long>>()));
    }

    /// <summary>A y B tienen una anomalía dentro de la zona demo; B tiene además otra fuera; la vacía, ninguna.</summary>
    private static IReadOnlyList<AnomaliaVisible> Activas(IReadOnlyCollection<long> celdas) =>
    [
        .. celdas.Contains(CeldaA) ? [Anomalia(CeldaA, 0.5)] : Array.Empty<AnomaliaVisible>(),
        .. celdas.Contains(CeldaB) ? [Anomalia(CeldaB, 0.5), Anomalia(CeldaB, 5.0)] : Array.Empty<AnomaliaVisible>(),
    ];

    internal static AnomaliaVisible Anomalia(long celda, double coordenada) =>
        new(Guid.NewGuid(), TipoAnomalia.Bache, 2, "Persistente", coordenada, coordenada, 1f, celda,
            DateTimeOffset.UnixEpoch, DateTimeOffset.UnixEpoch.AddDays(30));

    /// <summary>Celdas pedidas a Anomalías en cada consulta, en orden.</summary>
    internal List<long[]> Consultas() =>
        Anomalias.ReceivedCalls()
            .Where(c => c.GetMethodInfo().Name == nameof(IAnomaliaLectura.ActivasPorCeldasAsync))
            .Select(c => ((IReadOnlyCollection<long>)c.GetArguments()[0]!).Order().ToArray())
            .ToList();

    public void Dispose() => _proveedor.Dispose();
}
