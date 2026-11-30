package pe.killauru.app.sesion.ui

import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.hilt.navigation.compose.hiltViewModel
import pe.killauru.app.comun.ui.PantallaApp

/**
 * FR-007 (2026-11-30): desde Ajustes, «Términos y privacidad» muestra lo que el conductor ya aceptó y cuándo. Solo
 * lectura: aceptar se hace en el primer uso, y si la versión cambia la app lo pide otra vez.
 */
@Composable
internal fun TerminosAceptadosRuta(alVolver: () -> Unit, viewModel: TerminosAceptadosViewModel = hiltViewModel()) {
    val aceptacion by viewModel.aceptacion.collectAsState()
    val textos = viewModel.textos
    PantallaApp(titulo = "Términos y privacidad", alVolver = alVolver) {
        BloqueLegal("info", "Términos de uso", textos.terminosTexto)
        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
        BloqueLegal("shield", "Aviso de privacidad", textos.politicaTexto)
        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
        Text(aceptacion, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}
