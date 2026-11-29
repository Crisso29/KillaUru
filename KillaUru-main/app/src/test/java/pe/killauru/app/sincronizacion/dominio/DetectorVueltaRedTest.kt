package pe.killauru.app.sincronizacion.dominio

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

/** T071 · FR-028: solo cuenta como «volvió la red» el paso de sin red a con red, no cada aviso de Android. */
class DetectorVueltaRedTest {

    @Test
    fun `si ya había red al empezar, el primer aviso no es una vuelta`() {
        // Arrange: Android avisa «hay red» apenas se registra el vigía.
        val detector = DetectorVueltaRed(habiaRed = true)

        // Act
        val volvio = detector.hayRed()

        // Assert
        assertFalse(volvio)
    }

    @Test
    fun `sin red y luego con red es una vuelta`() {
        // Arrange
        val detector = DetectorVueltaRed(habiaRed = true)
        detector.sinRed()

        // Act
        val volvio = detector.hayRed()

        // Assert
        assertTrue(volvio)
    }

    @Test
    fun `dos avisos seguidos de red cuentan una sola vuelta`() {
        // Arrange: el celular pasa de wifi a datos sin quedarse sin red de por medio.
        val detector = DetectorVueltaRed(habiaRed = false)

        // Act
        val avisos = listOf(detector.hayRed(), detector.hayRed())

        // Assert
        assertEquals(listOf(true, false), avisos)
    }
}
