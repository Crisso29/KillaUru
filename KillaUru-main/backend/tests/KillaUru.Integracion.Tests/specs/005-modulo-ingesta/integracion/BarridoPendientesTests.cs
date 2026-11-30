using KillaUru.Ingesta.Infrastructure;
using KillaUru.Integracion.Tests.Infraestructura;
using Microsoft.EntityFrameworkCore;

namespace KillaUru.Integracion.Tests.Ingesta;

/// <summary>
/// 005/T020 · FR-016; R-011: `BarridoPendientesPostgres` contra PostgreSQL real. El barredor recupera los lotes
/// que quedaron Recibido (avisos perdidos, reinicio) de a páginas, en orden de `lote_id`, con el lote nulo al final.
/// Los lotes de la prueba empiezan con `ffffffff-…`: en el orden de PostgreSQL quedan después de todos los demás de
/// la base compartida, así la página es predecible. El más antiguo pendiente se prueba con la salud (T032).
/// Va en la colección sin paralelismo: si otra prueba arranca la API a la vez, su barredor procesa los lotes
/// sembrados aquí y alguno desaparece de la lista (falló así en CI, 2026-11-30).
/// </summary>
[Collection("Anomalias")]
public sealed class BarridoPendientesTests(BaseDatosPrueba bd) : IAsyncDisposable
{
    private static readonly Guid Antes = Guid.Parse("ffffffff-ffff-ffff-ffff-fffffffff000");
    private static readonly Guid L1 = Guid.Parse("ffffffff-ffff-ffff-ffff-fffffffff001");
    private static readonly Guid L2 = Guid.Parse("ffffffff-ffff-ffff-ffff-fffffffff002");
    private static readonly Guid Procesado = Guid.Parse("ffffffff-ffff-ffff-ffff-fffffffff003");
    private static readonly Guid L3 = Guid.Parse("ffffffff-ffff-ffff-ffff-fffffffff004");
    private readonly ContadorComandos contador = new();
    private readonly List<Guid> usados = [];

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private BarridoPendientesPostgres Barrido() => new(new IngestaDbContext(new DbContextOptionsBuilder<IngestaDbContext>()
        .UseNpgsql(bd.CadenaApp).AddInterceptors(contador).Options));

    private static FilaSembrada Fila(Guid lote, short estado = 0) =>
        new(Guid.CreateVersion7(), lote, TimeProvider.System.GetUtcNow(), Guid.NewGuid(), estado);

    private async Task SembrarLotesAsync()
    {
        FilaSembrada[] filas = [Fila(L1), Fila(L1), Fila(L2), Fila(Procesado, estado: 1), Fila(L3)];
        usados.AddRange(filas.Select(f => f.EventoId));
        await FilasRecibidasEnBd.SembrarAsync(bd.CadenaSuperusuario, filas);
    }

    public async ValueTask DisposeAsync() => await FilasRecibidasEnBd.BorrarAsync(bd.CadenaSuperusuario, usados);

    [Fact]
    public async Task Devuelve_cada_lote_con_Recibido_una_vez_en_orden_y_sin_los_procesados()
    {
        // Arrange
        await SembrarLotesAsync();

        // Act
        var lotes = await Barrido().LotesPendientesAsync(Antes, maximo: 10, Ct);

        // Assert: después de los de la prueba solo puede venir el lote nulo (otras pruebas lo dejan).
        Assert.Equal([L1, L2, L3], lotes.Take(3));
        Assert.All(lotes.Skip(3), l => Assert.Null(l));
    }

    [Fact]
    public async Task Pagina_desde_el_ultimo_lote_visto_y_respeta_el_maximo()
    {
        // Arrange
        await SembrarLotesAsync();

        // Act
        var primera = await Barrido().LotesPendientesAsync(Antes, maximo: 2, Ct);
        var siguiente = await Barrido().LotesPendientesAsync(primera[^1], maximo: 1, Ct);

        // Assert
        Assert.Equal([L1, L2], primera);
        Assert.Equal([L3], siguiente);
    }

    [Fact]
    public async Task El_barrido_usa_el_indice_ix_recibido_lote()
    {
        // Act
        await Barrido().LotesPendientesAsync(Antes, maximo: 10, Ct);
        var plan = await PlanDeConsulta.DeAsync(bd.CadenaSuperusuario, Assert.Single(contador.Enviados));

        // Assert
        Assert.Contains("ix_recibido_lote", plan, StringComparison.Ordinal);
    }
}
