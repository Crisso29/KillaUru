using System.Net;
using KillaUru.Anomalias.Contracts;
using KillaUru.Integracion.Tests.Infraestructura;
using KillaUru.Integracion.Tests.Ingesta;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;

namespace KillaUru.Integracion.Tests.Mapa;

/// <summary>
/// 006/T018 · SC-004, SC-005; quickstart 3, 4, 11 y 12: la «huella» (`ETag`) del mapa con HTTP y PostgreSQL reales.
/// Sin cambios → 304 sin ir a la base; un cambio en la zona → 200 con huella nueva; 300 pedidos a la vez de una
/// zona fría → una sola consulta; tras reiniciar, una huella vieja nunca da un 304 falso. Cada host va sin el
/// trabajador de Ingesta: así nada ajeno a la prueba cambia las versiones de sus celdas.
/// </summary>
[Collection("Anomalias")]
public sealed class CacheEtagApiTests(BaseDatosPrueba bd)
{
    private const double Longitud = -75.13; // lejos de las zonas que usan las otras pruebas del mapa
    private const string Bbox = "?bbox=-75.14,-13.01,-75.12,-12.99";

    private readonly LecturaContada.Contador contador = new();

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private WebApplicationFactory<Program> NuevoHost() => new FabricaApi(bd).WithWebHostBuilder(b => b.ConfigureTestServices(s =>
    {
        ConsumidoresDeCola.Quitar(s);
        LecturaContada.Registrar(s, contador);
    }));

    private static HttpClient Conductor(WebApplicationFactory<Program> host)
    {
        var cliente = host.CreateClient();
        cliente.DefaultRequestHeaders.Authorization = new("Bearer", Tokens.Emitir("ConductorRegistrado"));
        return cliente;
    }

    private static async Task<HttpResponseMessage> PedirAsync(HttpClient cliente, string? etag = null)
    {
        using var peticion = new HttpRequestMessage(HttpMethod.Get, $"/api/v1/anomalies{Bbox}");
        if (etag is not null) peticion.Headers.TryAddWithoutValidation("If-None-Match", etag);
        return await cliente.SendAsync(peticion, Ct);
    }

    /// <summary>Un reporte nuevo en la zona (publica AnomaliaCambiada) y la anomalía queda Activa en la base.</summary>
    private async Task<Guid> ReportarEnLaZonaAsync(WebApplicationFactory<Program> host)
    {
        var ahora = TimeProvider.System.GetUtcNow();
        var evento = new EventoReportado(Guid.NewGuid(), ahora, -13, Longitud, 2, "Bache", 2, 0.9, "prueba", Guid.NewGuid());
        await using (var scope = host.Services.CreateAsyncScope())
            await scope.ServiceProvider.GetRequiredService<IAnomaliasService>().ProcesarReporteAsync(evento, new(false, 1, ahora), Ct);
        return await ActivarAsync(evento.EventoId);
    }

    private async Task<Guid> ActivarAsync(Guid eventoId)
    {
        await using var conexion = new NpgsqlConnection(bd.CadenaSuperusuario);
        await conexion.OpenAsync(Ct);
        await using var comando = new NpgsqlCommand("""
            UPDATE anomalias.anomalia SET estado = 1
            WHERE id = (SELECT anomalia_id FROM anomalias.reporte_anomalia WHERE evento_id = @e) RETURNING id
            """, conexion);
        comando.Parameters.AddWithValue("e", eventoId);
        return (Guid)(await comando.ExecuteScalarAsync(Ct))!;
    }

    [Fact]
    public async Task Sin_cambios_la_misma_huella_da_304_sin_ir_a_la_base()
    {
        // Arrange (escenario 3)
        using var host = NuevoHost();
        var cliente = Conductor(host);
        var etag = (await PedirAsync(cliente)).Headers.ETag!.Tag;
        contador.Reiniciar();

        // Act
        using var respuesta = await PedirAsync(cliente, etag);

        // Assert
        Assert.Equal(HttpStatusCode.NotModified, respuesta.StatusCode);
        Assert.Equal(0, contador.Consultas);
    }

    [Fact]
    public async Task Un_cambio_en_la_zona_da_200_con_huella_nueva_y_el_cambio_visible()
    {
        // Arrange (escenario 4)
        using var host = NuevoHost();
        var cliente = Conductor(host);
        var etag = (await PedirAsync(cliente)).Headers.ETag!.Tag;
        var nueva = await ReportarEnLaZonaAsync(host);

        // Act
        using var respuesta = await PedirAsync(cliente, etag);

        // Assert
        Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode);
        Assert.NotEqual(etag, respuesta.Headers.ETag!.Tag);
        Assert.Contains(nueva.ToString(), await respuesta.Content.ReadAsStringAsync(Ct));
    }

    [Fact]
    public async Task Trescientos_pedidos_a_la_vez_de_una_zona_fria_hacen_una_sola_consulta()
    {
        // Arrange (escenario 11): host recién arrancado, nada guardado todavía.
        using var host = NuevoHost();
        var cliente = Conductor(host);

        // Act
        var respuestas = await Task.WhenAll(Enumerable.Range(0, 300).Select(_ => PedirAsync(cliente)));

        // Assert
        Assert.All(respuestas, r => Assert.Equal(HttpStatusCode.OK, r.StatusCode));
        Assert.Equal(1, contador.Consultas);
    }

    [Fact]
    public async Task Tras_reiniciar_la_huella_vieja_da_200_y_nunca_un_304_falso()
    {
        // Arrange (escenario 12): las versiones viven en memoria y vuelven a 0 al reiniciar.
        string etag;
        using (var antes = NuevoHost()) etag = (await PedirAsync(Conductor(antes))).Headers.ETag!.Tag;

        // Act
        using var despues = NuevoHost();
        using var respuesta = await PedirAsync(Conductor(despues), etag);

        // Assert
        Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode);
        Assert.NotEqual(etag, respuesta.Headers.ETag!.Tag);
    }
}
