using KillaUru.Mapa.Application;
using KillaUru.Mapa.Application.Puertos;
using KillaUru.Mapa.Domain;
using Microsoft.Extensions.Caching.Hybrid;
using Microsoft.Extensions.Options;

namespace KillaUru.Mapa.Infrastructure;

/// <summary>
/// Decorador de <see cref="IFuenteCeldas"/> con HybridCache; clave «celda:{id}:{alcance}», etiqueta «celda:{id}»
/// para invalidar ambos alcances con un solo evict (FR-006, FR-007).
/// </summary>
/// <remarks>
/// <para>Primero mira qué celdas ya están guardadas; las que faltan se leen JUNTAS en una consulta (006/T034,
/// 2026-11-28). Antes era una consulta por celda: con la caché vacía, cientos por petición (~0,7 s).</para>
/// <para>Una celda se guarda solo si su versión no cambió mientras se leía: si llegó un AnomaliaCambiada a mitad
/// de la lectura, lo leído pudo ser lo de antes y guardarlo dejaría el mapa atrasado hasta que venza.</para>
/// </remarks>
internal sealed class FuenteCeldasCacheada(
    FuenteCeldasAnomalias origen,
    HybridCache cache,
    IMetricasMapa metricas,
    IVersionesCelda versiones,
    IOptions<MapaOptions> opciones) : IFuenteCeldas
{
    /// <summary>Solo lee lo guardado: si falta, devuelve null sin ir a la base (eso se hace después, en bloque).</summary>
    private static readonly HybridCacheEntryOptions SoloLeer = new() { Flags = HybridCacheEntryFlags.DisableUnderlyingData };

    private readonly HybridCacheEntryOptions _guardar = new() { Expiration = TimeSpan.FromMinutes(opciones.Value.VigenciaCacheMinutos) };

    public async Task<IReadOnlyList<byte[]>> ObtenerAsync(IReadOnlyList<long> celdas, Alcance alcance, CancellationToken ct)
    {
        var resultado = new byte[celdas.Count][];
        var faltan = new List<int>();
        for (var i = 0; i < celdas.Count; i++)
        {
            var guardado = await LeerGuardadoAsync(celdas[i], alcance, ct);
            if (guardado is null) faltan.Add(i);
            else resultado[i] = guardado;
        }
        Registrar("acierto", celdas.Count - faltan.Count);
        Registrar("fallo", faltan.Count);

        if (faltan.Count > 0) await CompletarAsync(celdas, faltan, alcance, resultado, ct);
        return resultado;
    }

    /// <summary>Invalida las entradas de caché para ambos alcances de la celda.</summary>
    internal async Task InvalidarCeldaAsync(long celda, CancellationToken ct) =>
        await cache.RemoveByTagAsync(Etiqueta(celda), ct);

    private ValueTask<byte[]?> LeerGuardadoAsync(long celda, Alcance alcance, CancellationToken ct) =>
        cache.GetOrCreateAsync<byte[]?>(Clave(celda, alcance), _ => ValueTask.FromResult<byte[]?>(null), SoloLeer, cancellationToken: ct);

    private async Task CompletarAsync(IReadOnlyList<long> celdas, List<int> faltan, Alcance alcance, byte[][] resultado, CancellationToken ct)
    {
        var pedidas = faltan.Select(i => celdas[i]).ToArray();
        var versionAntes = pedidas.Select(versiones.ObtenerVersion).ToArray();
        var leidas = await origen.ObtenerAsync(pedidas, alcance, ct);
        for (var j = 0; j < pedidas.Length; j++)
        {
            resultado[faltan[j]] = leidas[j];
            if (versiones.ObtenerVersion(pedidas[j]) == versionAntes[j])
                await cache.SetAsync(Clave(pedidas[j], alcance), leidas[j], _guardar, [Etiqueta(pedidas[j])], ct);
        }
    }

    private void Registrar(string resultado, int veces)
    {
        for (var i = 0; i < veces; i++) metricas.RegistrarCache(resultado);
    }

    private static string Clave(long celda, Alcance alcance) => $"celda:{celda}:{alcance}";

    private static string Etiqueta(long celda) => $"celda:{celda}";
}
