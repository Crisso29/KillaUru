package pe.killauru.grabador

import org.junit.Assert.assertEquals
import org.junit.Test

/** Cada fila de gps.csv, ahora con la altitud por si acaso (trabajos futuros: subidas, bajadas). AAA. */
class FixGpsTest {

    @Test
    fun `el encabezado trae altitud y su precision al final`() {
        // Arrange / Act
        val encabezado = EscritorCsv.Tipo.GPS.encabezado
        // Assert
        assertEquals("t_ns,utc_ms,lat,lon,precision_m,velocidad_ms,rumbo,altitud_m,precision_altitud_m", encabezado)
    }

    @Test
    fun `una fila con altitud la escribe en metros`() {
        // Arrange
        val fix = FixGps(1L, 2L, -13.1441, -74.229, 4.5f, 6.7f, 58f, altitudM = 2761.3, precisionAltitudM = 9.2f)
        // Act
        val fila = fix.filaCsv()
        // Assert
        assertEquals("1,2,-13.1441,-74.229,4.5,6.7,58.0,2761.3,9.2", fila)
    }

    @Test
    fun `sin altitud deja las columnas vacias, no un cero falso`() {
        // Arrange
        val fix = FixGps(1L, 2L, -13.1441, -74.229, 4.5f, 0f, 0f, altitudM = null, precisionAltitudM = null)
        // Act
        val fila = fix.filaCsv()
        // Assert
        assertEquals("1,2,-13.1441,-74.229,4.5,0.0,0.0,,", fila)
    }
}
