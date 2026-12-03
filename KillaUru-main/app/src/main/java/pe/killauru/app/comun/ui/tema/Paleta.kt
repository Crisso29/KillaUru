package pe.killauru.app.comun.ui.tema

import androidx.compose.material3.ColorScheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.Color

/**
 * Colores del sistema de diseño de KillaUru (prototipo `referencia/prototipo/killauru-diseno.html`). Son los mismos que
 * el panel (`panel/src/compartido/estilos/tokens.css`) y `TemaCoherenteConPanelTest` lo comprueba. Cada propiedad
 * nombra su token CSS. `s2` y `s3` son más oscuros que en el prototipo: así llegan a 3:1 sobre blanco (WCAG 1.4.11),
 * igual que en el panel.
 */
@Immutable
internal data class Paleta(
    val marco: Color, // --frame: fondo de cada pantalla en Cabina (en el panel, el menú lateral)
    val fondo: Color, // --bg
    val superficie: Color, // --surface
    val hundido: Color, // --sunken
    val tinta: Color, // --ink
    val tinta2: Color, // --ink-2
    val tinta3: Color, // --ink-3
    val linea: Color, // --line
    val linea2: Color, // --line-2
    val killa: Color, // --killa: color de marca
    val sobreKilla: Color, // --killa-ink
    val killaSuave: Color, // --killa-soft
    val luna: Color, // --luna: acento
    val lunaSuave: Color, // --luna-soft
    val ok: Color, // --ok
    val okSuave: Color, // --ok-soft
    val aviso: Color, // --warn
    val avisoSuave: Color, // --warn-soft
    val mal: Color, // --bad
    val malSuave: Color, // --bad-soft
    val info: Color, // --info
    val infoSuave: Color, // --info-soft
    val severidades: List<Color>, // --s1 … --s5
    val sobreSeveridadBaja: Color, // --on-s13: texto sobre severidad 1 a 3
    val sobreSeveridadAlta: Color, // --on-s45: texto sobre severidad 4 y 5
) {
    /** Color de la severidad 1 a 5 (RN-02); fuera de rango usa el extremo más cercano. */
    fun colorSeveridad(severidad: Int): Color = severidades[indice(severidad)]

    /** Color del número sobre [colorSeveridad]: oscuro sobre 1 a 3, claro sobre 4 y 5 (contraste del prototipo). */
    fun textoSobreSeveridad(severidad: Int): Color =
        if (indice(severidad) < PRIMERA_ALTA) sobreSeveridadBaja else sobreSeveridadAlta

    private fun indice(severidad: Int) = (severidad - 1).coerceIn(severidades.indices)

    /** Traducción al esquema de Material 3, para que los componentes estándar ya salgan con los colores de KillaUru. */
    fun esquemaMaterial(oscuro: Boolean = false): ColorScheme {
        val base = if (oscuro) darkColorScheme() else lightColorScheme()
        return base.copy(
            primary = killa, onPrimary = sobreKilla, primaryContainer = killaSuave, onPrimaryContainer = tinta,
            secondary = tinta2, onSecondary = superficie,
            // La píldora de la pestaña elegida y los chips: color de marca suave, no el lila por defecto de Material.
            secondaryContainer = killaSuave, onSecondaryContainer = killa,
            tertiary = luna, onTertiary = tinta, tertiaryContainer = lunaSuave, onTertiaryContainer = tinta,
            // Cabina: la pantalla va sobre el marco casi negro; el lienzo (fondo) queda para el mapa.
            background = if (oscuro) marco else fondo, onBackground = tinta, surface = superficie, onSurface = tinta,
            surfaceVariant = hundido, onSurfaceVariant = tinta2, surfaceContainer = fondo,
            surfaceContainerLow = superficie, surfaceContainerHigh = hundido,
            outline = linea2, outlineVariant = linea,
            error = mal, onError = superficie, errorContainer = malSuave, onErrorContainer = tinta,
        )
    }

    companion object {
        private const val PRIMERA_ALTA = 3 // índice de la severidad 4

        val clara = Paleta(
            marco = Color(0xFF0B2433), fondo = Color(0xFFF2F5F5),
            superficie = Color(0xFFFFFFFF), hundido = Color(0xFFF4F7F7),
            tinta = Color(0xFF0F1E24), tinta2 = Color(0xFF33454B), tinta3 = Color(0xFF56686F),
            linea = Color(0xFFE3E9EA), linea2 = Color(0xFFD7DFE1),
            killa = Color(0xFF0F5C70), sobreKilla = Color(0xFFFFFFFF), killaSuave = Color(0xFFDCEFEF),
            luna = Color(0xFFF2A81E), lunaSuave = Color(0xFFFFF4D6),
            ok = Color(0xFF1F7F55), okSuave = Color(0xFFDFF2E8), aviso = Color(0xFFA66508), avisoSuave = Color(0xFFFCEFD6),
            mal = Color(0xFFC42839), malSuave = Color(0xFFFBE3E6), info = Color(0xFF2763A6), infoSuave = Color(0xFFE0ECF9),
            severidades = listOf(
                Color(0xFF4E8E77), Color(0xFF7E9A38), Color(0xFFB8820E), Color(0xFFE0642A), Color(0xFFC42839),
            ),
            sobreSeveridadBaja = Color(0xFF121829), sobreSeveridadAlta = Color(0xFFFFFFFF),
        )

        /** Cabina (2026-12-02): la del panel en oscuro. Casi negro, menta solo en la acción y luna en lo vivo. */
        val oscura = Paleta(
            marco = Color(0xFF0B0D0E), fondo = Color(0xFF111315),
            superficie = Color(0xFF17191B), hundido = Color(0xFF1E2124),
            tinta = Color(0xFFF2F4F5), tinta2 = Color(0xFFC4C9CC), tinta3 = Color(0xFF8C9499),
            linea = Color(0xFF24282B), linea2 = Color(0xFF2C3134),
            killa = Color(0xFF9FE6D6), sobreKilla = Color(0xFF05211B), killaSuave = Color(0xFF1F2A2A),
            luna = Color(0xFFF2A81E), lunaSuave = Color(0xFF1F1D16),
            ok = Color(0xFF4CC08A), okSuave = Color(0xFF14261D), aviso = Color(0xFFE2B341), avisoSuave = Color(0xFF2A2416),
            mal = Color(0xFFEF5D68), malSuave = Color(0xFF2C1A1C), info = Color(0xFF6EAAEA), infoSuave = Color(0xFF172333),
            severidades = listOf(
                Color(0xFF62B293), Color(0xFFA9C46A), Color(0xFFE2B341), Color(0xFFF08A4B), Color(0xFFEF5D68),
            ),
            sobreSeveridadBaja = Color(0xFF0B0D0E), sobreSeveridadAlta = Color(0xFF0B0D0E),
        )
    }
}
