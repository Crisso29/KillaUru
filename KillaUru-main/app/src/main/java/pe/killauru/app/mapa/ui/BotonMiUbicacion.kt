package pe.killauru.app.mapa.ui

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.MyLocation
import androidx.compose.material3.Icon
import androidx.compose.material3.SmallFloatingActionButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier

/**
 * T132 · FR-079: «Mi ubicación», como en un mapa de navegación. Aparece solo cuando el mapa dejó de seguirte
 * (lo moviste con el dedo); al tocarlo vuelve a seguirte.
 */
@Composable
internal fun BotonMiUbicacion(visible: Boolean, alTocar: () -> Unit, modifier: Modifier = Modifier) {
    if (!visible) return
    SmallFloatingActionButton(onClick = alTocar, modifier = modifier) {
        Icon(Icons.Filled.MyLocation, contentDescription = "Mi ubicación")
    }
}
