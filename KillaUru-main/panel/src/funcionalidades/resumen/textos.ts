// T074 — textos de la pantalla Resumen (FR-015…FR-020)
export const TEXTOS_RESUMEN = {
  cargando: {
    indicadores: 'Cargando indicadores…',
    franja: 'Cargando franja…',
    ultimosCambios: 'Cargando cambios…',
    atencion: 'Cargando elementos de atención…',
  },
  vacio: {
    indicadores: 'Aún no hay indicadores calculados.',
    franja: 'No hay anomalías activas en el corredor.',
    ultimosCambios: 'Sin cambios recientes.',
    atencion: 'Nada requiere atención ahora.',
  },
  error: {
    indicadores: 'No se pudo cargar los indicadores.',
    franja: 'No se pudo cargar la franja.',
    ultimosCambios: 'No se pudo cargar los cambios.',
    atencion: 'No se pudo cargar los elementos de atención.',
  },
  atencion: {
    porRevisar: 'Puntos descartados con reportes nuevos',
    porRevisarDetalle: '3 o más vehículos en 7 días',
    pendientes: 'Esperan confirmación',
    revision: 'Revisión mensual de privilegios',
    revisionVencida: 'Vencida',
    estado: 'Estado del servicio',
    estadoDetalle: 'Página pública de UptimeRobot',
    temas: (numero: number) => `${numero} ${numero === 1 ? 'tema' : 'temas'}`,
  },
  indicadores: {
    variacionSufijo: 'vs. 7 d previos',
    sinCalcular: 'Sin calcular',
  },
  grafico: {
    titulo: 'Eventos válidos por día',
    subtitulo: 'La línea punteada es el periodo anterior.',
    periodoActual: 'Período actual',
    periodoAnterior: 'Período anterior',
  },
  panelesTecnicos: 'Paneles técnicos',
  ultimosCambios: {
    titulo: 'Últimos cambios de estado',
    subtitulo: 'Qué le pasó a cada anomalía y quién lo hizo. Hora de Lima.',
    pie: 'Lo hecho por personas también queda en la auditoría.',
    sistema: 'sistema',
  },
  franjaCorredor: 'Anomalías activas a lo largo del corredor',
  perfil: {
    subtitulo: 'Altitud en metros y anomalías activas por kilómetro.',
    fuente: 'Fuente: reportes de la app KillaUru. Altitud: SRTM 90 m (NASA) cada 2 km. Cada franja de abajo es un tramo de 10 km.',
  },
  descripcion: (dia: string) => `Corredor PE-28A, de Pisco a Ayacucho. ${dia}, hora de Lima.`,
  selector: {
    dias7: '7 d',
    dias14: '14 d',
    dias30: '30 d',
  },
}
