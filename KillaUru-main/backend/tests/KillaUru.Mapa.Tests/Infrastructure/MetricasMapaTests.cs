using System.Collections.Concurrent;
using System.Diagnostics.Metrics;
using KillaUru.Anomalias.Contracts;
using KillaUru.Mapa.Application;
using KillaUru.Mapa.Domain;
using KillaUru.Mapa.Infrastructure;
using KillaUru.Shared.Domain;
using Microsoft.Extensions.Caching.Hybrid;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Microsoft.Extensions.Time.Testing;
using NSubstitute;

namespace KillaUru.Mapa.Tests.Infrastructure;

/// <summary>
/// 006/T033 · FR-016; R-013: el contador `killauru.mapa.cache` del medidor `KillaUru.Mapa` que se ve en Grafana.
/// Se recorre el camino real del mapa por celdas (en frío, con la huella y tras un cambio) y se escucha con un
/// `MeterListener`: la etiqueta `resultado` solo toma `acierto`, `fallo` y `no_modificado` (baja cardinalidad:
/// nunca un id de celda ni de usuario, que llenarían Prometheus).
/// </summary>
public sealed class MetricasMapaTests : IDisposable
{
    private static readonly long[] Celdas = [1_000L, 2_000L];
    private static readonly MapaOptions Opciones = new() { PoligonoDemo = [[0, 0], [1, 0], [1, 1], [0, 0]] };

    private readonly ServiceProvider proveedor = new ServiceCollection().AddHybridCache().Services.BuildServiceProvider();
    private readonly IAnomaliaLectura anomalias = Substitute.For<IAnomaliaLectura>();
    private readonly VersionesCelda versiones = new(new FakeTimeProvider());
    private readonly MetricasMapa metricas = new();
    private readonly RespuestasMapaEnMemoria respuestas = new(Options.Create(Opciones));
    private readonly ConcurrentBag<(string Instrumento, long Valor, string[] Etiquetas)> medidas = [];
    private readonly MeterListener oyente = new();

    public MetricasMapaTests()
    {
        anomalias.CeldasDelCorredor().Returns(new HashSet<long>(Celdas));
        anomalias.ActivasPorCeldasAsync(Arg.Any<IReadOnlyCollection<long>>(), Arg.Any<CancellationToken>()).Returns([]);
        oyente.InstrumentPublished = (instrumento, o) =>
        {
            if (instrumento.Meter.Name == "KillaUru.Mapa") o.EnableMeasurementEvents(instrumento);
        };
        oyente.SetMeasurementEventCallback<long>((instrumento, valor, etiquetas, _) =>
            medidas.Add((instrumento.Name, valor, [.. etiquetas.ToArray().Select(e => $"{e.Key}={e.Value}")])));
        oyente.Start();
    }

    private (ConsultarPorCeldasUseCase CasoDeUso, InvalidarCeldasMapa AlCambiar) Armar()
    {
        var zona = new ZonaDemo(new PoligonoGeo([[-180.0, -90.0], [180.0, -90.0], [180.0, 90.0], [-180.0, 90.0], [-180.0, -90.0]]));
        var fuente = new FuenteCeldasCacheada(new FuenteCeldasAnomalias(anomalias, zona),
            proveedor.GetRequiredService<HybridCache>(), metricas, versiones, Options.Create(Opciones));
        var uc = new ConsultarPorCeldasUseCase(new CorredorMapa(anomalias, new ClasificacionDemo(zona)), fuente,
            new CalculadorETag(versiones), respuestas, metricas, new FakeTimeProvider());
        return (uc, new InvalidarCeldasMapa(fuente, versiones));
    }

    private static async Task<string?> PedirAsync(ConsultarPorCeldasUseCase uc, string? etag = null) =>
        await uc.EjecutarAsync(Alcance.Registrado, bbox: null, etag, TestContext.Current.CancellationToken) switch
        {
            ResultadoMapaContenido c => c.ETag,
            ResultadoMapaNoModificado n => n.ETag,
            _ => null,
        };

    [Fact]
    public async Task El_mapa_por_celdas_solo_cuenta_acierto_fallo_y_no_modificado()
    {
        // Arrange
        var (uc, alCambiar) = Armar();

        // Act: en frío, con la misma huella, tras un cambio en una celda y otra vez con la huella nueva.
        var etag = await PedirAsync(uc);
        await PedirAsync(uc, etag);
        await alCambiar.ManejarAsync(new AnomaliaCambiada(Guid.NewGuid(), new Celda(Celdas[0])), TestContext.Current.CancellationToken);
        await PedirAsync(uc, etag);

        // Assert: un solo contador, una sola etiqueta por medida, de a 1, y los 3 valores aparecen.
        Assert.All(medidas, m => Assert.Equal(("killauru.mapa.cache", 1L, 1), (m.Instrumento, m.Valor, m.Etiquetas.Length)));
        Assert.Equal(["resultado=acierto", "resultado=fallo", "resultado=no_modificado"],
            medidas.Select(m => m.Etiquetas[0]).Distinct().Order(StringComparer.Ordinal));
    }

    public void Dispose()
    {
        oyente.Dispose();
        metricas.Dispose();
        respuestas.Dispose();
        proveedor.Dispose();
    }
}
