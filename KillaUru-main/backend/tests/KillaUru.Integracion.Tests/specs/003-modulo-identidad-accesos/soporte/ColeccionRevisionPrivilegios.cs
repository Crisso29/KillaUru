namespace KillaUru.Integracion.Tests.Identidad;

/// <summary>
/// La revisión de privilegios debe decidir sobre TODOS los administradores activos (FR-034, «revision_incompleta»).
/// Si otra prueba crea un administrador entre leer la lista y guardar, la lista queda vieja y el servidor responde 400
/// con razón. Por eso estas pruebas corren solas, después de las que van en paralelo (como «Anomalias»).
/// </summary>
[CollectionDefinition("RevisionPrivilegios", DisableParallelization = true)]
public sealed class ColeccionRevisionPrivilegios;
