using KillaUru.Anomalias.Contracts;
using KillaUru.Ingesta.Application.Recepcion;
using KillaUru.Ingesta.Infrastructure;
using KillaUru.Integracion.Tests.Infraestructura;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace KillaUru.Integracion.Tests.Ingesta;

/// <summary>
/// 005/T011 · FR-005, ADR-005: `RecepcionEventosPostgres` contra PostgreSQL real. Todo el lote viaja en UN solo
/// INSERT … ON CONFLICT DO NOTHING; devuelve solo los eventos que de verdad entraron, así el que ya estaba se
/// informa como duplicado y nunca se guarda dos veces (la app reenvía cuando pierde la respuesta).
/// </summary>
public sealed class RecepcionEventosPostgresTests(BaseDatosPrueba bd) : IAsyncDisposable
{
    // Hora real: una fila Recibido con hora vieja pondría en 503 a /health/ready en otras pruebas.
    private static readonly DateTimeOffset Recibido = TimeProvider.System.GetUtcNow();
    private readonly List<Guid> usados = [];
    private readonly Guid seudonimo = Guid.NewGuid();
    private readonly ContadorComandos contador = new();

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private RecepcionEventosPostgres Adaptador() => new(new IngestaDbContext(
        new DbContextOptionsBuilder<IngestaDbContext>().UseNpgsql(bd.CadenaApp).AddInterceptors(contador).Options));

    private EventoReportado Evento(Guid id) => new(id, Recibido.AddMinutes(-5), -13.33, -74.49, 6.5, "Bache", 3, 0.91,
        "1.0.0", seudonimo);

    private LoteAceptado Lote(params Guid[] ids) =>
        LoteAceptado.De(Guid.CreateVersion7(), Recibido, conSesion: true, ids.Select(Evento), []);

    private Guid[] Nuevos(int cantidad)
    {
        var ids = Enumerable.Range(0, cantidad).Select(_ => Guid.CreateVersion7()).ToArray();
        usados.AddRange(ids);
        return ids;
    }

    public async ValueTask DisposeAsync() => await FilasRecibidasEnBd.BorrarAsync(bd.CadenaSuperusuario, usados);

    [Fact]
    public async Task Un_lote_de_50_se_guarda_con_un_solo_INSERT()
    {
        // Arrange
        var lote = Lote(Nuevos(50));

        // Act
        await Adaptador().InsertarAsync(lote, Ct);

        // Assert
        var insercion = Assert.Single(contador.Enviados);
        Assert.StartsWith("INSERT INTO ingesta.evento_recibido", insercion.Texto.Trim(), StringComparison.Ordinal);
        Assert.Equal(50, (await RecepcionEnBd.LeerAsync(bd.CadenaSuperusuario, lote.Aceptados.Select(e => e.EventoId))).Count);
    }

    [Fact]
    public async Task Devuelve_los_insertados_con_su_lote_estado_y_sesion()
    {
        // Arrange
        var ids = Nuevos(3);
        var lote = Lote(ids);

        // Act
        var insertados = await Adaptador().InsertarAsync(lote, Ct);

        // Assert
        Assert.Equal(ids.Order(), insertados.Order());
        var filas = await RecepcionEnBd.LeerAsync(bd.CadenaSuperusuario, ids);
        Assert.All(filas, f => Assert.Equal(new FilaRecibida(f.EventoId, lote.LoteId, 0, true), f));
    }

    [Fact]
    public async Task Con_eventos_ya_guardados_devuelve_solo_los_nuevos_y_no_toca_los_viejos()
    {
        // Arrange
        var viejos = Nuevos(2);
        var primero = Lote(viejos);
        await Adaptador().InsertarAsync(primero, Ct);
        var nuevos = Nuevos(2);

        // Act
        var insertados = await Adaptador().InsertarAsync(Lote([.. viejos, .. nuevos]), Ct);

        // Assert: los viejos siguen con el lote en que llegaron.
        Assert.Equal(nuevos.Order(), insertados.Order());
        var filasViejas = await RecepcionEnBd.LeerAsync(bd.CadenaSuperusuario, viejos);
        Assert.All(filasViejas, f => Assert.Equal(primero.LoteId, f.LoteId));
    }

    [Fact]
    public async Task Reinsertar_el_mismo_lote_no_agrega_filas()
    {
        // Arrange
        var ids = Nuevos(5);
        await Adaptador().InsertarAsync(Lote(ids), Ct);

        // Act
        var insertados = await Adaptador().InsertarAsync(Lote(ids), Ct);

        // Assert
        Assert.Empty(insertados);
        Assert.Equal(5, (await RecepcionEnBd.LeerAsync(bd.CadenaSuperusuario, ids)).Count);
    }

    [Fact]
    public async Task Un_lote_sin_eventos_no_va_a_la_base()
    {
        // Act
        var insertados = await Adaptador().InsertarAsync(Lote(), Ct);

        // Assert
        Assert.Empty(insertados);
        Assert.Empty(contador.Enviados);
    }

    [Fact]
    public async Task El_seudonimo_va_en_su_columna_y_no_dentro_del_payload()
    {
        // Arrange
        var id = Nuevos(1)[0];

        // Act
        await Adaptador().InsertarAsync(Lote(id), Ct);

        // Assert (FR-008: la columna se purga a las 72 h; el payload se conserva 30 días)
        await using var conexion = new NpgsqlConnection(bd.CadenaSuperusuario);
        await conexion.OpenAsync(Ct);
        await using var comando = new NpgsqlCommand(
            "SELECT seudonimo, payload ? 'seudonimo' FROM ingesta.evento_recibido WHERE evento_id = @id", conexion);
        comando.Parameters.AddWithValue("id", id);
        await using var lector = await comando.ExecuteReaderAsync(Ct);
        Assert.True(await lector.ReadAsync(Ct));
        Assert.Equal(seudonimo, lector.GetGuid(0));
        Assert.False(lector.GetBoolean(1));
    }
}
