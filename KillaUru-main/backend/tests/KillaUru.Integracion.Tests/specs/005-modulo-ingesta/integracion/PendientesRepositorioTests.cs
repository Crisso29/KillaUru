using KillaUru.Ingesta.Infrastructure;
using KillaUru.Integracion.Tests.Infraestructura;
using Microsoft.EntityFrameworkCore;

namespace KillaUru.Integracion.Tests.Ingesta;

/// <summary>
/// 005/T020 · FR-013, FR-016; R-007, R-011: `PendientesRepositorio` contra PostgreSQL real. El trabajador carga
/// los Recibido de UN lote por el índice parcial `ix_recibido_lote` (también los de lote nulo, tras la purga de
/// 72 h): sin él, cada aviso recorrería una tabla de 1,5 millones de filas. `MarcarLoteAsync` (DT-01) está en
/// <see cref="MarcarLoteRepositorioTests"/>.
/// </summary>
public sealed class PendientesRepositorioTests(BaseDatosPrueba bd) : IAsyncDisposable
{
    private static readonly DateTimeOffset Hora = new(2026, 11, 29, 10, 0, 0, TimeSpan.Zero);
    private readonly ContadorComandos contador = new();
    private readonly List<Guid> usados = [];

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private PendientesRepositorio Repositorio() => new(new IngestaDbContext(new DbContextOptionsBuilder<IngestaDbContext>()
        .UseNpgsql(bd.CadenaApp).AddInterceptors(contador).Options));

    private async Task SembrarAsync(params FilaSembrada[] filas)
    {
        usados.AddRange(filas.Select(f => f.EventoId));
        await FilasRecibidasEnBd.SembrarAsync(bd.CadenaSuperusuario, filas);
    }

    public async ValueTask DisposeAsync() => await FilasRecibidasEnBd.BorrarAsync(bd.CadenaSuperusuario, usados);

    [Fact]
    public async Task Carga_solo_los_Recibido_del_lote_en_orden_de_deteccion()
    {
        // Arrange: un procesado del mismo lote y uno de otro lote no deben venir.
        var lote = Guid.CreateVersion7();
        var seudonimo = Guid.NewGuid();
        var tarde = Guid.CreateVersion7();
        var temprano = Guid.CreateVersion7();
        await SembrarAsync(
            new(tarde, lote, Hora.AddMinutes(2), seudonimo),
            new(temprano, lote, Hora, seudonimo),
            new(Guid.CreateVersion7(), lote, Hora.AddMinutes(1), seudonimo, Estado: 1),
            new(Guid.CreateVersion7(), Guid.CreateVersion7(), Hora, seudonimo));

        // Act
        var pendientes = await Repositorio().RecibidosDelLoteAsync(lote, Ct);

        // Assert: con sus datos del sensor y el seudónimo de la columna.
        Assert.Equal([temprano, tarde], pendientes.Select(p => p.Evento.EventoId));
        Assert.All(pendientes, p => Assert.Equal(seudonimo, p.Evento.Seudonimo));
        Assert.All(pendientes, p => Assert.Equal(0.91, p.Evento.Confidence));
    }

    [Fact]
    public async Task Con_lote_nulo_carga_los_Recibido_que_perdieron_su_lote_en_la_purga()
    {
        // Arrange
        var sinLote = Guid.CreateVersion7();
        await SembrarAsync(new(sinLote, null, Hora, null), new(Guid.CreateVersion7(), null, Hora, null, Estado: 1));

        // Act
        var pendientes = await Repositorio().RecibidosDelLoteAsync(null, Ct);

        // Assert: la base es compartida; de las filas de esta prueba solo viene la Recibido.
        Assert.Equal([sinLote], pendientes.Select(p => p.Evento.EventoId).Intersect(usados));
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task La_carga_del_lote_usa_el_indice_ix_recibido_lote(bool conLote)
    {
        // Arrange
        Guid? lote = conLote ? Guid.CreateVersion7() : null;

        // Act
        await Repositorio().RecibidosDelLoteAsync(lote, Ct);
        var plan = await PlanDeConsulta.DeAsync(bd.CadenaSuperusuario, Assert.Single(contador.Enviados));

        // Assert
        Assert.Contains("ix_recibido_lote", plan, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Cuenta_lo_detectado_desde_el_inicio_de_la_hora_y_antes_de_la_siguiente()
    {
        // Arrange: el inicio cuenta y el fin no; otro seudónimo tampoco. Procesadas: el tope cuenta todo lo recibido.
        var s = Guid.NewGuid();
        await SembrarAsync(
            new(Guid.CreateVersion7(), null, Hora, s, 1),
            new(Guid.CreateVersion7(), null, Hora.AddHours(1).AddTicks(-10), s, 1),
            new(Guid.CreateVersion7(), null, Hora.AddHours(1), s, 1),
            new(Guid.CreateVersion7(), null, Hora.AddTicks(-10), s, 1),
            new(Guid.CreateVersion7(), null, Hora.AddMinutes(10), Guid.NewGuid(), 1));

        // Act
        var cuenta = await Repositorio().ContarEnLaHoraAsync(s, Hora, Ct);

        // Assert
        Assert.Equal(2, cuenta);
    }
}
