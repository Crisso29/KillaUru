package pe.killauru.app.mapa.ui

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import pe.killauru.app.comun.ui.estiloDe
import pe.killauru.app.comun.ui.tema.KillaUruTema
import pe.killauru.app.comun.ui.tema.Paleta
import kotlin.test.assertEquals

/**
 * Mapa en Cabina: el aviso «Estás fuera del tramo demo» deja de ser una barra gris clara y va en la tarjeta oscura,
 * con texto claro de fila y el «OK» en menta y letra de botón. El detalle del bache lleva título grande y las letras
 * de fila y de botón. Patrón AAA; Robolectric.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [33])
class MapaCabinaTest {
    @get:Rule val compose = createComposeRule()

    @Test fun `el aviso del demo va en texto claro de fila y el ok en menta de boton`() {
        // Arrange
        compose.setContent { KillaUruTema { AvisoDemoUi(visible = true, alDescartar = {}) } }
        // Act
        val texto = compose.estiloDe("Estás fuera del tramo demo")
        val ok = compose.estiloDe("OK")
        // Assert
        assertEquals(17.sp, texto.fontSize)
        assertEquals(Paleta.oscura.tinta, texto.color)
        assertEquals(Paleta.oscura.killa, ok.color)
        assertEquals(FontWeight(800), ok.fontWeight)
    }

    @Test fun `el detalle del bache tiene titulo grande, el id en letra de fila y volver en letra de boton`() {
        // Arrange
        compose.setContent { KillaUruTema { DetallePantalla("a1") } }
        // Act
        val titulo = compose.estiloDe("Detalle de anomalía")
        val id = compose.estiloDe("ID: a1")
        val volver = compose.estiloDe("Volver")
        // Assert
        assertEquals(34.sp, titulo.fontSize)
        assertEquals(17.sp, id.fontSize)
        assertEquals(FontWeight(800), volver.fontWeight)
    }
}
