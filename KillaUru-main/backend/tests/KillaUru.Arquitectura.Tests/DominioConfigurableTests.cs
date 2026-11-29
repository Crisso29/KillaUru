using System.Text.RegularExpressions;

namespace KillaUru.Arquitectura.Tests;

/// <summary>
/// El dominio público cambia con el tiempo (demo en <c>killauru.app</c>, producción en <c>killauru.pe</c>; 2026-11-29):
/// todo lo que la API publica con el dominio sale de una sola variable, <c>KU_DOMINIO</c>, en el compose de producción.
/// Así pasar de un dominio a otro es cambiar una línea del <c>.env</c>, sin recompilar ni tocar código. Si una de estas
/// claves quedara fija, la API firmaría tokens con un emisor viejo o rechazaría al panel por CORS.
/// </summary>
public sealed class DominioConfigurableTests
{
    private static string Deploy(string nombre) => File.ReadAllText(Path.Combine(Repositorio.Raiz, "deploy", nombre));

    public static TheoryData<string> ClavesConDominio() => new(
        "Api__Jwt__Emisor",
        "Api__OrigenPanel",
        "Identidad__UrlBaseEnlaces",
        "Identidad__UrlPolitica",
        "Identidad__UrlTerminos",
        "Identidad__CorreoRemitente");

    [Theory]
    [MemberData(nameof(ClavesConDominio))]
    public void La_clave_de_produccion_toma_el_dominio_de_KU_DOMINIO(string clave)
    {
        // Arrange
        var compose = Deploy("docker-compose.yml");

        // Act
        var valor = Regex.Match(compose, $@"^\s+{clave}:\s*(?<valor>.+)$", RegexOptions.Multiline).Groups["valor"].Value;

        // Assert — por defecto, el dominio documentado de producción
        Assert.Contains("${KU_DOMINIO:-killauru.pe}", valor);
    }

    [Fact]
    public void El_ejemplo_de_env_documenta_KU_DOMINIO()
    {
        // Arrange y Act
        var ejemplo = Deploy(".env.example");

        // Assert
        Assert.Matches(new Regex(@"^KU_DOMINIO=killauru\.pe", RegexOptions.Multiline), ejemplo);
    }
}
