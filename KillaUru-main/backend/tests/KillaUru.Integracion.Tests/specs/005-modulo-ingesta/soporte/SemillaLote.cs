using System.Globalization;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using KillaUru.Anomalias.Domain;
using KillaUru.Integracion.Tests.Infraestructura;
using KillaUru.Shared.Domain;

namespace KillaUru.Integracion.Tests.Ingesta;

/// <summary>
/// Los lotes de ejemplo de `db/semillas/lotes/` (005/T004) y la polilínea real de la PE-28A sobre la que están.
/// Los archivos llevan la fecha en que se generaron; para enviarlos se corren todas las fechas por igual, de modo
/// que el más reciente quede «hace 1 minuto» y el que estaba 8 días antes siga 8 días antes.
/// </summary>
internal static class SemillaLote
{
    private static string Carpeta => Path.Combine(Rutas.Backend, "db", "semillas", "lotes");

    internal static JsonObject Leer(string archivo) =>
        JsonNode.Parse(File.ReadAllText(Path.Combine(Carpeta, archivo)))!.AsObject();

    internal static JsonArray Eventos(JsonObject lote) => lote["eventos"]!.AsArray();

    /// <summary>El cuerpo listo para enviar hoy, con las fechas corridas.</summary>
    internal static JsonContent ParaHoy(JsonObject lote)
    {
        var copia = lote.DeepClone().AsObject();
        var fechas = Eventos(copia).Select(e => DateTimeOffset.Parse((string)e!["detectadoUtc"]!, CultureInfo.InvariantCulture)).ToArray();
        var corrimiento = TimeProvider.System.GetUtcNow().AddMinutes(-1) - fechas.Max();
        foreach (var (evento, fecha) in Eventos(copia).Zip(fechas))
        {
            evento!["detectadoUtc"] = fecha + corrimiento;
        }

        return JsonContent.Create(copia);
    }

    /// <summary>El corredor de producción: la misma polilínea que publica `V0005` y el margen de 50 m.</summary>
    internal static CorredorVia CorredorReal()
    {
        using var geo = JsonDocument.Parse(File.ReadAllText(Path.Combine(Rutas.Backend, "db", "datos", "corredor_pe28a.geojson")));
        var vertices = geo.RootElement.GetProperty("geometry").GetProperty("coordinates").EnumerateArray()
            .Select(p => Coordenada.Crear(p[1].GetDouble(), p[0].GetDouble())!.Value)
            .ToArray();
        return new CorredorVia(vertices, 50);
    }
}
