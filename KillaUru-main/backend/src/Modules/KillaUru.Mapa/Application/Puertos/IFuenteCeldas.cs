using KillaUru.Mapa.Domain;

namespace KillaUru.Mapa.Application.Puertos;

/// <summary>Puerto para obtener los bytes GeoJSON pre-serializados de las celdas (ADR-006).</summary>
internal interface IFuenteCeldas
{
    /// <summary>
    /// Devuelve, en el MISMO orden que <paramref name="celdas"/>, los bytes JSON de las <i>features</i> de cada
    /// celda (vacío si no tiene anomalías visibles). Se piden todas juntas: lo que falte se lee en una sola consulta
    /// (006/T034), no una por celda.
    /// </summary>
    Task<IReadOnlyList<byte[]>> ObtenerAsync(IReadOnlyList<long> celdas, Alcance alcance, CancellationToken ct);
}
