using KillaUru.Anomalias.Contracts;
using KillaUru.Mapa.Application;
using KillaUru.Mapa.Application.Puertos;
using KillaUru.Mapa.Domain;
using KillaUru.Mapa.Infrastructure;
using Microsoft.Extensions.Options;
using KillaUru.Shared.Domain;
using Microsoft.Extensions.Time.Testing;
using NSubstitute;

namespace KillaUru.Mapa.Tests.Application;

/// <summary>
/// ConsultarPorCeldasUseCase resuelve el mapa por celdas con caché y ETag.
/// Spec 006 · FR-006, FR-007, FR-008, FR-009. Scenario 2 y 3 de quickstart.
/// </summary>
public sealed class ConsultarPorCeldasUseCaseTests
{
    private static readonly DateTimeOffset Ahora = new(2026, 10, 20, 15, 02, 11, TimeSpan.Zero);
    private static readonly long CeldaId = 1_799_825_000L;

    /// <summary>Respuesta de la fuente para la única celda del corredor de prueba.</summary>
    private static Task<IReadOnlyList<byte[]>> Celda(string json) =>
        Task.FromResult<IReadOnlyList<byte[]>>([System.Text.Encoding.UTF8.GetBytes(json)]);

    private static void Responder(IFuenteCeldas fuente, Alcance alcance, params string[] respuestas) =>
        fuente.ObtenerAsync(Arg.Any<IReadOnlyList<long>>(), alcance, Arg.Any<CancellationToken>())
              .Returns(Celda(respuestas[0]), respuestas.Skip(1).Select(Celda).ToArray());

    private static Task<IReadOnlyList<byte[]>> PidioLaCelda(IFuenteCeldas fuente, int veces, Alcance alcance) =>
        fuente.Received(veces).ObtenerAsync(Arg.Is<IReadOnlyList<long>>(c => c.SequenceEqual(new[] { CeldaId })), alcance, Arg.Any<CancellationToken>());

    private static (ConsultarPorCeldasUseCase uc,
        IFuenteCeldas fuente, IVersionesCelda versiones, IMetricasMapa metricas)
    Crear(IReadOnlySet<long>? celdas = null)
    {
        var anomalias = Substitute.For<IAnomaliaLectura>();
        anomalias.CeldasDelCorredor().Returns(celdas ?? new HashSet<long> { CeldaId });

        var fuente    = Substitute.For<IFuenteCeldas>();
        fuente.ObtenerAsync(Arg.Any<IReadOnlyList<long>>(), Arg.Any<Alcance>(), Arg.Any<CancellationToken>())
              .Returns(Celda(""));
        var versiones = Substitute.For<IVersionesCelda>();
        var metricas  = Substitute.For<IMetricasMapa>();
        var reloj     = new FakeTimeProvider();
        reloj.SetUtcNow(Ahora);
        versiones.InstanteArranque.Returns(Ahora.AddMinutes(-5));
        versiones.ObtenerVersion(Arg.Any<long>()).Returns(0L);

        var zona      = new ZonaDemo(new PoligonoGeo([[-180.0, -90.0], [180.0, -90.0], [180.0, 90.0], [-180.0, 90.0], [-180.0, -90.0]]));
        var corredor  = new CorredorMapa(anomalias, new ClasificacionDemo(zona));
        var calculador = new CalculadorETag(versiones);
        var respuestas = new RespuestasMapaEnMemoria(Options.Create(new MapaOptions { PoligonoDemo = [[0, 0], [1, 0], [1, 1], [0, 0]] }));
        var uc = new ConsultarPorCeldasUseCase(corredor, fuente, calculador, respuestas, metricas, reloj);
        return (uc, fuente, versiones, metricas);
    }

    /// <summary>
    /// Misma versión de las celdas (mismo ETag) → se reutiliza el cuerpo ya armado: no se vuelven a leer las
    /// 625 celdas ni a copiar 300 KB en cada consulta (k6, 2026-11-28).
    /// </summary>
    [Fact]
    public async Task Misma_version_reutiliza_el_cuerpo_armado_sin_releer_las_celdas()
    {
        // Arrange
        var (uc, fuente, _, _) = Crear();
        Responder(fuente, Alcance.Anonimo, "{\"a\":1}");

        // Act
        var primera = (ResultadoMapaContenido)await uc.EjecutarAsync(Alcance.Anonimo, null, null, CancellationToken.None);
        var segunda = (ResultadoMapaContenido)await uc.EjecutarAsync(Alcance.Anonimo, null, null, CancellationToken.None);

        // Assert
        Assert.Same(primera.Cuerpo, segunda.Cuerpo);
        await PidioLaCelda(fuente, 1, Alcance.Anonimo);
    }

