package pe.killauru.app.mapa.ui

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import pe.killauru.app.comun.ui.FondoPantalla

/** FR-049: pantalla de detalle de una anomalía seleccionada en el mapa. */
@Composable
internal fun DetallePantalla(
    anomaliaId: String,
    onVolver: () -> Unit = {},
) {
    FondoPantalla {
        Column(
            modifier = Modifier.fillMaxSize().padding(16.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
        ) {
            Text("Detalle de anomalía", style = MaterialTheme.typography.headlineLarge)
            Spacer(Modifier.height(8.dp))
            Text("ID: $anomaliaId", style = MaterialTheme.typography.bodyLarge)
            Spacer(Modifier.height(16.dp))
            OutlinedButton(onClick = onVolver) { Text("Volver", style = MaterialTheme.typography.labelLarge) }
        }
    }
}
