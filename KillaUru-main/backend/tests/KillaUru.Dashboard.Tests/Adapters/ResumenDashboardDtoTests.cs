using System.Text.Json;
using KillaUru.Dashboard.Adapters.Dtos;
using KillaUru.Dashboard.Application;

namespace KillaUru.Dashboard.Tests.Adapters;

/// <summary>
/// La respuesta de GET /api/v1/dashboard/indicadores sigue el contrato (dashboard.openapi.yaml): los seis indicadores
/// van dentro de <c>indicadores</c> y cada día trae <c>eventosPeriodoAnterior</c>. Sueltos, el panel no los
/// encontraba y el Resumen quedaba vacío (2026-11-30).
/// </summary>
public sealed class ResumenDashboardDtoTests
{
    private static readonly string[] ClavesIndicadores =
        ["eventosDia", "conductoresActivos", "dispositivosDia", "coberturaPct", "confirmacionPct", "reaparicionPct"];

    /// <summary>Las mismas opciones que usa ASP.NET Core al responder (nombres en camelCase).</summary>
    private static readonly JsonSerializerOptions OpcionesWeb = new(JsonSerializerDefaults.Web);

    private static JsonElement ComoJson(ResumenDashboard resumen) =>
        JsonSerializer.SerializeToElement(ResumenDashboardDto.Desde(resumen), OpcionesWeb);

    private static ResumenDashboard Resumen()
    {
        var indicador = new IndicadorResumen(5m, 4m, 25m, [4m, 5m], "absoluta");
        return new ResumenDashboard(new DateOnly(2026, 11, 29), DateTimeOffset.UnixEpoch,
            indicador, indicador, indicador, indicador, indicador, indicador,
            [new EventoPorDia(new DateOnly(2026, 11, 29), 10, 8)], "https://grafana.ejemplo");
    }

    [Fact]
    public void Los_seis_indicadores_van_dentro_de_indicadores()
    {
        // Arrange y Act
        var json = ComoJson(Resumen());

        // Assert
        var indicadores = json.GetProperty("indicadores");
        Assert.All(ClavesIndicadores, clave => Assert.Equal(5m, indicadores.GetProperty(clave).GetProperty("valor").GetDecimal()));
        Assert.All(ClavesIndicadores, clave => Assert.False(json.TryGetProperty(clave, out _)));
    }

    [Fact]
    public void Cada_dia_trae_los_eventos_del_periodo_anterior()
    {
        // Arrange y Act
        var dia = ComoJson(Resumen()).GetProperty("eventosPorDia")[0];

        // Assert
        Assert.Equal(10, dia.GetProperty("eventos").GetInt64());
        Assert.Equal(8, dia.GetProperty("eventosPeriodoAnterior").GetInt64());
    }
}
