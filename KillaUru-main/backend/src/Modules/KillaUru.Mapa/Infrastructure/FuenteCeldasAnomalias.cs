using KillaUru.Anomalias.Contracts;
using KillaUru.Anomalias.Contracts.Lecturas;
using KillaUru.Mapa.Application;
using KillaUru.Mapa.Application.Puertos;
using KillaUru.Mapa.Domain;

namespace KillaUru.Mapa.Infrastructure;

/// <summary>
/// Implementación base de <see cref="IFuenteCeldas"/>: consulta Anomalías UNA vez para todas las celdas pedidas y
/// serializa cada una por separado. Para el alcance anónimo filtra punto a punto con la zona demo (FR-004).
/// </summary>
internal sealed class FuenteCeldasAnomalias(IAnomaliaLectura anomalias, ZonaDemo zona) : IFuenteCeldas
{
    public async Task<IReadOnlyList<byte[]>> ObtenerAsync(IReadOnlyList<long> celdas, Alcance alcance, CancellationToken ct)
    {
        if (celdas.Count == 0) return [];

        var activas = await anomalias.ActivasPorCeldasAsync(celdas, ct);
        var visiblesPorCelda = activas.Where(a => EsVisible(a, alcance)).ToLookup(a => a.Celda);
        return celdas.Select(c => SerializadorGeoJson.SerializarCelda(visiblesPorCelda[c].ToList())).ToArray();
    }

    private bool EsVisible(AnomaliaVisible anomalia, Alcance alcance) =>
        alcance != Alcance.Anonimo || zona.Contiene(anomalia.Latitud, anomalia.Longitud);
}
