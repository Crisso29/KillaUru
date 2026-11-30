package pe.killauru.app.deteccion.dominio

/** FR-070 (2026-11-30): la versión del modelo con el que la detección clasifica ahora, la que se muestra en Ajustes. */
internal fun interface ModeloEnUso {
    fun version(): String
}
