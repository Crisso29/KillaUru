using System.Text.Json;
using KillaUru.Anomalias.Contracts;
using KillaUru.Anomalias.Contracts.Lecturas;
using KillaUru.Mapa.Application;

namespace KillaUru.Mapa.Tests.Application;

/// <summary>
/// El mapa se arma uniendo fragmentos de celdas ya serializados (caché por celda, FR-007). Lo que sale debe ser
/// GeoJSON válido: la app y el panel lo leen con un parser estricto. Encontrado con la colección de Postman
/// (2026-11-23): una celda con 2 o más anomalías producía «},,{» y el mapa entero era ilegible.
/// Spec 006 · data-model §2; 006/T010 · FR-005, R-006, R-009, R-011: los campos exactos que promete el contrato.
/// </summary>
public sealed class SerializadorGeoJsonTests
{
    private static readonly DateTimeOffset Ahora = new(2026, 11, 23, 15, 0, 0, TimeSpan.Zero);

    private static AnomaliaVisible Anomalia(double longitud) => new(Guid.NewGuid(), TipoAnomalia.Bache, 3, "Confirmada",
        -13.16, longitud, 268.5f, 1L, Ahora.AddHours(-1), Ahora.AddDays(3));

    private static AnomaliaCambio Cambio(EstadoAnomalia estado) => new(Guid.NewGuid(), TipoAnomalia.Hundimiento, 4,
        "Persistente", -13.17, -74.25, 290.25f, 2L, Ahora.AddHours(-2), Ahora.AddDays(7), estado, Ahora);

    private static JsonElement Propiedades(JsonElement feature) => feature.GetProperty("properties");

    private static string[] Nombres(JsonElement objeto) => [.. objeto.EnumerateObject().Select(p => p.Name).Order()];

    private static JsonElement Features(byte[] coleccion) =>
        JsonDocument.Parse(coleccion).RootElement.GetProperty("features");

    [Fact]
    public void Una_celda_con_dos_anomalias_da_un_GeoJSON_valido()
    {
        // Arrange
        var celda = SerializadorGeoJson.SerializarCelda([Anomalia(-74.20), Anomalia(-74.21)]);

        // Act
        var coleccion = SerializadorGeoJson.EnsamblarColeccion([celda], Ahora);

        // Assert — JsonDocument.Parse lanza si hay comas dobles
        Assert.Equal(2, Features(coleccion).GetArrayLength());
    }

    [Fact]
    public void Varias_celdas_y_una_vacia_suman_todas_sus_anomalias()
    {
        // Arrange — la celda vacía no debe dejar una coma suelta
        var celdas = new[]
        {
            SerializadorGeoJson.SerializarCelda([Anomalia(-74.20)]),
            SerializadorGeoJson.SerializarCelda([]),
            SerializadorGeoJson.SerializarCelda([Anomalia(-74.22), Anomalia(-74.23), Anomalia(-74.24)]),
        };

        // Act
        var coleccion = SerializadorGeoJson.EnsamblarColeccion(celdas, Ahora);

        // Assert
        Assert.Equal(4, Features(coleccion).GetArrayLength());
    }

    [Fact]
    public void Las_coordenadas_van_en_orden_longitud_latitud()
    {
        // Arrange — RFC 7946: [lon, lat]; al revés el bache aparecería en otro continente
        var celda = SerializadorGeoJson.SerializarCelda([Anomalia(-74.20)]);

        // Act
        var coordenadas = Features(SerializadorGeoJson.EnsamblarColeccion([celda], Ahora))[0]
            .GetProperty("geometry").GetProperty("coordinates");

        // Assert
        Assert.Equal((-74.20, -13.16), (coordenadas[0].GetDouble(), coordenadas[1].GetDouble()));
    }

