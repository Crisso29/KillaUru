using KillaUru.Api.Configuracion;
using KillaUru.Shared.Metricas;
using OpenTelemetry.Exporter;
using OpenTelemetry.Metrics;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;

namespace KillaUru.Api.Observabilidad;

/// <summary>
/// OpenTelemetry (RNF-21, ADR-010): métricas de ASP.NET Core (con <c>http.route</c>, nunca la URL con
/// ids) y las de negocio de <see cref="IMetricas"/>. Envía por OTLP al endpoint configurado;
/// no expone /metrics (FR-021). Grafana Cloud solo recibe OTLP por HTTP, con la ruta de cada señal (<see cref="DestinosOtlp"/>).
/// </summary>
/// <remarks>
/// El muestreo configurado se aplica a trazas raíz; ParentBasedSampler respeta la decisión del padre.
/// El filtro excluye /health, pero no elimina atributos personales de las trazas (pendiente FR-034).
/// </remarks>
internal static class TelemetriaExtensions
{
    /// <summary>Nombre con el que la API aparece en Grafana (trazas, métricas y logs).</summary>
    internal const string NombreServicio = "killauru-api";

    internal static IServiceCollection AgregarTelemetria(this IServiceCollection services, IConfiguration configuracion)
    {
        var telemetria = configuracion.GetSection(ApiOptions.Seccion).Get<ApiOptions>()?.Telemetria ?? new();
        services.AddSingleton<IMetricas, MetricasOpenTelemetry>();
        services.AddOpenTelemetry()
            .ConfigureResource(r => r.AddService(NombreServicio))
            .WithMetrics(metricas => ConfigurarMetricas(metricas, telemetria))
            .WithTracing(trazas => ConfigurarTrazas(trazas, telemetria));
        return services;
    }

    private static void ConfigurarMetricas(MeterProviderBuilder metricas, OpcionesTelemetria telemetria)
    {
        metricas.AddAspNetCoreInstrumentation().AddMeter(MetricasOpenTelemetry.NombreMedidor);
        if (telemetria.OtlpEndpoint is { } endpoint)
        {
            metricas.AddOtlpExporter(o => PorHttp(o, DestinosOtlp.Desde(endpoint).Metricas));
        }
    }

    private static void ConfigurarTrazas(TracerProviderBuilder trazas, OpcionesTelemetria telemetria)
    {
        trazas
            .SetSampler(new ParentBasedSampler(new TraceIdRatioBasedSampler(telemetria.MuestreoTrazas)))
            .AddAspNetCoreInstrumentation(o => o.Filter = c => !c.Request.Path.StartsWithSegments("/health"));
        if (telemetria.OtlpEndpoint is { } endpoint)
        {
            trazas.AddOtlpExporter(o => PorHttp(o, DestinosOtlp.Desde(endpoint).Trazas));
        }
    }

    /// <summary>
    /// Con el endpoint fijado en código, el exportador no agrega la ruta de la señal: va completa. Las cabeceras
    /// (token de Grafana) las lee el propio exportador de OTEL_EXPORTER_OTLP_HEADERS.
    /// </summary>
    private static void PorHttp(OtlpExporterOptions opciones, Uri destino)
    {
        opciones.Protocol = OtlpExportProtocol.HttpProtobuf;
        opciones.Endpoint = destino;
    }
}
