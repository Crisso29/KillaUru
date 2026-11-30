using KillaUru.Dashboard.Application;

namespace KillaUru.Dashboard.Adapters.Dtos;

/// <summary>
/// Respuesta del endpoint GET /api/v1/dashboard/indicadores. Los seis indicadores van agrupados en
/// <see cref="Indicadores"/>, como fija dashboard.openapi.yaml (el panel los lee de ahí).
/// </summary>
internal sealed record ResumenDashboardDto(
    DateOnly?            UltimoDiaCerrado,
    DateTimeOffset?      CalculadoUtc,
    IndicadoresDashboardDto Indicadores,
    IReadOnlyList<EventosDiaDto> EventosPorDia,
    string               UrlPanelesTecnicos)
{
    internal static ResumenDashboardDto Desde(ResumenDashboard r) =>
        new(r.UltimoDiaCerrado, r.CalculadoUtc,
            IndicadoresDashboardDto.Desde(r),
            r.EventosPorDia.Select(EventosDiaDto.Desde).ToList(),
            r.UrlPanelesTecnicos);
}
