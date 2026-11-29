using System.Collections.Concurrent;
using KillaUru.Mapa.Application;
using KillaUru.Mapa.Application.Puertos;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace KillaUru.Mapa.Infrastructure;

/// <summary>
/// Guarda en memoria, por poco tiempo y con un tope de tamaño, el cuerpo armado de cada ETag (006/T034).
/// </summary>
/// <remarks>
/// <para>Caché PROPIA (no la de HybridCache): HybridCache entrega una copia de cada byte[] porque lo trata como
/// mutable; aquí se devuelve la misma instancia, que nadie modifica después de armarla.</para>
/// <para>Tope (<see cref="MapaOptions.TamanoRespuestasMb"/>): mientras llegan reportes, el ETag cambia a menudo y
/// cada versión deja ~300 KB. Si guardar uno pasaría el tope, el cuerpo se entrega igual pero no se guarda.</para>
/// <para>Vida = <see cref="MapaOptions.MaxAgeBordeSegundos"/>: es lo que el borde y los clientes reutilizan una
/// respuesta; pasado ese tiempo vuelven con If-None-Match y el ETag viejo deja de pedirse.</para>
/// <para>Pedidos simultáneos del mismo ETag (006/T018, SC-005): el primero arma y los demás esperan ESE resultado.
/// Antes cada uno armaba por su cuenta: 300 conductores abriendo el mapa en frío hacían ~290 consultas a la base.
/// Si quien armaba cancela (cerró la app), los que esperaban arman por su cuenta en vez de fallar con él.</para>
/// </remarks>
internal sealed class RespuestasMapaEnMemoria : IRespuestasMapa, IDisposable
{
    private const long BytesPorMb = 1024 * 1024;

    private readonly MemoryCache _cache;
    private readonly TimeSpan _vida;
    private readonly ConcurrentDictionary<string, Lazy<Task<byte[]>>> _enCurso = new();

    public RespuestasMapaEnMemoria(IOptions<MapaOptions> opciones)
    {
        _cache = new MemoryCache(new MemoryCacheOptions { SizeLimit = opciones.Value.TamanoRespuestasMb * BytesPorMb });
        _vida = TimeSpan.FromSeconds(opciones.Value.MaxAgeBordeSegundos);
    }

    public async Task<byte[]> ObtenerOArmarAsync(string etag, Func<Task<byte[]>> armar)
    {
        if (_cache.TryGetValue(etag, out byte[]? cuerpo) && cuerpo is not null) return cuerpo;

        var mio = new Lazy<Task<byte[]>>(() => ArmarYGuardarAsync(etag, armar));
        var enCurso = _enCurso.GetOrAdd(etag, mio);
        try
        {
            return await enCurso.Value;
        }
        catch (OperationCanceledException) when (!ReferenceEquals(enCurso, mio))
        {
            return await armar(); // canceló quien armaba, no este pedido
        }
        finally
        {
            _enCurso.TryRemove(KeyValuePair.Create(etag, enCurso)); // un error no queda pegado al ETag
        }
    }

    private async Task<byte[]> ArmarYGuardarAsync(string etag, Func<Task<byte[]>> armar)
    {
        var cuerpo = await armar();
        _cache.Set(etag, cuerpo, new MemoryCacheEntryOptions { Size = cuerpo.Length, AbsoluteExpirationRelativeToNow = _vida });
        return cuerpo;
    }

    public void Dispose() => _cache.Dispose();
}
