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
}
