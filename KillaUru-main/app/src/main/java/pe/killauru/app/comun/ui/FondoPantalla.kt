package pe.killauru.app.comun.ui

import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier

/**
 * Fondo de una pantalla completa en Cabina: el marco casi negro, igual en todas. Las tarjetas y los campos van un tono
 * arriba (superficie) para que se distingan.
 */
@Composable
internal fun FondoPantalla(modifier: Modifier = Modifier, contenido: @Composable () -> Unit) {
    Surface(modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background, content = contenido)
}
