using KillaUru.Dashboard.Application;

namespace KillaUru.Dashboard.Adapters.Dtos;

/// <summary>Los seis indicadores del Resumen del panel.</summary>
internal sealed record IndicadoresDashboardDto(
    IndicadorDto EventosDia,
    IndicadorDto ConductoresActivos,
    IndicadorDto DispositivosDia,
    IndicadorDto CoberturaPct,
    IndicadorDto ConfirmacionPct,
    IndicadorDto ReaparicionPct)
{
    internal static IndicadoresDashboardDto Desde(ResumenDashboard r) =>
        new(IndicadorDto.Desde(r.EventosDia),
            IndicadorDto.Desde(r.ConductoresActivos),
            IndicadorDto.Desde(r.DispositivosDia),
            IndicadorDto.Desde(r.CoberturaPct),
            IndicadorDto.Desde(r.ConfirmacionPct),
            IndicadorDto.Desde(r.ReaparicionPct));
}
