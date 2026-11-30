namespace KillaUru.Api.Observabilidad;

/// <summary>
/// Rutas OTLP por señal (RNF-21). Grafana Cloud solo acepta OTLP por HTTP y, cuando el endpoint se fija en
/// código, el exportador no agrega la ruta de la señal: hay que darle la dirección completa de cada una.
/// </summary>
internal sealed record DestinosOtlp(Uri Trazas, Uri Metricas, Uri Logs)
{
    /// <summary>Variable estándar de OpenTelemetry con las cabeceras (el token de Grafana Cloud).</summary>
    internal const string VariableCabeceras = "OTEL_EXPORTER_OTLP_HEADERS";

    /// <summary>Arma las tres rutas desde la base (<c>KU_GRAFANA_OTLP_ENDPOINT</c>), con o sin barra final.</summary>
    internal static DestinosOtlp Desde(Uri base_)
    {
        ArgumentNullException.ThrowIfNull(base_);
        var raiz = base_.ToString().TrimEnd('/');
        return new(new Uri($"{raiz}/v1/traces"), new Uri($"{raiz}/v1/metrics"), new Uri($"{raiz}/v1/logs"));
    }

    /// <summary>
    /// Lee <c>nombre=valor</c> separados por comas. Solo el primer «=» separa: un token en base64 puede
    /// terminar en «=». Las que no tienen nombre o valor se descartan.
    /// </summary>
    internal static IReadOnlyDictionary<string, string> Cabeceras(string? texto)
    {
        var cabeceras = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        foreach (var par in (texto ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries))
        {
            var separador = par.IndexOf('=', StringComparison.Ordinal);
            if (separador <= 0) continue;
            var nombre = par[..separador].Trim();
            var valor = par[(separador + 1)..].Trim();
            if (nombre.Length > 0 && valor.Length > 0) cabeceras[nombre] = valor;
        }
        return cabeceras;
    }
}
