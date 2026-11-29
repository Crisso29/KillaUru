using KillaUru.Ingesta.Application.Procesamiento;
using KillaUru.Ingesta.Domain;
using KillaUru.Ingesta.Infrastructure;
using KillaUru.Integracion.Tests.Infraestructura;
using Microsoft.EntityFrameworkCore;

namespace KillaUru.Integracion.Tests.Ingesta;

/// <summary>
/// <c>PendientesRepositorio.MarcarLoteAsync</c> contra PostgreSQL real (005 · FR-013, FR-014, FR-026; R-015; DT-01).
/// Marcar solo ANOTA la decisión que ya tomaron las reglas (confidence ≥ 0,75, vía, velocidad…): pone estado y motivo.
/// Estas pruebas fijan ese contrato antes de cambiar cómo se envía a la base (F4, 2026-11-28): deben pasar igual
/// con los 50 UPDATE de hoy y con la instrucción única.
/// </summary>
public sealed class MarcarLoteRepositorioTests(BaseDatosPrueba bd) : IAsyncDisposable
{
    private const short MotivoConfidenceBajo = 2;   // Anomalias.Contracts.MotivoDescarte.ConfidenceBajo

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private readonly List<Guid> sembrados = [];

    /// <summary>Filas Recibido de un lote nuevo; se borran al final (una olvidada pone en 503 /health/ready).</summary>
    private async Task<Guid[]> SembrarAsync(int cantidad)
    {
        var ids = await FilasPendientesEnBd.SembrarAsync(bd.CadenaSuperusuario, Guid.CreateVersion7(), cantidad);
        sembrados.AddRange(ids);
        return ids;
    }

    public async ValueTask DisposeAsync() => await FilasRecibidasEnBd.BorrarAsync(bd.CadenaSuperusuario, sembrados);

    private PendientesRepositorio Repositorio() =>
        new(new IngestaDbContext(new DbContextOptionsBuilder<IngestaDbContext>().UseNpgsql(bd.CadenaApp).Options));

    [Fact]
    public async Task Cada_evento_recibe_exactamente_su_estado_y_motivo()
    {
        // Arrange
        var ids = await SembrarAsync(3);
        MarcaEvento[] marcas =
        [
            new(ids[0], EstadoRecepcion.Procesado, null),
            new(ids[1], EstadoRecepcion.Descartado, MotivoConfidenceBajo),
            new(ids[2], EstadoRecepcion.Procesado, null),
        ];

        // Act
        await Repositorio().MarcarLoteAsync(marcas, Ct);

        // Assert
        var fotos = await FilasPendientesEnBd.FotoAsync(bd.CadenaSuperusuario, ids);
        Assert.Equal(new FotoFila(1, null, fotos[ids[0]].DatosDelSensor), fotos[ids[0]]);
        Assert.Equal(new FotoFila(2, MotivoConfidenceBajo, fotos[ids[1]].DatosDelSensor), fotos[ids[1]]);
        Assert.Equal(new FotoFila(1, null, fotos[ids[2]].DatosDelSensor), fotos[ids[2]]);
    }

    [Fact]
    public async Task Los_datos_del_sensor_quedan_identicos()
    {
        // Arrange
        var ids = await SembrarAsync(50);
        var antes = await FilasPendientesEnBd.FotoAsync(bd.CadenaSuperusuario, ids);
        var marcas = ids.Select((id, i) => new MarcaEvento(id,
            i % 2 == 0 ? EstadoRecepcion.Procesado : EstadoRecepcion.Descartado,
            i % 2 == 0 ? null : MotivoConfidenceBajo)).ToArray();

        // Act
        await Repositorio().MarcarLoteAsync(marcas, Ct);

        // Assert: posición, severidad, confidence, fechas, lote y seudónimo, byte a byte.
        var despues = await FilasPendientesEnBd.FotoAsync(bd.CadenaSuperusuario, ids);
        Assert.All(ids, id => Assert.Equal(antes[id].DatosDelSensor, despues[id].DatosDelSensor));
    }

    [Fact]
    public async Task Evento_que_fallo_y_no_esta_en_la_lista_sigue_recibido_para_el_barredor()
    {
        // Arrange: R-015 — si Anomalías lanzó una excepción, el evento no trae marca.
        var ids = await SembrarAsync(2);

        // Act
        await Repositorio().MarcarLoteAsync([new(ids[0], EstadoRecepcion.Procesado, null)], Ct);

        // Assert
        var fotos = await FilasPendientesEnBd.FotoAsync(bd.CadenaSuperusuario, ids);
        Assert.Equal(1, fotos[ids[0]].Estado);
        Assert.Equal(0, fotos[ids[1]].Estado);
    }

    [Fact]
    public async Task Un_eventoId_inexistente_no_crea_filas_ni_toca_otros_lotes()
    {
        // Arrange: otro lote del mismo momento, y un id que nunca se recibió.
        var otroLote = await SembrarAsync(2);
        var inexistente = Guid.CreateVersion7();

        // Act
        await Repositorio().MarcarLoteAsync([new(inexistente, EstadoRecepcion.Procesado, null)], Ct);

        // Assert
        var fotos = await FilasPendientesEnBd.FotoAsync(bd.CadenaSuperusuario, [.. otroLote, inexistente]);
        Assert.False(fotos.ContainsKey(inexistente));
        Assert.All(otroLote, id => Assert.Equal(0, fotos[id].Estado));
    }

    [Fact]
    public async Task Lista_vacia_no_cambia_nada()
    {
        // Arrange
        var ids = await SembrarAsync(2);

        // Act
        await Repositorio().MarcarLoteAsync([], Ct);

        // Assert
        var fotos = await FilasPendientesEnBd.FotoAsync(bd.CadenaSuperusuario, ids);
        Assert.All(ids, id => Assert.Equal(0, fotos[id].Estado));
    }
}
