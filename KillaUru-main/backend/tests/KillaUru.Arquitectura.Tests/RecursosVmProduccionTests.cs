using System.Globalization;
using System.Text.RegularExpressions;

namespace KillaUru.Arquitectura.Tests;

/// <summary>
/// R-04 (actualizado 2026-11-28): la VM de producción es Oracle A1 con 1 OCPU y 6 GB. Oracle redujo su capa
/// gratuita en 2026 y el compose seguía pidiendo 4,5 CPU y ~14 GB (pensado para 4 OCPU / 24 GB): Docker rechaza
/// un <c>cpus</c> mayor que los núcleos de la máquina, así que el sistema ni siquiera habría arrancado.
/// El entorno local debe imitar esa VM para que k6 mida el techo real.
/// </summary>
public sealed class RecursosVmProduccionTests
{
    private const double NucleosVm = 1.0;
    private const double MemoriaVmGb = 6.0;
    private const double MargenSistemaGb = 1.0;   // Ubuntu, Docker y caché de disco del sistema

    private static readonly Regex Cpus = new(@"^\s+cpus:\s*""?(?<valor>[\d.]+)""?", RegexOptions.Multiline | RegexOptions.Compiled);
    private static readonly Regex Memoria = new(@"^\s+mem_limit:\s*(?<valor>\d+)(?<unidad>[gm])", RegexOptions.Multiline | RegexOptions.Compiled);
    private static readonly Regex Cpuset = new(@"^\s+cpuset:\s*""?(?<valor>[\d,-]+)""?", RegexOptions.Multiline | RegexOptions.Compiled);

    private static string Compose(string nombre) => File.ReadAllText(Path.Combine(Repositorio.Raiz, "deploy", nombre));

    [Fact]
    public void Ningun_servicio_de_produccion_pide_mas_nucleos_que_la_vm()
    {
        // Arrange
        var limites = Cpus.Matches(Compose("docker-compose.yml"))
            .Select(c => double.Parse(c.Groups["valor"].Value, CultureInfo.InvariantCulture)).ToList();

        // Act
        var excedidos = limites.Where(cpus => cpus > NucleosVm).ToList();

        // Assert — la primera aserción evita que una búsqueda vacía «pase» sin revisar nada
        Assert.NotEmpty(limites);
        Assert.True(excedidos.Count == 0, $"cpus > {NucleosVm}: {string.Join(", ", excedidos)}");
    }

    [Fact]
    public void La_memoria_de_produccion_cabe_en_la_vm_dejando_margen_al_sistema()
    {
        // Arrange
        var limitesGb = Memoria.Matches(Compose("docker-compose.yml"))
            .Select(m => double.Parse(m.Groups["valor"].Value, CultureInfo.InvariantCulture) / (m.Groups["unidad"].Value == "m" ? 1024 : 1))
            .ToList();

        // Act
        var totalGb = limitesGb.Sum();

        // Assert
        Assert.NotEmpty(limitesGb);
        Assert.True(totalGb <= MemoriaVmGb - MargenSistemaGb, $"Suma de mem_limit = {totalGb:0.##} GB; máximo {MemoriaVmGb - MargenSistemaGb} GB");
    }

    [Fact]
    public void El_entorno_local_comparte_un_solo_nucleo_entre_la_api_y_la_base_como_la_vm()
    {
        // Arrange: con cpus por separado (p. ej. 1,25 + 0,75) local tenía 2 núcleos y medía un techo falso.
        var nucleos = Cpuset.Matches(Compose("docker-compose.local.yml")).Select(c => c.Groups["valor"].Value).ToList();

        // Act
        var distintos = nucleos.Distinct().ToList();

        // Assert: API y PostgreSQL fijados al MISMO núcleo, y ese conjunto es de un solo núcleo.
        Assert.Equal(2, nucleos.Count);
        var unico = Assert.Single(distintos);
        Assert.Matches(@"^\d+$", unico);
    }
}