    /// <summary>Si la celda cambia de versión (AnomaliaCambiada), el ETag cambia y el cuerpo se vuelve a armar.</summary>
    [Fact]
    public async Task Celda_con_version_nueva_vuelve_a_armar_el_cuerpo()
    {
        // Arrange
        var (uc, fuente, versiones, _) = Crear();
        Responder(fuente, Alcance.Anonimo, "{\"a\":1}", "{\"a\":2}");
        var primera = (ResultadoMapaContenido)await uc.EjecutarAsync(Alcance.Anonimo, null, null, CancellationToken.None);
        versiones.ObtenerVersion(CeldaId).Returns(1L);

        // Act
        var segunda = (ResultadoMapaContenido)await uc.EjecutarAsync(Alcance.Anonimo, null, null, CancellationToken.None);

        // Assert
        Assert.NotEqual(primera.ETag, segunda.ETag);
        Assert.Contains("\"a\":2", System.Text.Encoding.UTF8.GetString(segunda.Cuerpo));
        await PidioLaCelda(fuente, 2, Alcance.Anonimo);
    }

    /// <summary>ETag coincide con If-None-Match → 304 NoModificado sin consultar fuente.</summary>
    [Fact]
    public async Task ETag_coincide_devuelve_NoModificado_sin_consultar_fuente()
    {
        // Arrange
        var (uc, fuente, versiones, metricas) = Crear();
        versiones.InstanteArranque.Returns(Ahora.AddMinutes(-5));
        versiones.ObtenerVersion(CeldaId).Returns(0L);

        var primeraRespuesta = await uc.EjecutarAsync(Alcance.Registrado, null, null, CancellationToken.None);
        var etag = ((ResultadoMapaContenido)primeraRespuesta).ETag!;

        // Act
        var segunda = await uc.EjecutarAsync(Alcance.Registrado, null, etag, CancellationToken.None);

        // Assert
        Assert.IsType<ResultadoMapaNoModificado>(segunda);
        await PidioLaCelda(fuente, 1, Alcance.Registrado);
        metricas.Received().RegistrarCache("no_modificado");
    }

    /// <summary>Sin If-None-Match → 200 Contenido con cuerpo y ETag.</summary>
    [Fact]
    public async Task Sin_ifNoneMatch_devuelve_Contenido_con_cuerpo_y_ETag()
    {
        // Arrange
        var (uc, fuente, _, _) = Crear();
        Responder(fuente, Alcance.Registrado, "{}");

        // Act
        var resultado = await uc.EjecutarAsync(Alcance.Registrado, null, null, CancellationToken.None);

        // Assert
        var contenido = Assert.IsType<ResultadoMapaContenido>(resultado);
        Assert.NotNull(contenido.ETag);
        Assert.NotEmpty(contenido.Cuerpo);
    }

    /// <summary>Alcance Anonimo → Publico = true.</summary>
    [Fact]
    public async Task Alcance_Anonimo_devuelve_Publico_true()
    {
        // Arrange
        var (uc, fuente, _, _) = Crear();
        Responder(fuente, Alcance.Anonimo, "");

        // Act
        var resultado = await uc.EjecutarAsync(Alcance.Anonimo, null, null, CancellationToken.None);

        // Assert
        var contenido = Assert.IsType<ResultadoMapaContenido>(resultado);
        Assert.True(contenido.Publico);
    }

    /// <summary>Alcance Registrado → Publico = false.</summary>
    [Fact]
    public async Task Alcance_Registrado_devuelve_Publico_false()
    {
        // Arrange
        var (uc, fuente, _, _) = Crear();
        Responder(fuente, Alcance.Registrado, "");

        // Act
        var resultado = await uc.EjecutarAsync(Alcance.Registrado, null, null, CancellationToken.None);

        // Assert
        var contenido = Assert.IsType<ResultadoMapaContenido>(resultado);
        Assert.False(contenido.Publico);
    }

    /// <summary>Corredor vacío → colección sin features, cuerpo no vacío (wrapper válido).</summary>
    [Fact]
    public async Task Corredor_vacio_devuelve_coleccion_vacia()
    {
        // Arrange
        var (uc, _, _, _) = Crear(new HashSet<long>());

        // Act
        var resultado = await uc.EjecutarAsync(Alcance.Registrado, null, null, CancellationToken.None);

        // Assert
        var contenido = Assert.IsType<ResultadoMapaContenido>(resultado);
        Assert.NotEmpty(contenido.Cuerpo);
    }
}
