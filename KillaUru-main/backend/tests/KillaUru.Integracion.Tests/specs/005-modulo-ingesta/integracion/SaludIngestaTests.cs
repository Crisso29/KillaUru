using System.Net;
using KillaUru.Integracion.Tests.Infraestructura;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Time.Testing;

namespace KillaUru.Integracion.Tests.Ingesta;

/// <summary>
/// 005/T032 · FR-021, RF-28; quickstart #14: `/health/ready` avisa cuando la cola de Ingesta se atrasa. Un evento
/// Recibido con más de 5 min (`AntiguedadMaximaColaMinutos`) lo pone en 503; con la cola al día responde 200.
/// La base es compartida y una fila vieja dañaría la salud de otras pruebas: en vez de sembrar una fila vieja se
/// siembra una nueva y se adelanta el RELOJ del servidor. Sin trabajador ni barredor, la fila sigue Recibido.
/// </summary>
public sealed class SaludIngestaTests(BaseDatosPrueba bd) : IAsyncDisposable
{
    private readonly Guid pendiente = Guid.CreateVersion7();
    private FabricaApi? api;

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private async Task<HttpResponseMessage> ListoConRelojEnAsync(TimeSpan adelanto)
    {
        await FilasRecibidasEnBd.SembrarAsync(bd.CadenaSuperusuario,
            new FilaSembrada(pendiente, Guid.CreateVersion7(), TimeProvider.System.GetUtcNow(), Guid.NewGuid()));
        var reloj = new FakeTimeProvider(TimeProvider.System.GetUtcNow() + adelanto);
        api = new FabricaApi(bd);
        var conReloj = api.WithWebHostBuilder(b => b.ConfigureTestServices(s =>
        {
            ConsumidoresDeCola.Quitar(s);
            s.AddSingleton<TimeProvider>(reloj);
        }));
        return await conReloj.CreateClient().GetAsync("/health/ready", Ct);
    }

    public async ValueTask DisposeAsync()
    {
        if (api is not null) await api.DisposeAsync(); // cierra también el host con el reloj adelantado
        await FilasRecibidasEnBd.BorrarAsync(bd.CadenaSuperusuario, [pendiente]);
    }

    [Fact]
    public async Task Un_Recibido_de_6_minutos_pone_ready_en_503()
    {
        // Act
        using var respuesta = await ListoConRelojEnAsync(TimeSpan.FromMinutes(6));

        // Assert: texto plano, sin la hora del pendiente ni datos internos (FR-018).
        Assert.Equal(HttpStatusCode.ServiceUnavailable, respuesta.StatusCode);
        Assert.Equal("Unhealthy", await respuesta.Content.ReadAsStringAsync(Ct));
    }

    [Fact]
    public async Task Con_la_cola_al_dia_ready_responde_200_aunque_haya_un_Recibido_de_4_minutos()
    {
        // Act
        using var respuesta = await ListoConRelojEnAsync(TimeSpan.FromMinutes(4));

        // Assert
        Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode);
        Assert.Equal("Healthy", await respuesta.Content.ReadAsStringAsync(Ct));
    }
}
