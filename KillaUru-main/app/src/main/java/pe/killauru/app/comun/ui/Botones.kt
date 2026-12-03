package pe.killauru.app.comun.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import pe.killauru.app.comun.ui.tema.KillaUruTema

private val FORMA = RoundedCornerShape(18.dp)
private const val ALTO_DP = 60 // Cabina: botones grandes, fáciles de tocar aunque el vehículo salte

/**
 * Botón principal a todo el ancho (prototipo `.btn-primary.btn-xl`), en menta (killa) como toda acción de Cabina.
 * `peligro = true`: rojo, para acciones que no se pueden deshacer (`.btn-danger`).
 */
@Composable
internal fun BotonPrincipal(
    texto: String,
    alPulsar: () -> Unit,
    modifier: Modifier = Modifier,
    habilitado: Boolean = true,
    peligro: Boolean = false,
) {
    val paleta = KillaUruTema.paleta
    val colores = when {
        peligro -> ButtonDefaults.buttonColors(containerColor = paleta.mal, contentColor = paleta.sobreSeveridadAlta)
        else -> ButtonDefaults.buttonColors()
    }
    Button(
        onClick = alPulsar,
        enabled = habilitado,
        shape = FORMA,
        colors = colores,
        modifier = modifier.fillMaxWidth().heightIn(min = ALTO_DP.dp),
    ) { Text(texto, style = MaterialTheme.typography.labelLarge) }
}

/** Botón secundario con borde (prototipo `.btn-ghost.btn-xl`). */
@Composable
internal fun BotonSecundario(texto: String, alPulsar: () -> Unit, modifier: Modifier = Modifier) {
    OutlinedButton(
        onClick = alPulsar,
        shape = FORMA,
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
        modifier = modifier.fillMaxWidth().heightIn(min = ALTO_DP.dp),
    ) { Text(texto, style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.onSurface) }
}
