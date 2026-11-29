using System.Text.Json.Nodes;
using KillaUru.Integracion.Tests.Infraestructura;
using KillaUru.Integracion.Tests.Ingesta;

namespace KillaUru.Integracion.Tests.Anomalias;

/// <summary>
/// 005/T024 · FR-013, FR-014: de punta a punta con Anomalías REAL. Un lote entra por la API de Ingesta, el
/// trabajador lo entrega a Anomalías y cada fila termina Procesado (con su reporte en una anomalía) o Descartado
/// (con el motivo de la regla y sin reporte). <see cref="ProcesamientoTests"/> prueba Anomalías por sí solo.
/// </summary>
[Collection("Anomalias")]
public sealed class ProcesamientoDesdeIngestaTests(BaseDatosPrueba bd)
{
    private const short Procesado = 1;
    private const short Descartado = 2;
    private const short VelocidadImposible = 7;   // MotivoDescarte: lo decide Anomalías, no la recepción

    /// <summary>
    /// Tres eventos del mismo punto forman UNA anomalía; un cuarto del mismo vehículo, 30 s después y a ~11 km
    /// (≈ 1 300 km/h), pasa la recepción pero Anomalías lo descarta por velocidad imposible.
    /// </summary>
    [Fact]
    public async Task Un_lote_termina_en_una_anomalia_y_un_descarte_por_velocidad()
    {
        // Arrange
        using var api = new FabricaApi(bd);
        var lote = new LoteDePrueba();
        var juntos = lote.Eventos(3);
        var imposible = lote.Evento(Guid.CreateVersion7());
        imposible["longitud"] = (double)juntos[0]["longitud"]! - 0.1;
        imposible["detectadoUtc"] = ((DateTimeOffset)juntos[0]["detectadoUtc"]!).AddSeconds(30);
        JsonObject[] eventos = [.. juntos, imposible];

        // Act
        var respuesta = await EnvioLote.EnviarAsync(api.CreateClient(), lote.Peticion(LoteDePrueba.Cuerpo(eventos)));
        var efectos = await EfectoProcesamiento.EsperarAsync(bd.CadenaSuperusuario, respuesta.Aceptados);

        // Assert: los cuatro pasaron la recepción; Anomalías decide después.
        Assert.Equal(4, respuesta.Aceptados.Length);
        var unidos = juntos.Select(e => efectos[(Guid)e["eventoId"]!]).ToArray();
        Assert.All(unidos, e => Assert.Equal((Procesado, (short?)null), (e.Estado, e.Motivo)));
        var anomalia = Assert.Single(unidos.Select(e => e.AnomaliaId).Distinct());
        Assert.Equal(3, await EfectoProcesamiento.ReportesDeAsync(bd.CadenaSuperusuario, anomalia!.Value));
        Assert.Equal(new EfectoEvento((Guid)imposible["eventoId"]!, Descartado, VelocidadImposible, null),
            efectos[(Guid)imposible["eventoId"]!]);
    }

    /// <summary>La app reenvía el lote porque perdió el 200: todo sale duplicado y la anomalía no suma reportes.</summary>
    [Fact]
    public async Task Reenviar_un_lote_ya_procesado_no_suma_reportes()
    {
        // Arrange
        using var api = new FabricaApi(bd);
        var lote = new LoteDePrueba();
        var eventos = lote.Eventos(2);
        var primera = await EnvioLote.EnviarAsync(api.CreateClient(), lote.Peticion(LoteDePrueba.Cuerpo(eventos)));
        var anomalia = (await EfectoProcesamiento.EsperarAsync(bd.CadenaSuperusuario, primera.Aceptados)).Values.First().AnomaliaId!.Value;

        // Act
        var segunda = await EnvioLote.EnviarAsync(api.CreateClient(), lote.Peticion(LoteDePrueba.Cuerpo(eventos)));

        // Assert
        Assert.Empty(segunda.Aceptados);
        Assert.Equal(primera.Aceptados.Order(), segunda.Duplicados.Order());
        Assert.Equal(2, await EfectoProcesamiento.ReportesDeAsync(bd.CadenaSuperusuario, anomalia));
    }
}
