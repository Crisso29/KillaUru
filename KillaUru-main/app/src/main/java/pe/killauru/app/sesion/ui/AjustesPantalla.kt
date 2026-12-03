package pe.killauru.app.sesion.ui

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import pe.killauru.app.R
import pe.killauru.app.actualizador.ui.TextosDescarga
import pe.killauru.app.comun.ui.BotonSecundario
import pe.killauru.app.comun.ui.FilaAjuste
import pe.killauru.app.comun.ui.FondoPantalla
import pe.killauru.app.comun.ui.IconosKillaUru
import pe.killauru.app.comun.ui.TituloSeccion
import pe.killauru.app.comun.ui.tema.FuenteDatos

/**
 * Pestaña «Cuenta» (lienzo «B · Cuenta»; FR-005, FR-007, FR-008, FR-060, FR-069): arriba tu cuenta o la invitación a
 * crearla; debajo todo lo configurable (detección, mapa sin conexión, privacidad); al final, «Cerrar sesión».
 */
@Composable
internal fun AjustesPantalla(
    onVerTerminos: () -> Unit = {},
    cuenta: AccionesCuenta = AccionesCuenta(),
    viewModel: AjustesViewModel = hiltViewModel(),
) {
    val estado by viewModel.estado.collectAsState()
    LaunchedEffect(Unit) { viewModel.recargar() } // al volver de iniciar o cerrar sesión
    FondoPantalla {
        Column(Modifier.verticalScroll(rememberScrollState()).padding(horizontal = 21.dp, vertical = 13.dp)) {
            Text("Cuenta", style = MaterialTheme.typography.headlineLarge,
                modifier = Modifier.padding(bottom = 13.dp).semantics { heading() })
            TarjetaCuenta(estado.conCuenta, cuenta)
            Deteccion(estado, viewModel)
            MapaSinConexion(estado, viewModel)
            Privacidad(estado, onVerTerminos)
            if (estado.conCuenta) BotonSecundario("Cerrar sesión", cuenta.cerrarSesion, Modifier.padding(top = 21.dp))
        }
    }
}

@Composable
private fun Deteccion(estado: EstadoAjustes, viewModel: AjustesViewModel) {
    var eligiendo by rememberSaveable { mutableStateOf(false) }
    TituloSeccion("Detección")
    FilaAjuste("Mi vehículo", detalle = "Solo Liviano detecta y envía", alPulsar = { eligiendo = !eligiendo }) {
        Text(estado.categoria?.textos()?.nombre ?: "Sin elegir", color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
    if (eligiendo) {
        SelectorVehiculo(estado.categoria) { viewModel.cambiarCategoria(it); eligiendo = false }
    }
    FilaAjuste("Solo ver el mapa", detalle = "No detecta ni envía. Sigues viendo el mapa y las alertas.",
        alPulsar = { viewModel.cambiarSoloVerMapa(!estado.soloVerMapa) }) {
        Switch(checked = estado.soloVerMapa, onCheckedChange = viewModel::cambiarSoloVerMapa)
    }
    FilaAjuste("Modelo de detección", detalle = "Se actualiza con Wi-Fi, nunca a mitad de un viaje") {
        Text(estado.modeloVersion?.let { "v$it" } ?: "—", fontFamily = FuenteDatos, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun MapaSinConexion(estado: EstadoAjustes, viewModel: AjustesViewModel) {
    TituloSeccion("Mapa sin conexión")
    FilaAjuste("Corredor PE-28A", detalle = textoMapa(estado))
    FilaAjuste("Usar datos móviles", detalle = "Para descargar sin Wi-Fi",
        alPulsar = { viewModel.cambiarUsarDatosMoviles(!estado.usarDatosMoviles) }) {
        Switch(checked = estado.usarDatosMoviles, onCheckedChange = viewModel::cambiarUsarDatosMoviles)
    }
}

@Composable
private fun Privacidad(estado: EstadoAjustes, onVerTerminos: () -> Unit) {
    val abrir = LocalUriHandler.current
    val urlEstado = stringResource(R.string.url_estado_servicio)
    TituloSeccion("Privacidad")
    FilaAjuste("Términos y privacidad", detalle = textoAceptacion(estado), alPulsar = onVerTerminos)
    FilaAjuste("Estado del servicio", detalle = "¿Funciona KillaUru ahora?", alPulsar = { abrir.openUri(urlEstado) }) {
        Icon(IconosKillaUru.de("ext"), contentDescription = "Abre en el navegador", modifier = Modifier.size(18.dp),
            tint = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

/** «Descargado · versión 1 · 2,4 MB» si el mapa está en el celular (FR-044). */
internal fun textoMapa(estado: EstadoAjustes): String {
    val version = estado.mapaVersion ?: return "Aún no descargado"
    return listOf("Descargado", "versión $version", TextosDescarga.peso(estado.mapaBytes)).filter { it.isNotEmpty() }.joinToString(" · ")
}

/** «Aceptaste la v1.2 el 14 oct 2026» (FR-007), en hora de Lima. */
internal fun textoAceptacion(estado: EstadoAjustes): String {
    val version = estado.terminosVersion ?: return "Aún no aceptados"
    val fecha = estado.terminosAceptadoUtcMs?.let { FechaCorta.deUtcMs(it) } ?: return "Aceptaste la v$version"
    return "Aceptaste la v$version el $fecha"
}
