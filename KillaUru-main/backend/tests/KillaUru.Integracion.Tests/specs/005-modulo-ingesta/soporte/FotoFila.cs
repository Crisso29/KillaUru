namespace KillaUru.Integracion.Tests.Ingesta;

/// <summary>Una fila de evento_recibido: lo que marcar puede cambiar (estado, motivo) y todo lo demás como texto.</summary>
internal sealed record FotoFila(short Estado, short? Motivo, string DatosDelSensor);