    [Fact]
    public void Cada_anomalia_lleva_exactamente_los_7_campos_del_contrato()
    {
        // Arrange
        var celda = SerializadorGeoJson.SerializarCelda([Anomalia(-74.20)]);

        // Act
        var propiedades = Propiedades(Features(SerializadorGeoJson.EnsamblarColeccion([celda], Ahora))[0]);

        // Assert: `kmVia` incluido (D13); sin `estado`, que es solo para el administrador.
        Assert.Equal(["id", "kmVia", "persistencia", "severidad", "tipo", "ultimaDeteccionUtc", "venceUtc"], Nombres(propiedades));
        Assert.Equal((268.5, "Bache", 3, "2026-11-26T15:00:00Z"), (propiedades.GetProperty("kmVia").GetDouble(),
            propiedades.GetProperty("tipo").GetString(), propiedades.GetProperty("severidad").GetInt32(),
            propiedades.GetProperty("venceUtc").GetString()));
    }

    [Theory]
    [InlineData(EstadoAnomalia.Expirada)]
    [InlineData(EstadoAnomalia.Reparada)]
    [InlineData(EstadoAnomalia.Descartada)]
    public void En_un_estado_final_venceUtc_es_null(EstadoAnomalia final)
    {
        // Act
        var coleccion = SerializadorGeoJson.SerializarColeccionFiltrada([Cambio(final)], [], Ahora, conEstado: false);

        // Assert
        Assert.Equal(JsonValueKind.Null, Propiedades(Features(coleccion)[0]).GetProperty("venceUtc").ValueKind);
    }

    [Fact]
    public void Una_anomalia_activa_conserva_su_venceUtc()
    {
        // Act
        var coleccion = SerializadorGeoJson.SerializarColeccionFiltrada([Cambio(EstadoAnomalia.Activa)], [], Ahora, conEstado: false);

        // Assert
        Assert.Equal("2026-11-30T15:00:00Z", Propiedades(Features(coleccion)[0]).GetProperty("venceUtc").GetString());
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public void El_estado_sale_solo_si_se_pide(bool conEstado)
    {
        // Act
        var coleccion = SerializadorGeoJson.SerializarColeccionFiltrada([Cambio(EstadoAnomalia.Activa)], [], Ahora, conEstado);

        // Assert
        var propiedades = Propiedades(Features(coleccion)[0]);
        Assert.Equal(conEstado, propiedades.TryGetProperty("estado", out var estado));
        if (conEstado) Assert.Equal("Activa", estado.GetString());
    }

    [Fact]
    public void Una_baja_va_sin_geometria_y_sin_datos_de_la_anomalia()
    {
        // Arrange (RF-14): la app la borra del mapa; no se revela su estado ni dónde estaba.
        var id = Guid.NewGuid();

        // Act
        var baja = Features(SerializadorGeoJson.SerializarColeccionFiltrada([], [id], Ahora, conEstado: true))[0];

        // Assert
        Assert.Equal(JsonValueKind.Null, baja.GetProperty("geometry").ValueKind);
        Assert.Equal(["eliminada", "id"], Nombres(Propiedades(baja)));
        Assert.Equal((id.ToString(), true), (Propiedades(baja).GetProperty("id").GetString(), Propiedades(baja).GetProperty("eliminada").GetBoolean()));
    }

    [Fact]
    public void Sin_anomalias_las_dos_colecciones_son_GeoJSON_valido_y_vacio()
    {
        // Act
        var porCeldas = JsonDocument.Parse(SerializadorGeoJson.EnsamblarColeccion([], Ahora)).RootElement;
        var filtrada = JsonDocument.Parse(SerializadorGeoJson.SerializarColeccionFiltrada([], [], Ahora, conEstado: false)).RootElement;

        // Assert
        Assert.All([porCeldas, filtrada], c => Assert.Equal(("FeatureCollection", "2026-11-23T15:00:00Z", 0),
            (c.GetProperty("type").GetString(), c.GetProperty("generadoUtc").GetString(), c.GetProperty("features").GetArrayLength())));
    }
}
