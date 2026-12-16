// Registro de cambios visible para los usuarios (botón "Novedades" del menú lateral).
// Al publicar un cambio, agregar una entrada ARRIBA y actualizar la fecha (ISO) de la primera.
export interface Novedad {
  fecha: string // AAAA-MM-DD
  titulo: string
  cambios: string[]
}

export const NOVEDADES: Novedad[] = [
  {
    fecha: '2026-12-16',
    titulo: 'Informe de situación',
    cambios: [
      'Nuevo informe con las mismas métricas del panorama general, calculado con datos actualizados.',
      'Cada usuario ve solo lo que le corresponde: el administrador ve todo (o una localidad a elección) y el resto, sus localidades.',
      'Se puede descargar en PDF desde el botón de la página.',
    ],
  },
  {
    fecha: '2026-11-12',
    titulo: 'Informe panorama para municipios',
    cambios: ['Informe fijo con el panorama general al 12 de noviembre, con descarga en PDF (solo administradores).'],
  },
  {
    fecha: '2026-11-06',
    titulo: 'Recuperación de contraseña',
    cambios: [
      'Desde el ingreso se puede pedir un enlace por correo para elegir una clave nueva.',
      'El contexto socioeconómico del hogar se oculta por ahora del perfil del niño o niña.',
    ],
  },
  {
    fecha: '2026-10-19',
    titulo: 'Anulación de registros',
    cambios: [
      'Los niños, niñas y evaluaciones anulados dejan de contar en los tableros y los indicadores.',
      'Administradores y coordinadores pueden anular y restaurar, siempre con un motivo.',
    ],
  },
  {
    fecha: '2026-10-14',
    titulo: 'App instalable y diseño para celular',
    cambios: [
      'La aplicación se adapta al celular y se puede instalar en la pantalla de inicio.',
      'Nueva paleta de colores y logo de Primeros Pasos.',
    ],
  },
  {
    fecha: '2026-10-06',
    titulo: 'Métricas unificadas',
    cambios: [
      'Niños, Dashboard e Indicadores muestran los mismos números, contando niños según su última evaluación.',
      'Nueva cifra de niños no aprobados que aún no fueron reevaluados.',
    ],
  },
]

export const ULTIMA_ACTUALIZACION = NOVEDADES[0].fecha

export const formatFechaNovedad = (iso: string) =>
  new Date(iso + 'T12:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })
