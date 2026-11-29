using KillaUru.Anomalias.Domain;
using KillaUru.Ingesta.Application;
using KillaUru.Integracion.Tests.Infraestructura;
using Microsoft.Extensions.Configuration;

namespace KillaUru.Integracion.Tests.Ingesta;

/// <summary>
/// 005/T003 · plan (Complexity Tracking), D3: `PurgaSeudonimoHoras` está repetido en `IngestaOptions` y en
/// `AnomaliasOptions` porque un módulo nunca lee la sección de otro. Si un día difieren, el seudónimo sobrevive más
/// en un módulo que en el otro (privacidad, constitución V). Se compara el valor EFECTIVO de cada entorno:
/// `appsettings.json` más el archivo del entorno, que puede reemplazar cualquiera de los dos.
/// </summary>
public sealed class ConfiguracionTests
{
    public static TheoryData<string> Entornos() => new("Production", "Development", "Pruebas");

    private static IConfiguration ConfiguracionDe(string entorno) =>
        new ConfigurationBuilder()
            .SetBasePath(Path.Combine(Rutas.Backend, "src", "KillaUru.Api"))
            .AddJsonFile("appsettings.json", optional: false)
            .AddJsonFile($"appsettings.{entorno}.json", optional: true)
            .Build();

    [Theory]
    [MemberData(nameof(Entornos))]
    public void Ingesta_y_Anomalias_purgan_el_seudonimo_a_las_mismas_horas(string entorno)
    {
        // Arrange
        var configuracion = ConfiguracionDe(entorno);

        // Act: la misma vinculación que hace cada módulo (`IngestaModule`, `AnomaliasModule`).
        var ingesta = configuracion.GetSection("Ingesta").Get<IngestaOptions>()!;
        var anomalias = configuracion.GetSection("Anomalias").Get<AnomaliasOptions>()!;

        // Assert
        Assert.Equal(anomalias.PurgaSeudonimoHoras, ingesta.PurgaSeudonimoHoras);
    }
}
