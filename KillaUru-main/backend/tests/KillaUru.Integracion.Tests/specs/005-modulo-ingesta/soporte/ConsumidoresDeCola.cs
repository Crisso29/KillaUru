using KillaUru.Ingesta.Infrastructure;
using Microsoft.Extensions.DependencyInjection;

namespace KillaUru.Integracion.Tests.Ingesta;

/// <summary>
/// Quita el trabajador y el barredor de Ingesta: la API acepta lotes y nadie los procesa. Sirve para llenar la
/// cola (503 `saturado`) y para dejar el servidor «caído» con todo Recibido (reinicio, EQ-09).
/// </summary>
internal static class ConsumidoresDeCola
{
    internal static void Quitar(IServiceCollection servicios)
    {
        var consumidores = new[] { typeof(ProcesadorEventosBackgroundService), typeof(BarredorBackgroundService) };
        foreach (var registro in servicios.Where(s => consumidores.Contains(s.ImplementationType)).ToArray())
        {
            servicios.Remove(registro);
        }
    }
}
