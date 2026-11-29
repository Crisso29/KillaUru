using KillaUru.Mapa.Application;
using KillaUru.Mapa.Application.Puertos;
using KillaUru.Mapa.Domain;

namespace KillaUru.Mapa.Tests.Application;

/// <summary>
/// 006/T009 · FR-008; R-008, ADR-006: el `ETag` es la «huella» de lo que ve quien pide el mapa. Debe ser igual
/// mientras nada cambie (así el celular recibe 304 y no baja el mapa otra vez) y distinto en cuanto cambia una
/// celda, el proceso se reinicia (las versiones vuelven a 0) o cambia el alcance (anónimo y registrado no ven lo mismo).
/// </summary>
public sealed class CalculadorETagTests
{
    private static readonly DateTimeOffset Arranque = new(2026, 11, 29, 8, 0, 0, TimeSpan.Zero);
    private static readonly long[] Celdas = [101, 102, 103];

    /// <summary>Versiones en memoria, como `VersionesCeldaEnMemoria` pero con el arranque elegido por la prueba.</summary>
    private sealed class VersionesFijas(DateTimeOffset arranque) : IVersionesCelda
    {
        private readonly Dictionary<long, long> versiones = [];

        public DateTimeOffset InstanteArranque => arranque;

        public long ObtenerVersion(long celda) => versiones.GetValueOrDefault(celda);

        public void Incrementar(long celda) => versiones[celda] = ObtenerVersion(celda) + 1;
    }

    [Fact]
    public void Mismas_versiones_dan_el_mismo_ETag()
    {
        // Arrange
        var calculador = new CalculadorETag(new VersionesFijas(Arranque));

        // Act
        var primero = calculador.Calcular(Alcance.Anonimo, Celdas);
        var segundo = calculador.Calcular(Alcance.Anonimo, Celdas);

        // Assert: con comillas y 16 caracteres hexadecimales (RFC 9110, ETag fuerte).
        Assert.Equal(primero, segundo);
        Assert.Matches("^\"[0-9A-F]{16}\"$", primero);
    }

    [Fact]
    public void Una_celda_que_sube_de_version_cambia_el_ETag()
    {
        // Arrange
        var versiones = new VersionesFijas(Arranque);
        var calculador = new CalculadorETag(versiones);
        var antes = calculador.Calcular(Alcance.Anonimo, Celdas);

        // Act: llegó un AnomaliaCambiada en la celda del medio.
        versiones.Incrementar(102);

        // Assert
        Assert.NotEqual(antes, calculador.Calcular(Alcance.Anonimo, Celdas));
    }

    [Fact]
    public void Otro_instante_de_arranque_cambia_el_ETag()
    {
        // Arrange: tras reiniciar, las versiones vuelven a 0; sin el arranque, un ETag viejo daría 304 falso.
        var antesDeReiniciar = new CalculadorETag(new VersionesFijas(Arranque));
        var despuesDeReiniciar = new CalculadorETag(new VersionesFijas(Arranque.AddMinutes(3)));

        // Act
        var viejo = antesDeReiniciar.Calcular(Alcance.Anonimo, Celdas);
        var nuevo = despuesDeReiniciar.Calcular(Alcance.Anonimo, Celdas);

        // Assert
        Assert.NotEqual(viejo, nuevo);
    }

    [Fact]
    public void Otro_alcance_cambia_el_ETag()
    {
        // Arrange: el anónimo solo ve el tramo demo; su ETag no puede servirle al registrado.
        var calculador = new CalculadorETag(new VersionesFijas(Arranque));

        // Act
        var anonimo = calculador.Calcular(Alcance.Anonimo, Celdas);
        var registrado = calculador.Calcular(Alcance.Registrado, Celdas);

        // Assert
        Assert.NotEqual(anonimo, registrado);
    }

    [Fact]
    public void Otras_celdas_con_las_mismas_versiones_cambian_el_ETag()
    {
        // Arrange: el conductor movió el mapa; las celdas nuevas también están en versión 0.
        var calculador = new CalculadorETag(new VersionesFijas(Arranque));

        // Act
        var aqui = calculador.Calcular(Alcance.Anonimo, Celdas);
        var alla = calculador.Calcular(Alcance.Anonimo, [201, 202, 203]);

        // Assert
        Assert.NotEqual(aqui, alla);
    }
}
