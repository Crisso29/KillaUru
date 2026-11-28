using KillaUru.Anomalias.Application.Puertos;
using KillaUru.Anomalias.Infrastructure;
using KillaUru.Integracion.Tests.Infraestructura;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace KillaUru.Integracion.Tests.Anomalias;

/// <summary>
/// F3 (etapa 1 de escala, 2026-11-28): procesar un reporte ya no espera a que el disco confirme cada evento
/// (<c>synchronous_commit = off</c> SOLO dentro de esa transacción). Es seguro porque el reporte tiene su copia en
/// recepción: si se corta la luz antes de sellar el lote, el barredor lo reprocesa y el eventoId evita duplicados.
/// La moderación y la caducidad NO tienen esa copia: siguen esperando al disco (RNF-06, ADR-005).
/// </summary>
[Collection("Anomalias")]
public sealed class EsperaDelDiscoTests(BaseDatosPrueba bd)
{
    private const string Consulta = "SELECT current_setting('synchronous_commit') AS \"Value\"";

    private static Task<string> LeerAjusteAsync(AnomaliasDbContext db) =>
        db.Database.SqlQueryRaw<string>(Consulta).SingleAsync(EscenarioAnomalias.Ct);

    private static async Task<string> AjusteDentroDeLaTransaccionAsync(AsyncServiceScope scope, bool reprocesable)
    {
        var transaccion = scope.ServiceProvider.GetRequiredService<ITransaccionAnomalias>();
        var db = await ConexionComoEnProduccionAsync(scope);
        return await transaccion.EjecutarAsync([], null, null, () => LeerAjusteAsync(db), reprocesable, EscenarioAnomalias.Ct);
    }

    /// <summary>
    /// Testcontainers arranca PostgreSQL con synchronous_commit = off para que las pruebas vayan rápido; producción
    /// usa on. Se abre la conexión del contexto y se le pone el valor de producción: la transacción la reutiliza
    /// (EF no la cierra si ya estaba abierta) y así se ve qué cambia ELLA, sin tocar la base de las demás pruebas.
    /// </summary>
    private static async Task<AnomaliasDbContext> ConexionComoEnProduccionAsync(AsyncServiceScope scope)
    {
        var db = scope.ServiceProvider.GetRequiredService<AnomaliasDbContext>();
        await db.Database.OpenConnectionAsync(EscenarioAnomalias.Ct);
        await db.Database.ExecuteSqlRawAsync("SET synchronous_commit = on", EscenarioAnomalias.Ct);
        return db;
    }

    [Fact]
    public async Task Procesar_un_reporte_no_espera_al_disco()
    {
        // Arrange
        using var escenario = new EscenarioAnomalias(bd);
        await using var scope = escenario.Api.Services.CreateAsyncScope();

        // Act
        var ajuste = await AjusteDentroDeLaTransaccionAsync(scope, reprocesable: true);

        // Assert
        Assert.Equal("off", ajuste);
    }

    [Fact]
    public async Task Moderar_o_caducar_si_espera_al_disco()
    {
        // Arrange
        using var escenario = new EscenarioAnomalias(bd);
        await using var scope = escenario.Api.Services.CreateAsyncScope();

        // Act
        var ajuste = await AjusteDentroDeLaTransaccionAsync(scope, reprocesable: false);

        // Assert
        Assert.Equal("on", ajuste);
    }

    [Fact]
    public async Task Al_terminar_la_conexion_vuelve_a_esperar_al_disco()
    {
        // Arrange: la conexión vuelve al pool compartido; el sello del lote (Ingesta) la puede reutilizar
        // y ESE commit sí debe esperar al disco: es el que deja todo lo anterior guardado.
        using var escenario = new EscenarioAnomalias(bd);
        await using var scope = escenario.Api.Services.CreateAsyncScope();
        await AjusteDentroDeLaTransaccionAsync(scope, reprocesable: true);

        // Act: la MISMA conexión, ya fuera de la transacción.
        var ajuste = await LeerAjusteAsync(scope.ServiceProvider.GetRequiredService<AnomaliasDbContext>());

        // Assert
        Assert.Equal("on", ajuste);
    }
}
