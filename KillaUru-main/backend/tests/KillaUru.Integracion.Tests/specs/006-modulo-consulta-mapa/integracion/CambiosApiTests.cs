using System.Net;
using System.Text.Json;
using KillaUru.Anomalias.Contracts;
using KillaUru.Integracion.Tests.Infraestructura;

namespace KillaUru.Integracion.Tests.Mapa;

/// <summary>
/// 006/T027 · RF-14, RF-26, T-SEG16, FR-009; quickstart 9 y 10: la sincronización por `updatedSince` con HTTP y
/// PostgreSQL reales. Una anomalía que deja de verse llega como `{id, eliminada: true}`; al anónimo solo si estaba
/// dentro del tramo demo (si no, revelaría que hay algo fuera). Parámetros mal combinados → 400.
/// </summary>
[Collection("Anomalias")]
public sealed class CambiosApiTests(BaseDatosPrueba bd)
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static string Iso(DateTimeOffset instante) => Uri.EscapeDataString(instante.ToString("O"));

    /// <summary>Ids de las bajas (`eliminada: true`) de la respuesta.</summary>
    private static async Task<Guid[]> BajasAsync(HttpResponseMessage respuesta)
    {
        using var json = JsonDocument.Parse(await respuesta.Content.ReadAsStringAsync(Ct));
        return [.. json.RootElement.GetProperty("features").EnumerateArray()
            .Where(f => f.GetProperty("properties").TryGetProperty("eliminada", out var e) && e.GetBoolean())
            .Select(f => f.GetProperty("id").GetGuid())];
    }

    /// <summary>Dos anomalías Activa (dentro y fuera del demo) que expiran después de <c>T</c>.</summary>
    private static async Task<(Guid Dentro, Guid Fuera, DateTimeOffset T)> ExpirarDespuesDeTAsync(EscenarioMapa mapa)
    {
        var dentro = await mapa.CrearAsync(EscenarioMapa.LongitudDentro());
        var fuera = await mapa.CrearAsync(EscenarioMapa.LongitudFuera());
        var t = mapa.Anomalias.Reloj.GetUtcNow().AddMinutes(1);
        mapa.Anomalias.Reloj.Advance(TimeSpan.FromMinutes(2));
        var expiro = mapa.Anomalias.Reloj.GetUtcNow();
        await mapa.Anomalias.EjecutarSqlAsync(
            $"UPDATE anomalias.anomalia SET estado = {(short)EstadoAnomalia.Expirada}, actualizada_utc = {expiro} WHERE id IN ({dentro}, {fuera})");
        return (dentro, fuera, t);
    }

    [Fact]
    public async Task El_conductor_recibe_las_dos_bajas_sin_cache_compartida()
    {
        // Arrange (escenario 9)
        using var mapa = new EscenarioMapa(bd);
        var (dentro, fuera, t) = await ExpirarDespuesDeTAsync(mapa);

        // Act
        using var respuesta = await mapa.Conductor().GetAsync($"/api/v1/anomalies?updatedSince={Iso(t)}", Ct);

        // Assert: con token, la respuesta no puede guardarse en el borde (FR-009).
        Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode);
        Assert.Superset(new HashSet<Guid> { dentro, fuera }, (await BajasAsync(respuesta)).ToHashSet());
        Assert.True(respuesta.Headers.CacheControl is { Private: true, NoStore: true }, $"{respuesta.Headers.CacheControl}");
    }

    [Fact]
    public async Task El_anonimo_recibe_solo_la_baja_de_dentro_del_demo()
    {
        // Arrange (escenario 9, T-SEG16)
        using var mapa = new EscenarioMapa(bd);
        var (dentro, fuera, t) = await ExpirarDespuesDeTAsync(mapa);

        // Act
        using var respuesta = await mapa.Anonimo().GetAsync($"/api/v1/anomalies?updatedSince={Iso(t)}", Ct);

        // Assert
        var bajas = await BajasAsync(respuesta);
        Assert.Contains(dentro, bajas);
        Assert.DoesNotContain(fuera, bajas);
        Assert.True(respuesta.Headers.CacheControl is { Public: true }, $"{respuesta.Headers.CacheControl}");
    }

    [Fact]
    public async Task Lo_que_cambio_antes_de_T_no_vuelve_a_llegar()
    {
        // Arrange: «desde T» es estrictamente después; lo anterior el celular ya lo tiene.
        using var mapa = new EscenarioMapa(bd);
        var (dentro, fuera, _) = await ExpirarDespuesDeTAsync(mapa);
        var despues = mapa.Anomalias.Reloj.GetUtcNow();

        // Act
        using var respuesta = await mapa.Conductor().GetAsync($"/api/v1/anomalies?updatedSince={Iso(despues)}", Ct);

        // Assert
        var bajas = await BajasAsync(respuesta);
        Assert.DoesNotContain(dentro, bajas);
        Assert.DoesNotContain(fuera, bajas);
    }

    [Theory]
    [InlineData("&tipo=Bache", 0, "parametros_incompatibles")]
    [InlineData("", 10, "datos_invalidos")]
    [InlineData("&bbox=1,2,3", 0, "datos_invalidos")]
    public async Task UpdatedSince_mal_combinado_responde_400(string extra, int minutosAlFuturo, string codigo)
    {
        // Arrange (escenario 10): con filtros, en el futuro (más de 5 min de holgura de reloj) o con un bbox roto.
        using var mapa = new EscenarioMapa(bd);
        var desde = mapa.Anomalias.Reloj.GetUtcNow().AddMinutes(minutosAlFuturo == 0 ? -1 : minutosAlFuturo);

        // Act
        using var respuesta = await mapa.Conductor().GetAsync($"/api/v1/anomalies?updatedSince={Iso(desde)}{extra}", Ct);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode);
        using var problema = JsonDocument.Parse(await respuesta.Content.ReadAsStringAsync(Ct));
        Assert.Equal(codigo, problema.RootElement.GetProperty("codigo").GetString());
    }
}
