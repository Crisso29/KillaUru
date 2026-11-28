using KillaUru.Mapa.Application.Puertos;
using KillaUru.Mapa.Domain;

namespace KillaUru.Mapa.Application;

/// <summary>
/// Resuelve la consulta de mapa por celdas: ETag, 304 y ensamblado de bytes pre-serializados.
/// FR-006, FR-007, FR-008, FR-009; diseño-interno §4.
/// </summary>
/// <remarks>
/// El cuerpo armado se reutiliza mientras el ETag sea el mismo. Su <c>generadoUtc</c> es la hora en que se armó:
/// sigue siendo exacto (con el mismo ETag nada cambió desde entonces) y, usado como próximo <c>updatedSince</c>,
/// una hora algo anterior solo puede traer cambios de más, nunca de menos (FR-013).
/// </remarks>
internal sealed class ConsultarPorCeldasUseCase(
    CorredorMapa corredor,
    IFuenteCeldas fuente,
    CalculadorETag etag,
    IRespuestasMapa respuestas,
    IMetricasMapa metricas,
    TimeProvider reloj)
{
    internal async Task<ResultadoMapa> EjecutarAsync(
        Alcance alcance, Bbox? bbox, string? ifNoneMatch, CancellationToken ct)
    {
        var celdas = alcance == Alcance.Anonimo
            ? corredor.CeldasDeAnonimo(bbox)
            : corredor.CeldasDeRegistrado(bbox);
        var celdasOrdenadas = celdas.Order().ToList();
        var etagActual = etag.Calcular(alcance, celdasOrdenadas);
        if (etagActual == ifNoneMatch)
        {
            metricas.RegistrarCache("no_modificado");
            return new ResultadoMapaNoModificado(etagActual);
        }
        var cuerpo = await respuestas.ObtenerOArmarAsync(etagActual, () => ArmarAsync(celdasOrdenadas, alcance, ct));
        metricas.RegistrarCache("acierto");
        return new ResultadoMapaContenido(cuerpo, etagActual, Publico: alcance == Alcance.Anonimo);
    }

    private async Task<byte[]> ArmarAsync(List<long> celdasOrdenadas, Alcance alcance, CancellationToken ct)
    {
        var fragmentos = await LeerFragmentosAsync(celdasOrdenadas, alcance, ct);
        return SerializadorGeoJson.EnsamblarColeccion(fragmentos, reloj.GetUtcNow());
    }

    private async Task<List<byte[]>> LeerFragmentosAsync(List<long> celdasOrdenadas, Alcance alcance, CancellationToken ct)
    {
        var fragmentos = new List<byte[]>(celdasOrdenadas.Count);
        foreach (var celda in celdasOrdenadas)
        {
            var bytes = await fuente.ObtenerAsync(celda, alcance, ct);
            if (bytes.Length > 0) fragmentos.Add(bytes);
        }
        return fragmentos;
    }
}
