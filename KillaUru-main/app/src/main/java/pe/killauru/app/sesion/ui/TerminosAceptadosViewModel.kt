package pe.killauru.app.sesion.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import pe.killauru.app.sesion.dominio.RepositorioPreferencias
import pe.killauru.app.sesion.dominio.TextosLegales
import javax.inject.Inject

/** FR-007 (2026-11-30): los textos legales del APK y cuándo los aceptó el conductor, para releerlos desde Ajustes. */
@HiltViewModel
internal class TerminosAceptadosViewModel @Inject constructor(
    private val prefs: RepositorioPreferencias,
    val textos: TextosLegales,
) : ViewModel() {

    private val _aceptacion = MutableStateFlow("")
    /** El mismo texto que la fila de Ajustes: «Aceptaste la v1.2 el 30 nov 2026». */
    val aceptacion: StateFlow<String> = _aceptacion

    init {
        viewModelScope.launch {
            _aceptacion.value = textoAceptacion(
                EstadoAjustes(terminosVersion = prefs.obtenerTerminosVersion(), terminosAceptadoUtcMs = prefs.obtenerTerminosAceptadoUtc()),
            )
        }
    }
}
