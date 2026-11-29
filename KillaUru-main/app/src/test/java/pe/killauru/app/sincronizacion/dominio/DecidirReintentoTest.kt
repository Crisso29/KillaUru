package pe.killauru.app.sincronizacion.dominio

import java.time.Duration
import kotlin.test.Test
import kotlin.test.assertEquals

/** DT-05 (2026-11-28) · FR-035, FR-036: qué hace la app después de cada lote. */
class DecidirReintentoTest {

    private val decidir = DecidirReintento(PoliticaReintento(listOf(30L, 120, 600, 1800, 7200), 25), ultimoPaso = 4)
    private val exitosa = RespuestaLoteApi.Exitosa(RespuestaLote(emptyList(), emptyList(), emptyList()))

    @Test
    fun `200 sigue con el siguiente lote y reinicia la escalera`() {
        // Act
        val decision = decidir.tras(exitosa, paso = 3, uniforme = 0.5)

        // Assert
        assertEquals(DecisionReintento(espera = null, paso = 0), decision)
    }

    @Test
    fun `503 con Retry-After para y espera ese mínimo más 0 a 25 por ciento`() {
        // Act
        val minimo = decidir.tras(RespuestaLoteApi.Error503(reintentarEn = 30_000), paso = 2, uniforme = 0.0)
        val maximo = decidir.tras(RespuestaLoteApi.Error503(reintentarEn = 30_000), paso = 2, uniforme = 1.0)

        // Assert: nunca antes de lo que pidió el servidor; la escalera no se mueve.
        assertEquals(DecisionReintento(Duration.ofSeconds(30), paso = 2), minimo)
        assertEquals(DecisionReintento(Duration.ofMillis(37_500), paso = 2), maximo)
    }

    @Test
    fun `429 espera su Retry-After`() {
        // Act
        val decision = decidir.tras(RespuestaLoteApi.Error429(reintentarEn = 60_000), paso = 0, uniforme = 0.0)

        // Assert
        assertEquals(Duration.ofSeconds(60), decision.espera)
    }

    @Test
    fun `503 sin Retry-After sube la escalera`() {
        // Act
        val decision = decidir.tras(RespuestaLoteApi.Error503(reintentarEn = null), paso = 0, uniforme = 0.5)

        // Assert
        assertEquals(DecisionReintento(Duration.ofSeconds(30), paso = 1), decision)
    }

    @Test
    fun `error de red o 5xx espera el escalón actual con jitter y pasa al siguiente`() {
        // Act
        val decision = decidir.tras(RespuestaLoteApi.ErrorRed(IllegalStateException("HTTP 500")), paso = 1, uniforme = 0.0)

        // Assert: 2 min − 25 %.
        assertEquals(DecisionReintento(Duration.ofSeconds(90), paso = 2), decision)
    }

    @Test
    fun `en el último escalón se queda en 2 h`() {
        // Act
        val decision = decidir.tras(RespuestaLoteApi.ErrorRed(IllegalStateException()), paso = 4, uniforme = 0.5)

        // Assert
        assertEquals(DecisionReintento(Duration.ofSeconds(7200), paso = 4), decision)
    }

    @Test
    fun `400, 401, 403 y 413 no son saturación - sigue sin tocar la escalera`() {
        // Arrange
        val respuestas = listOf(
            RespuestaLoteApi.Error400("lote_invalido"), RespuestaLoteApi.Error401(null),
            RespuestaLoteApi.Error403(null), RespuestaLoteApi.Error413(null),
        )

        // Act
        val decisiones = respuestas.map { decidir.tras(it, paso = 2, uniforme = 0.5) }

        // Assert
        decisiones.forEach { assertEquals(DecisionReintento(espera = null, paso = 2), it) }
    }
}
