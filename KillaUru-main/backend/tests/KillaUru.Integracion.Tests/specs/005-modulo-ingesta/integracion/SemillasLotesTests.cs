using KillaUru.Anomalias.Application.Procesamiento;
using KillaUru.Integracion.Tests.Infraestructura;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;

namespace KillaUru.Integracion.Tests.Ingesta;

/// <summary>
/// 005/T004 · D2, D3: los lotes de ejemplo que usa el quickstart (§3) dicen la verdad. Se envían a la API real con
/// la polilínea real de la PE-28A (no la vía sintética de las otras pruebas): el de 50 buenos entra entero y el de
/// errores da exactamente los rechazos que anota `lote-con-errores.esperado.json`.
/// </summary>
public sealed class SemillasLotesTests(BaseDatosPrueba bd)
{
    private static HttpClient ClienteConCorredorReal(FabricaApi api) =>
        api.WithWebHostBuilder(b => b.ConfigureTestServices(s =>
        {
            var corredor = new EstadoCorredor();
            corredor.Cargar(SemillaLote.CorredorReal());
            s.AddSingleton(corredor);
        })).CreateClient();

    private static HttpRequestMessage Peticion(string archivo, string seudonimo)
    {
        var peticion = Peticiones.Post(LoteDePrueba.Ruta, seudonimo: seudonimo);
        peticion.Content = SemillaLote.ParaHoy(SemillaLote.Leer(archivo));
        return peticion;
    }

    [Theory]
    [InlineData("lote-50-buenos.json")]
    [InlineData("lote-con-errores.json")]
    public void Sin_loteId_y_con_un_solo_seudonimo_en_la_cabecera_del_archivo(string archivo)
    {
        // Arrange
        var lote = SemillaLote.Leer(archivo);

        // Act
        var seudonimos = SemillaLote.Eventos(lote).Select(e => (string)e!["seudonimo"]!).Distinct().ToArray();

        // Assert: el de errores tiene a propósito UN evento con otro seudónimo (índice 38).
        Assert.Null(lote["loteId"]);
        Assert.Equal(50, SemillaLote.Eventos(lote).Count);
        Assert.Equal(archivo == "lote-50-buenos.json" ? 1 : 2, seudonimos.Length);
    }

    [Fact]
    public async Task El_lote_de_50_buenos_se_acepta_entero()
    {
        // Arrange
        using var api = new FabricaApi(bd);
        var seudonimo = (string)SemillaLote.Eventos(SemillaLote.Leer("lote-50-buenos.json"))[0]!["seudonimo"]!;

        // Act
        var respuesta = await EnvioLote.EnviarAsync(ClienteConCorredorReal(api), Peticion("lote-50-buenos.json", seudonimo));

        // Assert
        Assert.Equal(50, respuesta.Aceptados.Length);
        Assert.Empty(respuesta.Rechazados);
        Assert.Empty(respuesta.Duplicados);
    }

    [Fact]
    public async Task El_lote_con_errores_da_los_rechazos_que_anota_su_archivo_esperado()
    {
        // Arrange
        using var api = new FabricaApi(bd);
        var esperado = SemillaLote.Leer("lote-con-errores.esperado.json");
        var rechazos = esperado["rechazados"]!.AsArray().Select(r => ((int)r!["indice"]!, (string)r["motivo"]!));

        // Act
        var respuesta = await EnvioLote.EnviarAsync(ClienteConCorredorReal(api), Peticion("lote-con-errores.json", (string)esperado["seudonimo"]!));

        // Assert
        Assert.Equal(rechazos, respuesta.Rechazados.Select(r => (r.Indice, r.Motivo)).OrderBy(r => r.Indice));
        Assert.Equal((int)esperado["aceptados"]!, respuesta.Aceptados.Length);
        Assert.Equal((int)esperado["duplicados"]!, respuesta.Duplicados.Length);
    }
}
