using KillaUru.Mapa.Application;
using KillaUru.Mapa.Application.Puertos;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace KillaUru.Mapa.Infrastructure;

/// <summary>
/// Guarda en memoria, por poco tiempo y con un tope de tamaño, el cuerpo armado de cada ETag (006/T033).
/// </summary>
/// <remarks>
/// <para>Caché PROPIA (no la de HybridCache): HybridCache entrega una copia de cada byte[] porque lo trata como
/// mutable; aquí se devuelve la misma instancia, que nadie modifica después de armarla.</para>
/// <para>Tope (<see cref="MapaOptions.TamanoRespuestasMb"/>): mientras llegan reportes, el ETag cambia a menudo y
/// cada versión deja ~300 KB. Si guardar uno pasaría el tope, el cuerpo se entrega igual pero no se guarda.</para>
/// <para>Vida = <see cref="MapaOptions.MaxAgeBordeSegundos"/>: es lo que el borde y los clientes reutilizan una
/// respuesta; pasado ese tiempo vuelven con If-None-Match y el ETag viejo deja de pedirse.</para>
/// </remarks>
internal sealed class RespuestasMapaEnMemoria : IRespuestasMapa, IDisposable
{
    private const long BytesPorMb = 1024 * 1024;

    private readonly MemoryCache _cache;
    private readonly TimeSpan _vida;

    public RespuestasMapaEnMemoria(IOptions<MapaOptions> opciones)
    {
        _cache = new MemoryCache(new MemoryCacheOptions { SizeLimit = opciones.Value.TamanoRespuestasMb * BytesPorMb });
        _vida = TimeSpan.FromSeconds(opciones.Value.MaxAgeBordeSegundos);
    }

    public async Task<byte[]> ObtenerOArmarAsync(string etag, Func<Task<byte[]>> armar)
    {
        if (_cache.TryGetValue(etag, out byte[]? cuerpo) && cuerpo is not null) return cuerpo;

        // Si dos peticiones fallan a la vez, las dos arman el mismo contenido: se acepta antes que un candado.
        cuerpo = await armar();
        _cache.Set(etag, cuerpo, new MemoryCacheEntryOptions { Size = cuerpo.Length, AbsoluteExpirationRelativeToNow = _vida });
        return cuerpo;
    }

    public void Dispose() => _cache.Dispose();
}
