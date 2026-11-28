using KillaUru.Mapa;
using KillaUru.Mapa.Application;
using KillaUru.Mapa.Domain;
using KillaUru.Shared.Domain;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace KillaUru.Mapa.Tests.Application;

/// <summary>
/// La clasificación de las celdas del corredor frente al polígono demo se calcula UNA vez por corredor.
/// Antes vivía dentro de CorredorMapa (Scoped) y se recalculaba en cada consulta: con miles de celdas
/// costaba ~5 ms de CPU por petición y la API se saturaba en 115 consultas/s (k6, 2026-11-28).
/// </summary>
public sealed class ClasificacionDemoTests
{
    // Polígono pequeño alrededor de (-13.35, -74.45): la celda de ese punto queda dentro o en el borde,
    // y una celda en Lima (-12.05, -77.04) queda fuera.
    private static readonly ZonaDemo Zona = new(new PoligonoGeo(
        [[-74.50, -13.40], [-74.40, -13.40], [-74.40, -13.30], [-74.50, -13.30], [-74.50, -13.40]]));

    private static readonly long CeldaDemo = Celda.De(Coordenada.Crear(-13.35, -74.45)!.Value).Id;
    private static readonly long CeldaLima = Celda.De(Coordenada.Crear(-12.05, -77.04)!.Value).Id;

    [Fact]
    public void Mismo_corredor_devuelve_la_misma_clasificacion_sin_recalcular()
    {
        // Arrange
        var clasificacion = new ClasificacionDemo(Zona);
        IReadOnlySet<long> celdas = new HashSet<long> { CeldaDemo, CeldaLima };

        // Act
        var primera = clasificacion.De(celdas);
        var segunda = clasificacion.De(celdas);

        // Assert: misma instancia = no se volvió a recorrer el polígono.
        Assert.Same(primera, segunda);
    }

    [Fact]
    public void Corredor_recargado_se_vuelve_a_clasificar()
    {
        // Arrange: EstadoCorredor publica un conjunto NUEVO cuando se recarga la polilínea.
        var clasificacion = new ClasificacionDemo(Zona);
        var primera = clasificacion.De(new HashSet<long> { CeldaLima });

        // Act
        var segunda = clasificacion.De(new HashSet<long> { CeldaDemo, CeldaLima });

        // Assert
        Assert.NotSame(primera, segunda);
        Assert.Equal(2, segunda.Count);
    }

    [Fact]
    public void Clasifica_cada_celda_segun_el_poligono_demo()
    {
        // Arrange
        var clasificacion = new ClasificacionDemo(Zona);

        // Act
        var clases = clasificacion.De(new HashSet<long> { CeldaDemo, CeldaLima });

        // Assert
        Assert.NotEqual(ClaseCelda.Fuera, clases[CeldaDemo]);
        Assert.Equal(ClaseCelda.Fuera, clases[CeldaLima]);
    }

    [Fact]
    public void El_modulo_la_registra_como_singleton_para_que_sobreviva_entre_peticiones()
    {
        // Arrange
        var servicios = new ServiceCollection();

        // Act
        servicios.AddMapaModule(new ConfigurationBuilder().Build());

        // Assert: si fuera Scoped volvería el costo por petición que se midió con k6.
        var registro = Assert.Single(servicios, d => d.ServiceType == typeof(ClasificacionDemo));
        Assert.Equal(ServiceLifetime.Singleton, registro.Lifetime);
    }
}
