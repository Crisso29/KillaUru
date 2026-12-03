package pe.killauru.app.sesion.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import pe.killauru.app.comun.ui.BotonPrincipal
import pe.killauru.app.comun.ui.BotonSecundario
import pe.killauru.app.comun.ui.Chevron
import pe.killauru.app.comun.ui.IconosKillaUru
import pe.killauru.app.comun.ui.tema.KillaUruTema

/** A dónde llevan las acciones de la pestaña «Cuenta»: perfil y cerrar sesión con cuenta; crear o entrar sin ella. */
internal class AccionesCuenta(
    val verPerfil: () -> Unit = {},
    val crear: () -> Unit = {},
    val iniciarSesion: () -> Unit = {},
    val cerrarSesion: () -> Unit = {},
)

private val FORMA = RoundedCornerShape(20.dp) // Cabina: tarjeta de 20, un tono sobre el marco

/**
 * Lo primero de la pestaña «Cuenta» (lienzo «B · Cuenta»). Con sesión, la entrada a Mi perfil (el correo vive en el
 * servidor, por eso se ve allí). Sin sesión, qué gana con una cuenta gratis (FR-060) y cómo crearla o entrar.
 */
@Composable
internal fun TarjetaCuenta(conCuenta: Boolean, cuenta: AccionesCuenta) {
    if (conCuenta) TarjetaPerfil(cuenta.verPerfil) else TarjetaSinCuenta(cuenta)
}

@Composable
private fun TarjetaPerfil(alPulsar: () -> Unit) {
    val paleta = KillaUruTema.paleta
    Row(
        Modifier.fillMaxWidth().background(paleta.superficie, FORMA).border(1.dp, paleta.linea, FORMA)
            .clickable(onClick = alPulsar).padding(18.dp),
        horizontalArrangement = Arrangement.spacedBy(14.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.size(56.dp).background(paleta.killaSuave, CircleShape).border(2.dp, paleta.killa, CircleShape),
            contentAlignment = Alignment.Center) {
            Icon(IconosKillaUru.de("user"), contentDescription = null, tint = paleta.killa, modifier = Modifier.size(26.dp))
        }
        Column(Modifier.weight(1f)) {
            Text("Mi perfil", style = MaterialTheme.typography.titleLarge)
            Text("Conductor registrado · Tu correo y tus datos", style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Chevron()
    }
}

@Composable
private fun TarjetaSinCuenta(cuenta: AccionesCuenta) {
    val paleta = KillaUruTema.paleta
    Column(
        Modifier.fillMaxWidth().background(paleta.superficie, FORMA).border(2.dp, paleta.killa, FORMA).padding(18.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Text("Estás usando KillaUru sin cuenta", style = MaterialTheme.typography.titleLarge)
        Text("Ves solo Ayacucho – Vinchos (65 km). Con una cuenta gratis ves los 333 km, te avisamos antes de cada " +
            "bache y guardas tus viajes en tu celular.", style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant)
        BotonPrincipal("Crear cuenta gratis", cuenta.crear)
        BotonSecundario("Iniciar sesión", cuenta.iniciarSesion)
    }
}
