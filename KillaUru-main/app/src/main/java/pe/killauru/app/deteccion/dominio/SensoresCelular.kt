package pe.killauru.app.deteccion.dominio

/**
 * Qué sensores trae este celular. Sin giroscopio no se detecta: el modelo usa su norma (features 15–17) y recibiría
 * ceros (celulares de entrada como el Galaxy A12, 2026-12-03). La app no avisa nada: simplemente no sube eventos.
 */
internal fun interface SensoresCelular {
    fun tieneGiroscopio(): Boolean
}
