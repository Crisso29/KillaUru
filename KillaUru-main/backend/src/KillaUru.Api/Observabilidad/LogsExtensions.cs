using KillaUru.Api.Configuracion;
using Serilog;
using Serilog.Events;
using Serilog.Formatting.Compact;
using Serilog.Sinks.OpenTelemetry;

namespace KillaUru.Api.Observabilidad;

/// <summary>
/// Logs estructurados en JSON (RNF-21), nivel Information o superior. El log de finalización de
/// /health se emite como Verbose y queda filtrado. Envía por OTLP si hay endpoint configurado.
/// </summary>
/// <remarks>
/// Cada API tiene su propio registro (<c>preserveStaticLogger</c>), no el estático <c>Log.Logger</c>: si varias
/// conviven en un proceso (pruebas en paralelo), la última arrancada se quedaba con los logs de las demás (CI,
/// 2026-11-30). Por eso los logs de peticiones usan el registro de esta API.
/// FromLogContext incorpora propiedades aportadas por otros componentes; aquí no se agrega
/// HttpContext.TraceIdentifier como CorrelacionId a cada petición. El manejador de errores sí lo registra.
/// </remarks>
internal static class LogsExtensions
{
    internal static WebApplicationBuilder AgregarLogs(this WebApplicationBuilder builder)
    {
        var telemetria = builder.Configuration.GetSection(ApiOptions.Seccion).Get<ApiOptions>()?.Telemetria ?? new();
        builder.Services.AddSerilog(configuracion =>
        {
            configuracion
                .MinimumLevel.Information()
                .MinimumLevel.Override("Microsoft.AspNetCore", LogEventLevel.Warning)
                .MinimumLevel.Override("Microsoft.EntityFrameworkCore", LogEventLevel.Warning)
                .Enrich.FromLogContext()
                .Enrich.With<FiltroDatosPersonales>()
                .WriteTo.Console(new RenderedCompactJsonFormatter());
            if (telemetria.OtlpEndpoint is { } endpoint)
            {
                var cabeceras = DestinosOtlp.Cabeceras(builder.Configuration[DestinosOtlp.VariableCabeceras]);
                configuracion.WriteTo.OpenTelemetry(opciones => ConfigurarEnvio(opciones, endpoint, cabeceras));
            }
        }, preserveStaticLogger: true);
        return builder;
    }

    /// <summary>Grafana Cloud solo recibe OTLP por HTTP, con la ruta completa de los logs (DestinosOtlp).</summary>
    private static void ConfigurarEnvio(OpenTelemetrySinkOptions opciones, Uri endpoint, IReadOnlyDictionary<string, string> cabeceras)
    {
        opciones.Protocol = OtlpProtocol.HttpProtobuf;
        opciones.LogsEndpoint = DestinosOtlp.Desde(endpoint).Logs.ToString();
        opciones.Headers = cabeceras.ToDictionary(par => par.Key, par => par.Value);
        opciones.ResourceAttributes = new Dictionary<string, object> { ["service.name"] = TelemetriaExtensions.NombreServicio };
    }

    internal static WebApplication UsarLogsDePeticiones(this WebApplication app)
    {
        var registro = app.Services.GetRequiredService<Serilog.ILogger>();
        app.UseSerilogRequestLogging(opciones =>
        {
            opciones.Logger = registro;
            opciones.GetLevel = (contexto, _, error) =>
                contexto.Request.Path.StartsWithSegments("/health") ? LogEventLevel.Verbose
                : error is not null || contexto.Response.StatusCode >= 500 ? LogEventLevel.Error
                : LogEventLevel.Information;
        });
        return app;
    }
}
