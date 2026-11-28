namespace KillaUru.Mapa.Application.Puertos;

/// <summary>
/// Cuerpos de respuesta del mapa ya armados, guardados por ETag (ADR-006).
/// El ETag resume alcance + celdas + versiones: si es el mismo, el contenido es idéntico byte a byte.
/// </summary>
internal interface IRespuestasMapa
{
    /// <summary>Devuelve el cuerpo guardado para <paramref name="etag"/> o lo arma con <paramref name="armar"/> y lo guarda.</summary>
    Task<byte[]> ObtenerOArmarAsync(string etag, Func<Task<byte[]>> armar);
}
