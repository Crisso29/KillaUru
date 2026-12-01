using System.Collections.Concurrent;
using System.Diagnostics;
using System.Net;
using System.Net.Sockets;
using KillaUru.Integracion.Tests.Infraestructura;
using Microsoft.AspNetCore.Hosting;

namespace KillaUru.Integracion.Tests.Observabilidad;

/// <summary>
/// Spec 001 — RNF-21 (2026-11-30): la API real manda trazas, métricas y logs por HTTP, cada señal a su ruta y con
/// el token de OTEL_EXPORTER_OTLP_HEADERS. Un receptor local hace de Grafana Cloud; al cerrar la API los
/// exportadores vacían lo pendiente.
/// </summary>
public sealed class EnvioOtlpTests(BaseDatosPrueba bd)
{
    private static int PuertoLibre()
    {
        using var socket = new TcpListener(IPAddress.Loopback, 0);
        socket.Start();
        return ((IPEndPoint)socket.LocalEndpoint).Port;
    }

    /// <summary>Responde 200 a todo y anota «ruta · Authorization» de cada envío y, en <c>cuerpos</c>, su contenido.</summary>
    private static async Task Recibir(HttpListener receptor, ConcurrentBag<string> recibidos, ConcurrentBag<string>? cuerpos = null)
    {
        while (receptor.IsListening)
        {
            HttpListenerContext contexto;
            try { contexto = await receptor.GetContextAsync(); }
            catch (HttpListenerException) { return; }
            catch (ObjectDisposedException) { return; }
            recibidos.Add($"{contexto.Request.HttpMethod} {contexto.Request.Url!.AbsolutePath} · {contexto.Request.Headers["Authorization"]}");
            if (cuerpos is not null)
            {
                using var lector = new StreamReader(contexto.Request.InputStream, System.Text.Encoding.Latin1);
                cuerpos.Add(await lector.ReadToEndAsync());
            }
            contexto.Response.StatusCode = 200;
            contexto.Response.Close();
        }
    }

    /// <summary>
    /// TestServer devuelve la respuesta antes de cerrar la traza del servidor. Si la API se cierra en ese hueco, la
    /// traza nunca se exporta (falló así en CI, 2026-11-30). Se escucha después de arrancar la API, así su exportador
    /// recibe la traza antes que este oyente.
    /// </summary>
    private static (ActivityListener Oyente, Task Cerrada) EsperarTrazaDelServidor(ActivityTraceId traza)
    {
        var cerrada = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var oyente = new ActivityListener
        {
            ShouldListenTo = fuente => fuente.Name == "Microsoft.AspNetCore",
            Sample = (ref ActivityCreationOptions<ActivityContext> _) => ActivitySamplingResult.None,
            ActivityStopped = a => { if (a.TraceId == traza) cerrada.TrySetResult(); },
        };
        ActivitySource.AddActivityListener(oyente);
        return (oyente, cerrada.Task);
    }

    [Fact]
    public async Task Trazas_metricas_y_logs_llegan_por_HTTP_a_su_ruta_con_el_token()
    {
        // Arrange
        var puerto = PuertoLibre();
        using var receptor = new HttpListener();
        receptor.Prefixes.Add($"http://localhost:{puerto}/");
        receptor.Start();
        var recibidos = new ConcurrentBag<string>();
        var escucha = Recibir(receptor, recibidos);
        var api = new FabricaApi(bd).WithWebHostBuilder(b => b
            .UseSetting("Api:Telemetria:OtlpEndpoint", $"http://localhost:{puerto}/otlp")
            .UseSetting("OTEL_EXPORTER_OTLP_HEADERS", "Authorization=Basic cHJ1ZWJhOnRva2Vu"));

        // La traza llega marcada como muestreada: ParentBasedSampler respeta al padre, así no depende del 10 %
        using var pedido = new HttpRequestMessage(HttpMethod.Get, new Uri("/api/v1/no-existe", UriKind.Relative));
        pedido.Headers.Add("traceparent", "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01");

        var cliente = api.CreateClient();
        var (oyente, trazaCerrada) = EsperarTrazaDelServidor(ActivityTraceId.CreateFromString("0af7651916cd43dd8448eb211c80319c"));
        using var _ = oyente;

        // Act
        await cliente.SendAsync(pedido, TestContext.Current.CancellationToken);
        await trazaCerrada.WaitAsync(TimeSpan.FromSeconds(10), TestContext.Current.CancellationToken);
        await api.DisposeAsync();
        receptor.Stop();
        await escucha;

        // Assert
        Assert.Contains("POST /otlp/v1/traces · Basic cHJ1ZWJhOnRva2Vu", recibidos);
        Assert.Contains("POST /otlp/v1/metrics · Basic cHJ1ZWJhOnRva2Vu", recibidos);
        Assert.Contains("POST /otlp/v1/logs · Basic cHJ1ZWJhOnRva2Vu", recibidos);
    }

    /// <summary>
    /// Falló en CI (2026-11-30): Serilog dejaba su registro en el estático <c>Log.Logger</c>, así la última API
    /// arrancada en el proceso se quedaba con los logs de las demás y la primera en cerrarse los vaciaba.
    /// </summary>
    [Fact]
    public async Task Con_otra_API_en_el_mismo_proceso_los_logs_salen_por_el_envio_propio()
    {
        // Arrange
        var puerto = PuertoLibre();
        using var receptor = new HttpListener();
        receptor.Prefixes.Add($"http://localhost:{puerto}/");
        receptor.Start();
        var recibidos = new ConcurrentBag<string>();
        var cuerpos = new ConcurrentBag<string>();
        var escucha = Recibir(receptor, recibidos, cuerpos);
        var api = new FabricaApi(bd).WithWebHostBuilder(b => b
            .UseSetting("Api:Telemetria:OtlpEndpoint", $"http://localhost:{puerto}/otlp")
            .UseSetting("OTEL_EXPORTER_OTLP_HEADERS", "Authorization=Basic cHJ1ZWJhOnRva2Vu"));
        var cliente = api.CreateClient();
        await using var otra = new FabricaApi(bd);
        otra.CreateClient().Dispose();

        // Act
        await cliente.GetAsync(new Uri("/api/v1/pedido-propio", UriKind.Relative), TestContext.Current.CancellationToken);
        await api.DisposeAsync();
        receptor.Stop();
        await escucha;

        // Assert: el log de esta petición (no solo los del arranque) sale por el envío de esta API
        Assert.Contains(cuerpos, cuerpo => cuerpo.Contains("/api/v1/pedido-propio", StringComparison.Ordinal));
    }
}
