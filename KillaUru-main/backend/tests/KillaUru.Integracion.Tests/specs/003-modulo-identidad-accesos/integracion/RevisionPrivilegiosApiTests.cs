using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using KillaUru.Integracion.Tests.Infraestructura;

namespace KillaUru.Integracion.Tests.Identidad;

/// <summary>
/// Revisión mensual de privilegios desde el panel. Spec 003 · FR-034.
/// Va en <see cref="ColeccionRevisionPrivilegios"/>: nadie crea administradores mientras corre.
/// </summary>
[Collection("RevisionPrivilegios")]
public sealed class RevisionPrivilegiosApiTests(BaseDatosPrueba bd)
{
    /// <summary>Confirmar a todos los administradores activos guarda la revisión mensual: 201 (FR-034).</summary>
    [Fact]
    public async Task Revision_que_confirma_a_todos_se_guarda()
    {
        // Arrange
        using var escenario = new EscenarioIdentidad(bd);
        await AdministradoresPrueba.CrearYAutenticarAsync(escenario);
        var estado = await escenario.Cliente.GetFromJsonAsync<JsonElement>("/api/v1/usuarios/revision-privilegios", EscenarioIdentidad.Ct);
        var confirmados = estado.GetProperty("administradores").EnumerateArray().Select(x => x.GetProperty("id").GetGuid()).ToArray();

        // Act
        var guardar = await escenario.Cliente.PostAsJsonAsync("/api/v1/usuarios/revision-privilegios",
            new { confirmados, retirados = Array.Empty<Guid>() }, EscenarioIdentidad.Ct);

        // Assert
        Assert.Equal(HttpStatusCode.Created, guardar.StatusCode);
    }
}
