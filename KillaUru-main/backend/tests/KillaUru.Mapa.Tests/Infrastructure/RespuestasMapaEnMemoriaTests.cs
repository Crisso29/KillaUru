using KillaUru.Mapa.Application;
using KillaUru.Mapa.Infrastructure;
using Microsoft.Extensions.Options;

namespace KillaUru.Mapa.Tests.Infrastructure;

/// <summary>
/// Cuerpos del mapa guardados por ETag (006/T034). Con muchos reportes por segundo el ETag cambia a menudo y cada
/// versión deja un cuerpo de ~300 KB: sin tope, la memoria crecería hasta tumbar la API (2 GB en la VM de 1 núcleo).
/// </summary>
public sealed class RespuestasMapaEnMemoriaTests
{
    private static RespuestasMapaEnMemoria Crear(int topeMb = 1) => new(Options.Create(new MapaOptions
    {
        PoligonoDemo = [[0, 0], [1, 0], [1, 1], [0, 0]],
        TamanoRespuestasMb = topeMb,
        MaxAgeBordeSegundos = 60,
    }));

    [Fact]
    public async Task Mismo_ETag_devuelve_el_cuerpo_guardado_sin_volver_a_armarlo()
    {
        // Arrange
        using var respuestas = Crear();
        var armados = 0;
        Task<byte[]> Armar() { armados++; return Task.FromResult(new byte[100]); }

        // Act
        var primero = await respuestas.ObtenerOArmarAsync("\"A\"", Armar);
        var segundo = await respuestas.ObtenerOArmarAsync("\"A\"", Armar);

        // Assert
        Assert.Same(primero, segundo);
        Assert.Equal(1, armados);
    }

    [Fact]
    public async Task Otro_ETag_arma_un_cuerpo_nuevo()
    {
        // Arrange
        using var respuestas = Crear();
        await respuestas.ObtenerOArmarAsync("\"A\"", () => Task.FromResult(new byte[] { 1 }));

        // Act
        var cuerpo = await respuestas.ObtenerOArmarAsync("\"B\"", () => Task.FromResult(new byte[] { 2 }));

        // Assert
        Assert.Equal([2], cuerpo);
    }

    [Fact]
    public async Task Cuerpo_mayor_que_el_tope_se_entrega_pero_no_se_guarda()
    {
        // Arrange: tope de 1 MB y un cuerpo de 2 MB.
        using var respuestas = Crear(topeMb: 1);
        var armados = 0;
        Task<byte[]> Armar() { armados++; return Task.FromResult(new byte[2 * 1024 * 1024]); }

        // Act
        var cuerpo = await respuestas.ObtenerOArmarAsync("\"A\"", Armar);
        await respuestas.ObtenerOArmarAsync("\"A\"", Armar);

        // Assert: el usuario recibe su mapa igual; solo no se guarda para no pasar el tope de memoria.
        Assert.Equal(2 * 1024 * 1024, cuerpo.Length);
        Assert.Equal(2, armados);
    }

    [Fact]
    public async Task Pedidos_simultaneos_del_mismo_ETag_lo_arman_una_sola_vez()
    {
        // Arrange (006/T018, quickstart 11): 300 conductores abren el mapa a la vez con la caché fría.
        using var respuestas = Crear();
        var armados = 0;
        var listo = new TaskCompletionSource<byte[]>(TaskCreationOptions.RunContinuationsAsynchronously);
        Task<byte[]> Armar() { Interlocked.Increment(ref armados); return listo.Task; }

        // Act: todos esperan mientras el primero arma; después llega el cuerpo.
        var pedidos = Enumerable.Range(0, 50).Select(_ => respuestas.ObtenerOArmarAsync("\"A\"", Armar)).ToArray();
        listo.SetResult(new byte[100]);
        var cuerpos = await Task.WhenAll(pedidos);

        // Assert
        Assert.Equal(1, armados);
        Assert.All(cuerpos, c => Assert.Same(cuerpos[0], c));
    }

    [Fact]
    public async Task Si_armar_falla_el_siguiente_pedido_lo_intenta_de_nuevo()
    {
        // Arrange: un error de la base no debe quedar «pegado» a ese ETag.
        using var respuestas = Crear();
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            respuestas.ObtenerOArmarAsync("\"A\"", () => Task.FromException<byte[]>(new InvalidOperationException())));

        // Act
        var cuerpo = await respuestas.ObtenerOArmarAsync("\"A\"", () => Task.FromResult(new byte[] { 7 }));

        // Assert
        Assert.Equal([7], cuerpo);
    }

    [Fact]
    public async Task Si_quien_armaba_cancela_los_que_esperaban_arman_por_su_cuenta()
    {
        // Arrange: el primer conductor cerró la app a mitad de la consulta.
        using var respuestas = Crear();
        var primero = new TaskCompletionSource<byte[]>(TaskCreationOptions.RunContinuationsAsynchronously);
        var esperando = respuestas.ObtenerOArmarAsync("\"A\"", () => primero.Task);
        var segundo = respuestas.ObtenerOArmarAsync("\"A\"", () => Task.FromResult(new byte[] { 2 }));

        // Act
        primero.SetCanceled(TestContext.Current.CancellationToken);

        // Assert: el que se fue ve su cancelación; el otro recibe su mapa.
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => esperando);
        Assert.Equal([2], await segundo);
    }
}
