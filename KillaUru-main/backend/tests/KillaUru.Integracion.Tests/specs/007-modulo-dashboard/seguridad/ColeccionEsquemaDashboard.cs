namespace KillaUru.Integracion.Tests.Dashboard;

/// <summary>
/// Pruebas que tocan el esquema dashboard en sí: corren una tras otra, para que la tabla de ensayo de
/// TransaccionCompartidaTests no exista mientras EsquemaPrivacidadTests cuenta las columnas (2026-11-28).
/// </summary>
[CollectionDefinition("EsquemaDashboard")]
public sealed class ColeccionEsquemaDashboard;
