using System.Text.Json;
using KillaUru.Anomalias.Contracts;
using KillaUru.Anomalias.Contracts.Lecturas;
using KillaUru.Mapa.Application;
using KillaUru.Mapa.Domain;
using KillaUru.Mapa.Infrastructure;
using KillaUru.Shared.Domain;
using NSubstitute;

namespace KillaUru.Mapa.Tests.Infrastructure;

/// <summary>
/// 006/T019 · FR-004: el recorte del anónimo en dos pasos. Primero `CorredorMapa` quita las celdas `Fuera` del
/// demo (ni se piden a la base); después `FuenteCeldasAnomalias` revisa punto por punto las anomalías de cada
/// celda de borde. El demo de prueba es el cuadrado lat/lon 0…0,0075: corta a MITAD la segunda columna de celdas
/// (rejilla de 0,005°), así hay una celda `Dentro`, una de `Borde` y, más lejos, una `Fuera`.
/// </summary>
public sealed class FuenteCeldasAnomaliasTests
{
    private const double Lado = 0.0075;
    private static readonly long CeldaDentro = CeldaEn(0.0025, 0.0025);
    private static readonly long CeldaBorde = CeldaEn(0.0025, 0.0060);
    private static readonly long CeldaFuera = CeldaEn(0.0025, 0.0225);

    private readonly IAnomaliaLectura anomalias = Substitute.For<IAnomaliaLectura>();
    private readonly ZonaDemo zona = new(new PoligonoGeo([[0, 0], [Lado, 0], [Lado, Lado], [0, Lado], [0, 0]]));

    public FuenteCeldasAnomaliasTests()
    {
        anomalias.CeldasDelCorredor().Returns(new HashSet<long> { CeldaDentro, CeldaBorde, CeldaFuera });
        anomalias.ActivasPorCeldasAsync(Arg.Any<IReadOnlyCollection<long>>(), Arg.Any<CancellationToken>()).Returns([]);
    }

    private static long CeldaEn(double latitud, double longitud) => Celda.De(Coordenada.Crear(latitud, longitud)!.Value).Id;

    private static AnomaliaVisible En(double latitud, double longitud) => new(Guid.NewGuid(), TipoAnomalia.Bache, 2,
        "Persistente", latitud, longitud, 1f, CeldaEn(latitud, longitud), DateTimeOffset.UnixEpoch, DateTimeOffset.UnixEpoch.AddDays(30));

    private static Guid[] Ids(byte[] celda) =>
        [.. JsonDocument.Parse($"[{System.Text.Encoding.UTF8.GetString(celda)}]").RootElement.EnumerateArray()
            .Select(feature => feature.GetProperty("id").GetGuid())];

    private IReadOnlyCollection<long>[] CeldasPedidasALaBase() =>
        [.. anomalias.ReceivedCalls().Where(c => c.GetMethodInfo().Name == nameof(IAnomaliaLectura.ActivasPorCeldasAsync))
            .Select(c => (IReadOnlyCollection<long>)c.GetArguments()[0]!)];

    private async Task<Guid[]> VerCeldaDeBordeAsync(Alcance alcance, params AnomaliaVisible[] enLaCelda)
    {
        anomalias.ActivasPorCeldasAsync(Arg.Any<IReadOnlyCollection<long>>(), Arg.Any<CancellationToken>()).Returns(enLaCelda);
        var celdas = await new FuenteCeldasAnomalias(anomalias, zona).ObtenerAsync([CeldaBorde], alcance, CancellationToken.None);
        return Ids(celdas.Single());
    }

    [Fact]
    public async Task En_una_celda_de_borde_el_anonimo_ve_solo_los_puntos_dentro_del_demo()
    {
        // Arrange: la celda va de lon 0,005 a 0,010; el demo termina en 0,0075.
        var adentro = En(0.0025, 0.0060);
        var afuera = En(0.0025, 0.0090);

        // Act
        var vistas = await VerCeldaDeBordeAsync(Alcance.Anonimo, adentro, afuera);

        // Assert
        Assert.Equal([adentro.Id], vistas);
    }

    [Fact]
    public async Task En_la_misma_celda_un_registrado_ve_las_dos()
    {
        // Arrange
        var adentro = En(0.0025, 0.0060);
        var afuera = En(0.0025, 0.0090);

        // Act
        var vistas = await VerCeldaDeBordeAsync(Alcance.Registrado, adentro, afuera);

        // Assert
        Assert.Equal([adentro.Id, afuera.Id], vistas);
    }

    [Fact]
    public async Task Para_el_anonimo_la_celda_Fuera_ni_se_pide_a_la_base()
    {
        // Arrange: el camino real del mapa por celdas: primero el corredor, después la fuente.
        var celdas = new CorredorMapa(anomalias, new ClasificacionDemo(zona)).CeldasDeAnonimo(bbox: null);

        // Act
        await new FuenteCeldasAnomalias(anomalias, zona).ObtenerAsync(celdas, Alcance.Anonimo, CancellationToken.None);

        // Assert
        Assert.Equal(new[] { CeldaBorde, CeldaDentro }.Order(), CeldasPedidasALaBase().Single().Order());
    }

    [Fact]
    public async Task Para_el_registrado_la_celda_Fuera_si_se_pide()
    {
        // Arrange
        var celdas = new CorredorMapa(anomalias, new ClasificacionDemo(zona)).CeldasDeRegistrado(bbox: null);

        // Act
        await new FuenteCeldasAnomalias(anomalias, zona).ObtenerAsync(celdas, Alcance.Registrado, CancellationToken.None);

        // Assert
        Assert.Equal(new[] { CeldaBorde, CeldaDentro, CeldaFuera }.Order(), CeldasPedidasALaBase().Single().Order());
    }

    [Fact]
    public async Task Si_el_anonimo_mira_solo_la_zona_Fuera_no_se_consulta_nada()
    {
        // Arrange: el bbox cubre solo la celda Fuera (lon 0,020…0,025).
        var celdas = new CorredorMapa(anomalias, new ClasificacionDemo(zona))
            .CeldasDeAnonimo(new Bbox(MinLon: 0.0205, MinLat: 0.001, MaxLon: 0.0245, MaxLat: 0.004));

        // Act
        var resultado = await new FuenteCeldasAnomalias(anomalias, zona).ObtenerAsync(celdas, Alcance.Anonimo, CancellationToken.None);

        // Assert
        Assert.Empty(resultado);
        Assert.Empty(CeldasPedidasALaBase());
    }
}
