using System.Text;
using KillaUru.Mapa.Domain;
using NSubstitute;
using static KillaUru.Mapa.Tests.Infrastructure.EscenarioFuenteCeldas;

namespace KillaUru.Mapa.Tests.Infrastructure;

/// <summary>
/// 006/T034 (mapa en frío, 2026-11-28): al arrancar, la caché está vacía y antes se hacía UNA consulta por celda
/// (cientos por petición, ~0,7 s). Ahora las celdas que faltan se piden juntas en UNA consulta.
/// </summary>
public sealed class FuenteCeldasCacheadaTests
{
    private static string Texto(byte[] bytes) => Encoding.UTF8.GetString(bytes);

    [Fact]
    public async Task En_frio_pide_todas_las_celdas_en_una_sola_consulta()
    {
        // Arrange
        using var escenario = new EscenarioFuenteCeldas();

        // Act
        await escenario.Fuente.ObtenerAsync([CeldaA, CeldaB, CeldaVacia], Alcance.Registrado, CancellationToken.None);

        // Assert
        var consulta = Assert.Single(escenario.Consultas());
        Assert.Equal([CeldaA, CeldaB, CeldaVacia], consulta);
    }

    [Fact]
    public async Task Devuelve_cada_celda_en_el_orden_pedido_y_la_vacia_sin_contenido()
    {
        // Arrange
        using var escenario = new EscenarioFuenteCeldas();

        // Act
        var bytes = await escenario.Fuente.ObtenerAsync([CeldaB, CeldaVacia, CeldaA], Alcance.Registrado, CancellationToken.None);

        // Assert: B trae sus 2 anomalías, la vacía nada y A la suya; nunca se mezclan entre celdas.
        Assert.Equal(3, bytes.Count);
        Assert.Equal(2, Texto(bytes[0]).Split("\"Feature\"").Length - 1);
        Assert.Empty(bytes[1]);
        Assert.Equal(1, Texto(bytes[2]).Split("\"Feature\"").Length - 1);
    }

    [Fact]
    public async Task Anonimo_no_recibe_lo_que_esta_fuera_de_la_zona_demo()
    {
        // Arrange
        using var escenario = new EscenarioFuenteCeldas();

        // Act
        var anonimo = await escenario.Fuente.ObtenerAsync([CeldaB], Alcance.Anonimo, CancellationToken.None);
        var registrado = await escenario.Fuente.ObtenerAsync([CeldaB], Alcance.Registrado, CancellationToken.None);

        // Assert (FR-004): de las 2 anomalías de B, el anónimo solo ve la que está dentro.
        Assert.Equal(1, Texto(anonimo[0]).Split("\"Feature\"").Length - 1);
        Assert.Equal(2, Texto(registrado[0]).Split("\"Feature\"").Length - 1);
    }

    [Fact]
    public async Task Con_la_cache_llena_no_vuelve_a_consultar()
    {
        // Arrange
        using var escenario = new EscenarioFuenteCeldas();
        var primera = await escenario.Fuente.ObtenerAsync([CeldaA, CeldaVacia], Alcance.Registrado, CancellationToken.None);

        // Act
        var segunda = await escenario.Fuente.ObtenerAsync([CeldaA, CeldaVacia], Alcance.Registrado, CancellationToken.None);

        // Assert: también la celda vacía queda guardada (no se reconsulta en cada petición).
        Assert.Single(escenario.Consultas());
        Assert.Equal(Texto(primera[0]), Texto(segunda[0]));
        Assert.Empty(segunda[1]);
    }

    [Fact]
    public async Task Solo_consulta_las_celdas_que_faltan()
    {
        // Arrange
        using var escenario = new EscenarioFuenteCeldas();
        await escenario.Fuente.ObtenerAsync([CeldaA], Alcance.Registrado, CancellationToken.None);

        // Act
        await escenario.Fuente.ObtenerAsync([CeldaA, CeldaB], Alcance.Registrado, CancellationToken.None);

        // Assert
        Assert.Equal([CeldaB], escenario.Consultas()[1]);
    }

    [Fact]
    public async Task Celda_invalidada_se_vuelve_a_consultar()
    {
        // Arrange
        using var escenario = new EscenarioFuenteCeldas();
        await escenario.Fuente.ObtenerAsync([CeldaA, CeldaB], Alcance.Registrado, CancellationToken.None);

        // Act: llega un AnomaliaCambiada para A (lo que hace InvalidarCeldasMapa).
        await escenario.Fuente.InvalidarCeldaAsync(CeldaA, CancellationToken.None);
        await escenario.Fuente.ObtenerAsync([CeldaA, CeldaB], Alcance.Registrado, CancellationToken.None);

        // Assert
        Assert.Equal([CeldaA], escenario.Consultas()[1]);
    }

    [Fact]
    public async Task Si_la_celda_cambia_mientras_se_lee_no_se_guarda_la_version_vieja()
    {
        // Arrange: un reporte cambia A justo mientras se leía de la base (versión sube e invalida a mitad).
        using var escenario = new EscenarioFuenteCeldas();
        var cambiar = true;
        escenario.Anomalias.When(a => a.ActivasPorCeldasAsync(Arg.Any<IReadOnlyCollection<long>>(), Arg.Any<CancellationToken>()))
            .Do(_ => { if (cambiar) escenario.Versiones.Incrementar(CeldaA); cambiar = false; });
        await escenario.Fuente.ObtenerAsync([CeldaA, CeldaB], Alcance.Registrado, CancellationToken.None);

        // Act
        await escenario.Fuente.ObtenerAsync([CeldaA, CeldaB], Alcance.Registrado, CancellationToken.None);

        // Assert: A no quedó guardada (podía ser la versión de antes del cambio); B sí.
        Assert.Equal([CeldaA], escenario.Consultas()[1]);
    }

    [Fact]
    public async Task Sin_celdas_no_consulta()
    {
        // Arrange
        using var escenario = new EscenarioFuenteCeldas();

        // Act
        var bytes = await escenario.Fuente.ObtenerAsync([], Alcance.Registrado, CancellationToken.None);

        // Assert
        Assert.Empty(bytes);
        Assert.Empty(escenario.Consultas());
    }
}
