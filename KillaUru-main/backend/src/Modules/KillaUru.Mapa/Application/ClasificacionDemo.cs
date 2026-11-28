using System.Collections.Frozen;
using KillaUru.Mapa.Domain;
using KillaUru.Shared.Domain;

namespace KillaUru.Mapa.Application;

/// <summary>
/// Clasifica cada celda del corredor frente al polígono demo (Dentro, Borde, Fuera) UNA sola vez por corredor.
/// </summary>
/// <remarks>
/// Es singleton a propósito. Antes este cálculo vivía en <see cref="CorredorMapa"/>, que es Scoped porque lee
/// Anomalías con su DbContext: la caché «perezosa» moría con cada petición y se recorrían miles de celdas contra
/// un polígono de 120 vértices en CADA consulta al mapa (~5 ms de CPU; k6 del 2026-11-28).
/// La clave es la instancia del conjunto de celdas: <c>EstadoCorredor</c> publica un conjunto nuevo al recargar
/// la polilínea, así que una recarga invalida sola, sin eventos ni candados.
/// </remarks>
internal sealed class ClasificacionDemo(ZonaDemo zona)
{
    // Conjunto y clasificación viajan juntos en un solo objeto inmutable: se publican de forma atómica.
    private Tuple<IReadOnlySet<long>, FrozenDictionary<long, ClaseCelda>>? _actual;

    /// <summary>Clasificación de <paramref name="celdas"/>; se reutiliza mientras sea el mismo conjunto.</summary>
    internal IReadOnlyDictionary<long, ClaseCelda> De(IReadOnlySet<long> celdas)
    {
        var actual = Volatile.Read(ref _actual);
        if (actual is not null && ReferenceEquals(actual.Item1, celdas)) return actual.Item2;

        // Si dos peticiones llegan juntas tras una recarga, las dos calculan lo mismo y gana la última:
        // es más simple que un candado y el resultado es idéntico.
        var clases = celdas.ToFrozenDictionary(id => id, id => zona.Clasificar(new Celda(id).Limites()));
        Volatile.Write(ref _actual, Tuple.Create(celdas, clases));
        return clases;
    }
}
