package pe.killauru.app.mapa.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Snackbar
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import pe.killauru.app.comun.ui.tema.KillaUruTema

/** T129 / FR-049, FR-051, RN-08: banner «Estás fuera del tramo demo», una vez por viaje. */
@Composable
internal fun AvisoDemoUi(visible: Boolean, alDescartar: () -> Unit, modifier: Modifier = Modifier) {
    if (!visible) return
    Snackbar(
        modifier = modifier,
        action = { TextButton(onClick = alDescartar) { Text("OK") } },
        containerColor = KillaUruTema.paleta.superficie,
        contentColor = KillaUruTema.paleta.tinta,
    ) {
        Text("Estás fuera del tramo demo", style = MaterialTheme.typography.bodyLarge)
    }
}
