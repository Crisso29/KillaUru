package pe.killauru.app.sesion.ui

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import pe.killauru.app.R
import androidx.compose.foundation.layout.ColumnScope
import pe.killauru.app.comun.ui.BotonPrincipal
import pe.killauru.app.comun.ui.tema.KillaUruTema
import pe.killauru.app.comun.ui.tema.Paleta

/**
 * Colores de la escena en Cabina: el cielo va del marco casi negro al tono de las tarjetas, sin el azul noche de antes.
 * El logo conserva sus propios colores. Son fijos porque la app es siempre oscura.
 */
internal object ColoresBienvenida {
    val cielo = listOf(Paleta.oscura.marco, Paleta.oscura.superficie)
    val suelo = Paleta.oscura.marco
}

/**
 * FR-001 (prototipo «Bienvenida»): la luciérnaga-marcador alumbra la vía en el 61,8 % superior; el mensaje y un único
 * botón viven en el 38,2 % inferior. Sin registro obligatorio aquí.
 */
@Composable
internal fun BienvenidaPantalla(onComenzar: () -> Unit) {
    Column(Modifier.fillMaxSize().background(ColoresBienvenida.suelo)) {
        Portada()
        Lema(onComenzar)
    }
}

/** Lema, explicación y «Empezar» en la parte de abajo (0,382). */
@Composable
private fun ColumnScope.Lema(onComenzar: () -> Unit) {
    Column(
        modifier = Modifier.weight(0.382f).fillMaxWidth().padding(horizontal = 21.dp, vertical = 21.dp),
        verticalArrangement = Arrangement.spacedBy(13.dp),
    ) {
        val paleta = KillaUruTema.paleta
        Text("Baches avisados a tiempo.", style = MaterialTheme.typography.displayMedium, color = paleta.tinta,
            modifier = Modifier.semantics { heading() })
        Text("Tu celular los detecta solo mientras manejas por la Vía Los Libertadores. Entre todos armamos el mapa.",
            style = MaterialTheme.typography.bodyLarge, color = paleta.tinta2)
        Box(Modifier.weight(1f))
        BotonPrincipal("Empezar", onComenzar)
    }
}

/** Cielo nocturno con el logo en la proporción áurea de arriba (0,618), como el prototipo. */
@Composable
private fun ColumnScope.Portada() {
    Box(Modifier.weight(0.618f).fillMaxWidth().background(Brush.verticalGradient(ColoresBienvenida.cielo)), contentAlignment = Alignment.Center) {
        Image(
            painter = painterResource(R.drawable.logo_senal),
            contentDescription = "KillaUru: una luciérnaga con forma de marcador alumbra la vía entre montañas",
            modifier = Modifier.size(233.dp),
        )
    }
}
