using System.Diagnostics;
using KillaUru.Anomalias.Contracts;
using KillaUru.Ingesta.Application.Procesamiento;
using KillaUru.Ingesta.Application.Puertos;
using KillaUru.Integracion.Tests.Infraestructura;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;

namespace KillaUru.Integracion.Tests.Ingesta;

/// <summary>
/// 005/T027 · EQ-09, SC-003, RNF-06; quickstart #13: lo que el servidor confirmó con un 200 se procesa aunque se
/// caiga a mitad. El primer host acepta 500 eventos y «se cae» justo a mitad de un lote: ya entregó 25 eventos a
/// Anomalías pero no alcanzó a marcarlos (el trabajador marca el lote entero al final, DT-01). Otro host arranca, su
/// barredor recoge todo al iniciar y lo termina antes del primer barrido periódico (60 s), dentro de los 2 min.
/// </summary>
[Collection("Anomalias")]
public sealed class ReinicioTests(BaseDatosPrueba bd)
{
    private const int EntregadosAntesDeCaer = 25;
    private static readonly TimeSpan PrimerBarridoPeriodico = TimeSpan.FromSeconds(60);

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static async Task<(Guid PrimerLote, Guid[] Ids)> AceptarQuinientosAsync(HttpClient cliente)
    {
        var respuestas = new List<RespuestaLoteLeida>();
        for (var i = 0; i < 10; i++)
        {
            var lote = new LoteDePrueba();
            respuestas.Add(await EnvioLote.EnviarAsync(cliente, lote.Peticion(LoteDePrueba.Cuerpo(lote.Eventos(50)))));
        }

        return (respuestas[0].LoteId, [.. respuestas.SelectMany(r => r.Aceptados)]);
    }

    /// <summary>Lo que hace el trabajador con un lote, pero se corta antes de marcar (la caída).</summary>
    private static async Task<Guid[]> EntregarMitadSinMarcarAsync(WebApplicationFactory<Program> api, Guid loteId)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var pendientes = await scope.ServiceProvider.GetRequiredService<IPendientesRepositorio>().RecibidosDelLoteAsync(loteId, Ct);
        var armador = scope.ServiceProvider.GetRequiredService<ArmadorContexto>();
        var anomalias = scope.ServiceProvider.GetRequiredService<IAnomaliasService>();
        foreach (var p in pendientes.Take(EntregadosAntesDeCaer))
        {
            Assert.Null((await anomalias.ProcesarReporteAsync(p.Evento, await armador.ArmarAsync(p, Ct), Ct)).Motivo);
        }

        return [.. pendientes.Take(EntregadosAntesDeCaer).Select(p => p.Evento.EventoId)];
    }

    [Fact]
    public async Task Tras_caer_a_mitad_de_un_lote_otro_host_termina_los_500_sin_perder_ni_duplicar()
    {
        // Arrange: un servidor sin trabajador ni barredor acepta todo y cae a mitad del primer lote.
        Guid[] ids, entregados;
        using (var caido = new FabricaApi(bd).WithWebHostBuilder(b => b.ConfigureTestServices(ConsumidoresDeCola.Quitar)))
        {
            (var primerLote, ids) = await AceptarQuinientosAsync(caido.CreateClient());
            entregados = await EntregarMitadSinMarcarAsync(caido, primerLote);
        }

        // Act
        var reloj = Stopwatch.StartNew();
        using var segundo = new FabricaApi(bd);
        _ = segundo.Server; // arranca el host: el barredor recorre los pendientes al iniciar
        var efectos = await EfectoProcesamiento.EsperarAsync(bd.CadenaSuperusuario, ids, TimeSpan.FromMinutes(2));
        reloj.Stop();

        // Assert: los 500 terminados; Procesado ⇔ tiene su reporte; lo ya entregado no se duplicó ni se descartó.
        Assert.Equal(500, efectos.Count);
        Assert.True(reloj.Elapsed < PrimerBarridoPeriodico, $"tardó {reloj.Elapsed}: no lo recogió el barrido al arrancar");
        Assert.All(efectos.Values, e => Assert.True(e.Estado is 1 or 2, $"{e.EventoId} siguió en {e.Estado}"));
        Assert.All(efectos.Values, e => Assert.Equal(e.Estado == 1, e.AnomaliaId is not null));
        Assert.All(entregados, id => Assert.Equal(1, efectos[id].Estado));
    }
}
