using KillaUru.Api.Observabilidad;

namespace KillaUru.Integracion.Tests.Observabilidad;

/// <summary>
/// Spec 001 — RNF-21 (2026-11-30): Grafana Cloud solo recibe OTLP por HTTP y cada señal en su propia ruta
/// (<c>/v1/traces</c>, <c>/v1/metrics</c>, <c>/v1/logs</c>). La API mandaba por gRPC a la dirección base y no
/// llegaba nada. Las rutas se arman desde <c>KU_GRAFANA_OTLP_ENDPOINT</c>, con o sin barra final.
/// </summary>
public sealed class DestinosOtlpTests
{
    [Theory]
    [InlineData("https://otlp-gateway-prod-us-east-2.grafana.net/otlp")]
    [InlineData("https://otlp-gateway-prod-us-east-2.grafana.net/otlp/")]
    public void Cada_senal_va_a_su_ruta_bajo_la_base(string base_)
    {
        // Arrange y Act
        var destinos = DestinosOtlp.Desde(new Uri(base_));

        // Assert
        Assert.Equal("https://otlp-gateway-prod-us-east-2.grafana.net/otlp/v1/traces", destinos.Trazas.ToString());
        Assert.Equal("https://otlp-gateway-prod-us-east-2.grafana.net/otlp/v1/metrics", destinos.Metricas.ToString());
        Assert.Equal("https://otlp-gateway-prod-us-east-2.grafana.net/otlp/v1/logs", destinos.Logs.ToString());
    }

    [Fact]
    public void Las_cabeceras_se_leen_del_formato_de_OpenTelemetry()
    {
        // Arrange: un token básico en base64 puede terminar en «=»; solo el primer «=» separa nombre y valor
        const string texto = "Authorization=Basic MTIzOmFiYw==, X-Otra = valor";

        // Act
        var cabeceras = DestinosOtlp.Cabeceras(texto);

        // Assert
        Assert.Equal("Basic MTIzOmFiYw==", cabeceras["Authorization"]);
        Assert.Equal("valor", cabeceras["X-Otra"]);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("Authorization=")]
    public void Sin_cabeceras_validas_no_se_manda_ninguna(string? texto)
    {
        // Arrange y Act
        var cabeceras = DestinosOtlp.Cabeceras(texto);

        // Assert
        Assert.Empty(cabeceras);
    }
}
