package pe.killauru.app.comun.ui

import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable

/** Las tres pestañas: su ruta, su ícono del prototipo y su nombre. «Cuenta» lleva la persona de Mi perfil. */
internal enum class PestanaBarra(val ruta: Rutas, val icono: String, val texto: String) {
    MAPA(Rutas.Mapa, "map", "Mapa"),
    VIAJES(Rutas.Historial, "hist", "Mis viajes"),
    CUENTA(Rutas.Ajustes, "user", "Cuenta"),
}

/** FR-008: barra de navegación inferior con Mapa, Mis viajes y Cuenta. */
@Composable
internal fun BarraInferior(
    rutaActual: String,
    onMapa: () -> Unit,
    onHistorial: () -> Unit,
    onAjustes: () -> Unit,
) {
    NavigationBar {
        ElementoBarra(PestanaBarra.MAPA, rutaActual, onMapa)
        ElementoBarra(PestanaBarra.VIAJES, rutaActual, onHistorial)
        ElementoBarra(PestanaBarra.CUENTA, rutaActual, onAjustes)
    }
}

@Composable
private fun androidx.compose.foundation.layout.RowScope.ElementoBarra(
    pestana: PestanaBarra, rutaActual: String, onClick: () -> Unit,
) {
    NavigationBarItem(selected = rutaActual == pestana.ruta.ruta, onClick = onClick,
        icon = { Icon(IconosKillaUru.de(pestana.icono), contentDescription = pestana.texto) },
        label = { Text(pestana.texto) })
}
