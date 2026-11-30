package pe.killauru.app.sesion.dominio

/** FR-001, FR-007: términos y aviso de privacidad vigentes en el APK (`assets/legal/textos.json`), con su versión. */
internal data class TextosLegales(
    val terminosVersion: String,
    val politicaVersion: String,
    val terminosTexto: String,
    val politicaTexto: String,
)
