namespace KillaUru.Arquitectura.Tests;

/// <summary>
/// La llave de R2 de la VM solo puede escribir objetos en el bucket de respaldos (mínimo privilegio). Sin
/// <c>no_check_bucket</c>, rclone primero intenta revisar o crear el bucket y R2 responde 403: el migrador se
/// detiene sin migrar. Visto en la VM de la demo el 2026-11-29; con la opción, la misma llave sube el archivo.
/// </summary>
public sealed class RespaldoR2Tests
{
    [Fact]
    public void El_respaldo_sube_sin_revisar_el_bucket()
    {
        // Arrange
        var script = File.ReadAllText(Path.Combine(Repositorio.Raiz, "deploy", "backup", "respaldar.sh"));

        // Act
        var configuracion = script[..script.IndexOf("rclone copyto", StringComparison.Ordinal)];

        // Assert
        Assert.Contains("RCLONE_CONFIG_R2_NO_CHECK_BUCKET=true", configuracion);
    }
}
