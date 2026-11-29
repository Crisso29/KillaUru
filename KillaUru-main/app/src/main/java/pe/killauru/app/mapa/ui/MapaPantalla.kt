package pe.killauru.app.mapa.ui

import android.content.Context
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import org.maplibre.android.MapLibre
import org.maplibre.android.maps.MapLibreMap
import org.maplibre.android.maps.MapView
import org.maplibre.android.maps.Style
import androidx.compose.foundation.layout.padding
import pe.killauru.app.comun.ui.tema.KillaUruTema

/**
 * FR-040, FR-049, T096: la pestaña Mapa. Sin mapa descargado, «Aún no tienes el mapa»; con él, el mapa base desde el
 * PMTiles del celular (funciona sin señal), la PE-28A y las anomalías vigentes. Tocar una anomalía abre su detalle.
 * T132, T133 · FR-079, FR-080: el punto del conductor con la cámara que lo sigue, «Mi ubicación» y la vista que
 * sobrevive al giro del celular (vertical u horizontal).
 */
@Composable
internal fun MapaPantalla(viewModel: MapaViewModel = hiltViewModel(), onDetalle: (String) -> Unit = {}) {
    val mapa by viewModel.mapa.collectAsState()
    when (val estado = mapa) {
        EstadoMapaUi.Cargando -> Box(Modifier.fillMaxSize())
        EstadoMapaUi.SinMapa -> SinMapaRuta(alListo = viewModel::cargar)
        is EstadoMapaUi.ConMapa -> MapaBase(estado, viewModel, onDetalle)
    }
}

@Composable
private fun MapaBase(mapa: EstadoMapaUi.ConMapa, vm: MapaViewModel, onDetalle: (String) -> Unit) {
    val context = LocalContext.current
    val colores = coloresMapa()
    val vista = remember { MapLibre.getInstance(context); MapView(context) }
    var listo by remember { mutableStateOf<Pair<MapLibreMap, Style>?>(null) }
    CicloMapa(LocalLifecycleOwner.current.lifecycle, vista)
    LaunchedEffect(mapa.estilo) {
        vista.getMapAsync { mapLibre ->
            mapLibre.setStyle(Style.Builder().fromJson(mapa.estilo)) { cargado ->
                CapasMapa.agregarVia(cargado, mapa.via, colores)
                prepararVista(context, mapLibre, cargado, mapa.via, vm)
                listo = mapLibre to cargado
            }
            mapLibre.addOnMapClickListener { punto -> anomaliaEn(mapLibre, punto)?.let(onDetalle) != null }
        }
    }
    CapasActivas(listo?.second, vm, colores)
    SeguirAlPedirlo(listo?.first, vm)
    VistaConControles(vista, vm, UbicacionMapa.hayPermiso(context))
}

/**
 * Enciende el punto del conductor y pone la cámara: donde estaba antes de girar el celular o, la primera vez, toda la
 * vía. Cada vez que la cámara se detiene se recuerda dónde mira (FR-080). El mapa no sale de la franja descargada.
 */
private fun prepararVista(context: Context, mapa: MapLibreMap, estilo: Style, via: List<Pair<Double, Double>>, vm: MapaViewModel) {
    UbicacionMapa.activar(context, mapa, estilo, alDejarDeSeguir = vm::dejarDeSeguir)
    val inicio = vm.vistaInicial(UbicacionMapa.hayPermiso(context))
    inicio.camara?.let { UbicacionMapa.volverA(mapa, it) } ?: CapasMapa.encuadrar(mapa, via)
    if (inicio.seguir) UbicacionMapa.seguir(mapa)
    LimitesMapa.aplicar(mapa, via) { vm.siguiendo.value }
    mapa.addOnCameraIdleListener { UbicacionMapa.camaraDe(mapa)?.let(vm::recordarCamara) }
}

@Composable
private fun CapasActivas(estilo: Style?, vm: MapaViewModel, colores: ColoresMapa) {
    val anomalias by vm.anomalias.collectAsState()
    val tramosDemo by vm.tramosDemo.collectAsState()
    LaunchedEffect(estilo, anomalias) { estilo?.let { CapasMapa.ponerAnomalias(it, anomalias, colores) } }
    LaunchedEffect(estilo, tramosDemo) { estilo?.let { CapasMapa.ponerZonaDemo(it, tramosDemo, colores.zonaDemo) } }
}

/** «Mi ubicación» vuelve a seguir; el primer seguimiento lo pone [prepararVista]. */
@Composable
private fun SeguirAlPedirlo(mapa: MapLibreMap?, vm: MapaViewModel) {
    val siguiendo by vm.siguiendo.collectAsState()
    LaunchedEffect(siguiendo) { if (siguiendo) mapa?.let(UbicacionMapa::seguir) }
}

/** El botón y el aviso van apilados abajo: en vertical y en horizontal ninguno tapa al otro. */
@Composable
private fun VistaConControles(vista: MapView, vm: MapaViewModel, hayPermiso: Boolean) {
    val siguiendo by vm.siguiendo.collectAsState()
    val avisoFueraDemo by vm.avisoFueraDemo.collectAsState()
    Box(Modifier.fillMaxSize()) {
        AndroidView(factory = { vista }, modifier = Modifier.fillMaxSize())
        Column(
            Modifier.align(Alignment.BottomCenter).fillMaxWidth().padding(16.dp),
            horizontalAlignment = Alignment.End,
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            BotonMiUbicacion(visible = hayPermiso && !siguiendo, alTocar = vm::seguirme)
            AvisoDemoUi(visible = avisoFueraDemo, alDescartar = vm::descartarAvisoFueraDemo)
        }
    }
}

/** El id de la anomalía bajo el dedo, si la hay. */
private fun anomaliaEn(mapa: MapLibreMap, punto: org.maplibre.android.geometry.LatLng): String? =
    mapa.queryRenderedFeatures(mapa.projection.toScreenLocation(punto), CapasMapa.CAPA_ANOMALIAS)
        .firstOrNull()?.getStringProperty("id")

@Composable
private fun coloresMapa(): ColoresMapa {
    val paleta = KillaUruTema.paleta
    return ColoresMapa(via = paleta.killa.toArgb(), bordeVia = paleta.luna.toArgb(), contorno = paleta.superficie.toArgb(),
        severidades = paleta.severidades.map { it.toArgb() }, zonaDemo = paleta.info.toArgb())
}

@Composable
private fun CicloMapa(lifecycle: Lifecycle, mapView: MapView) {
    DisposableEffect(lifecycle) {
        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_START -> mapView.onStart()
                Lifecycle.Event.ON_RESUME -> mapView.onResume()
                Lifecycle.Event.ON_PAUSE -> mapView.onPause()
                Lifecycle.Event.ON_STOP -> mapView.onStop()
                Lifecycle.Event.ON_DESTROY -> mapView.onDestroy()
                else -> Unit
            }
        }
        lifecycle.addObserver(observer)
        onDispose { lifecycle.removeObserver(observer); mapView.onDestroy() }
    }
}
