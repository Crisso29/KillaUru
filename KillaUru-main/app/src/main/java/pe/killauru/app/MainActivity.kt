package pe.killauru.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.lifecycle.lifecycleScope
import dagger.hilt.android.AndroidEntryPoint
import kotlinx.coroutines.launch
import pe.killauru.app.comun.ui.NavGrafo
import pe.killauru.app.comun.ui.tema.KillaUruTema
import pe.killauru.app.deteccion.datos.EncendedorDeteccion
import javax.inject.Inject

/** T024: punto de entrada Android; Compose + NavGrafo. */
@AndroidEntryPoint
internal class MainActivity : ComponentActivity() {
    @Inject lateinit var encendedor: EncendedorDeteccion

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            KillaUruTema {
                NavGrafo(PantallasReales)
            }
        }
    }

    /** FR-009, HU-01: cada vez que la app vuelve al frente (también tras dar un permiso) se enciende la detección si toca. */
    override fun onResume() {
        super.onResume()
        lifecycleScope.launch { encendedor.encenderSiCorresponde() }
    }
}
