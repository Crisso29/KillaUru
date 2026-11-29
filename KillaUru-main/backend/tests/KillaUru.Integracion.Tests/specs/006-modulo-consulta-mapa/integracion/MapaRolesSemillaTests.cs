using System.Text.RegularExpressions;
using KillaUru.Anomalias.Application.Procesamiento;
using KillaUru.Integracion.Tests.Anomalias;
using KillaUru.Integracion.Tests.Infraestructura;
using KillaUru.Integracion.Tests.Ingesta;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;

namespace KillaUru.Integracion.Tests.Mapa;

/// <summary>
/// 006/T003: la semilla `db/semillas/mapa-roles.sql` (la del quickstart de 006) dice la verdad. Se aplica a la base
/// y se pide el mapa con la polilínea REAL y el polígono demo REAL de `appsettings.json`: el anónimo ve solo
/// «dentro»; el conductor, las tres Activa; el administrador, además, una anomalía por cada estado no Activo.
/// </summary>
[Collection("Anomalias")]
public sealed partial class MapaRolesSemillaTests(BaseDatosPrueba bd) : IAsyncLifetime
{
    private const string BboxCorredor = "?bbox=-76.20,-14.10,-74.10,-13.05"; // el del quickstart §3
    private static readonly string Semilla = File.ReadAllText(Path.Combine(Rutas.Backend, "db", "semillas", "mapa-roles.sql"));
    private static readonly Dictionary<string, Guid> Ids = FilaDeSemilla().Matches(Semilla)
        .ToDictionary(m => m.Groups["nombre"].Value, m => Guid.Parse(m.Groups["id"].Value));

    private readonly EscenarioAnomalias escenario = new(bd, s =>
    {
        var corredor = new EstadoCorredor();
        corredor.Cargar(SemillaLote.CorredorReal());
        s.AddSingleton(corredor);
    });

    [GeneratedRegex(@"^\('(?<id>[0-9a-f-]{36})'.*-- (?<nombre>\w+)\r?$", RegexOptions.Multiline)]
    private static partial Regex FilaDeSemilla();

    private static Guid[] De(params string[] nombres) => [.. nombres.Select(n => Ids[n])];

    private async Task EjecutarAsync(string sql)
    {
        await using var conexion = new NpgsqlConnection(bd.CadenaSuperusuario);
        await conexion.OpenAsync(TestContext.Current.CancellationToken);
        await using var comando = new NpgsqlCommand(sql, conexion);
        await comando.ExecuteNonQueryAsync(TestContext.Current.CancellationToken);
    }

    public async ValueTask InitializeAsync() => await EjecutarAsync(Semilla);

    public async ValueTask DisposeAsync()
    {
        await EjecutarAsync($"DELETE FROM anomalias.anomalia WHERE id IN ({string.Join(',', Ids.Values.Select(id => $"'{id}'"))})");
        escenario.Dispose();
    }

    [Fact]
    public void La_semilla_tiene_los_4_grupos_del_quickstart()
    {
        // Assert: dentro, borde, fuera y una por cada estado que no es Activa.
        Assert.Equal(["borde", "dentro", "descartada", "expirada", "fuera", "pendienteconfirmacion", "reparada"],
            Ids.Keys.Order(StringComparer.Ordinal));
    }

    [Fact]
    public async Task El_anonimo_ve_solo_la_del_tramo_demo()
    {
        // Act
        var respuesta = await RespuestaMapa.PedirAsync(escenario.Api.CreateClient(), BboxCorredor);

        // Assert: la de borde comparte celda con el demo, pero su punto queda fuera del polígono.
        Assert.Equal(De("dentro"), respuesta.Ids.Intersect(Ids.Values));
    }

    [Fact]
    public async Task El_conductor_ve_las_tres_Activa_del_corredor()
    {
        // Act
        var respuesta = await RespuestaMapa.PedirAsync(escenario.ClienteComo("ConductorRegistrado"), BboxCorredor);

        // Assert
        Assert.Equal(De("borde", "dentro", "fuera").Order(), respuesta.Ids.Intersect(Ids.Values).Order());
    }

    [Fact]
    public async Task El_administrador_ve_tambien_una_por_cada_estado_no_Activo()
    {
        // Act
        var respuesta = await RespuestaMapa.PedirAsync(escenario.ClienteComo("Administrador"), BboxCorredor);

        // Assert
        Assert.Equal(Ids.Values.Order(), respuesta.Ids.Intersect(Ids.Values).Order());
    }
}
