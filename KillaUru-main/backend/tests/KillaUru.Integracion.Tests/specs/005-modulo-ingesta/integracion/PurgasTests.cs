using KillaUru.Ingesta.Application;
using KillaUru.Ingesta.Application.Tareas;
using KillaUru.Ingesta.Infrastructure;
using KillaUru.Integracion.Tests.Infraestructura;
using KillaUru.Shared.Metricas;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.Extensions.Time.Testing;
using Npgsql;
using NSubstitute;

namespace KillaUru.Integracion.Tests.Ingesta;

/// <summary>
/// 005/T030 · SC-005, FR-017…FR-019; quickstart #15 y #16: las purgas reales contra PostgreSQL. A las 72 h (con 1 h
/// de anticipación) la fila pierde seudónimo y lote y su hora queda redondeada; a los 30 días se borran las
/// Procesado/Descartado, pero una Recibido se conserva (RNF-06 manda sobre RNF-25). Las purgas recorren TODA la
/// tabla de la base compartida: las filas de la prueba son de 2020 y el reloj se fija en 2020, así nunca alcanzan
/// filas de otras pruebas (que son de ahora).
/// </summary>
public sealed class PurgasTests(BaseDatosPrueba bd) : IAsyncDisposable
{
    private static readonly DateTimeOffset Recibido = new(2020, 3, 1, 10, 37, 0, TimeSpan.Zero);
    private readonly List<Guid> usados = [];

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private PurgasRecepcionPostgres Purgas() =>
        new(new IngestaDbContext(new DbContextOptionsBuilder<IngestaDbContext>().UseNpgsql(bd.CadenaApp).Options));

    private async Task<Guid> SembrarAsync(DateTimeOffset recibido, short estado = 1)
    {
        var fila = new FilaSembrada(Guid.CreateVersion7(), Guid.CreateVersion7(), recibido.AddMinutes(-1), Guid.NewGuid(), estado, recibido);
        usados.Add(fila.EventoId);
        await FilasRecibidasEnBd.SembrarAsync(bd.CadenaSuperusuario, fila);
        return fila.EventoId;
    }

    private async Task<(Guid? Seudonimo, Guid? Lote, DateTimeOffset Recibido, bool SeudonimoEnPayload)?> LeerAsync(Guid id)
    {
        await using var conexion = new NpgsqlConnection(bd.CadenaSuperusuario);
        await conexion.OpenAsync(Ct);
        await using var comando = new NpgsqlCommand(
            "SELECT seudonimo, lote_id, recibido_utc, payload ? 'seudonimo' FROM ingesta.evento_recibido WHERE evento_id = @id", conexion);
        comando.Parameters.AddWithValue("id", id);
        await using var lector = await comando.ExecuteReaderAsync(Ct);
        if (!await lector.ReadAsync(Ct)) return null;
        return (lector.IsDBNull(0) ? null : lector.GetGuid(0), lector.IsDBNull(1) ? null : lector.GetGuid(1),
            lector.GetFieldValue<DateTimeOffset>(2), lector.GetBoolean(3));
    }

    public async ValueTask DisposeAsync() => await FilasRecibidasEnBd.BorrarAsync(bd.CadenaSuperusuario, usados);

    [Fact]
    public async Task A_las_72_h_la_fila_pierde_seudonimo_y_lote_y_su_hora_queda_redondeada()
    {
        // Arrange (#15): la purga corre cada hora y adelanta 1 h, así nadie pasa de 72 h entre dos pasadas.
        var reloj = new FakeTimeProvider(Recibido.AddHours(72).AddSeconds(1));
        var vieja = await SembrarAsync(Recibido);
        var mediaHoraDespues = await SembrarAsync(Recibido.AddMinutes(30));
        var justoAntes = await SembrarAsync(Recibido.AddHours(1).AddSeconds(1));
        var purga = new PurgarSeudonimosRecepcionUseCase(Purgas(), reloj, Options.Create(new IngestaOptions()), Substitute.For<IMetricas>());

        // Act
        await purga.EjecutarAsync(Ct);

        // Assert: el límite es «71 h antes de ahora»; lo que llegó en ese instante todavía no se purga.
        var purgada = (await LeerAsync(vieja))!.Value;
        Assert.Equal((null, null, new DateTimeOffset(2020, 3, 1, 10, 0, 0, TimeSpan.Zero), false), purgada);
        Assert.Null((await LeerAsync(mediaHoraDespues))!.Value.Seudonimo); // tiene 71,5 h: entra por la anticipación
        var intacta = (await LeerAsync(justoAntes))!.Value;
        Assert.NotNull(intacta.Seudonimo);
        Assert.NotNull(intacta.Lote);
    }

    [Fact]
    public async Task A_los_30_dias_se_borran_las_finales_y_una_Recibido_se_conserva()
    {
        // Arrange (#16)
        var reloj = new FakeTimeProvider(Recibido.AddDays(30).AddSeconds(1));
        var procesada = await SembrarAsync(Recibido, estado: 1);
        var descartada = await SembrarAsync(Recibido, estado: 2);
        var recibida = await SembrarAsync(Recibido, estado: 0);
        var enElLimite = await SembrarAsync(Recibido.AddSeconds(1), estado: 1);
        var purga = new PurgarRecepcionUseCase(Purgas(), reloj, Options.Create(new IngestaOptions()), Substitute.For<IMetricas>());

        // Act
        await purga.EjecutarAsync(Ct);

        // Assert: una Recibido nunca se borra (se perdería un evento aceptado); la alerta de > 72 h la vigila (T040).
        Assert.Null(await LeerAsync(procesada));
        Assert.Null(await LeerAsync(descartada));
        Assert.NotNull(await LeerAsync(recibida));
        Assert.NotNull(await LeerAsync(enElLimite));
    }

    [Fact]
    public async Task El_esquema_de_Ingesta_no_guarda_cuentas_correos_ni_tokens()
    {
        // Arrange (FR-019): solo el seudónimo rotativo y el «con sesión» sí/no; nunca quién es.
        string[] esperadas = ["con_sesion", "detectado_utc", "estado", "evento_id", "lote_id", "motivo", "payload", "recibido_utc", "seudonimo"];
        await using var conexion = new NpgsqlConnection(bd.CadenaSuperusuario);
        await conexion.OpenAsync(Ct);
        await using var comando = new NpgsqlCommand(
            "SELECT table_name || '.' || column_name FROM information_schema.columns WHERE table_schema = 'ingesta' ORDER BY 1", conexion);

        // Act
        var columnas = new List<string>();
        await using (var lector = await comando.ExecuteReaderAsync(Ct))
        {
            while (await lector.ReadAsync(Ct)) columnas.Add(lector.GetString(0));
        }

        // Assert: una columna nueva en el esquema obliga a revisar esta prueba (y la privacidad).
        Assert.Equal(esperadas.Select(c => "evento_recibido." + c), columnas);
    }
}
