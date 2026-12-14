import type { VistaId } from '../types'

/** Dirección de cada sección. «/» (sin sección) deja la última sección que se estaba usando. */
export const RUTAS: Record<VistaId, string> = {
  hoy: '/hoy',
  tareas: '/tareas',
  enfoque: '/enfoque',
  calendario: '/calendario',
  modulos: '/mis-asignaturas',
  explorador: '/explorador',
  colecciones: '/colecciones',
  mapasmentales: '/mapas-mentales',
  practica: '/practica',
  herramientas: '/herramientas',
}

const TITULOS: Record<VistaId, string> = {
  hoy: 'Hoy',
  tareas: 'Tareas',
  enfoque: 'Enfoque',
  calendario: 'Calendario',
  modulos: 'Mis asignaturas',
  explorador: 'Explorador de códigos',
  colecciones: 'Colecciones',
  mapasmentales: 'Mapas mentales',
  practica: 'Práctica',
  herramientas: 'Herramientas',
}

export const TITULO_APP = 'Prima Lex — tu semestre de Derecho, ordenado'

function normalizar(ruta: string): string {
  return ruta.replace(/\/+$/, '').toLowerCase() || '/'
}

/** Direcciones antiguas que siguen funcionando (enlaces guardados). */
const ALIAS: Record<string, VistaId> = { '/modulos': 'modulos', '/mis-ramos': 'modulos' }

/** La sección que pide la dirección, o null si no es una sección. */
export function vistaDeRuta(ruta: string): VistaId | null {
  const r = normalizar(ruta)
  if (ALIAS[r]) return ALIAS[r]
  for (const [vista, rutaVista] of Object.entries(RUTAS)) if (rutaVista === r) return vista as VistaId
  return null
}

/** «/configuracion» no es una sección: abre la ventana de Configuración sobre la última sección usada. */
export function esRutaConfiguracion(ruta: string): boolean {
  return normalizar(ruta) === '/configuracion'
}

/** ¿La dirección es algo que la app conoce? («/», una sección o Configuración). Lo demás es una página que no existe. */
export function rutaConocida(ruta: string): boolean {
  return normalizar(ruta) === '/' || esRutaConfiguracion(ruta) || vistaDeRuta(ruta) !== null
}

export function tituloDeVista(vista: VistaId): string {
  return `${TITULOS[vista]} · Prima Lex`
}

/** Parámetro de la dirección que guarda la asignatura (o área) abierta en Mis asignaturas:
 *  /mis-asignaturas?asignatura=<id>. Así Atrás vuelve a la lista y recargar deja la asignatura abierta.
 *  Las asignaturas viven en este dispositivo o cuenta: el enlace sirve para volver, no para compartir. */
export const PARAM_ASIGNATURA = 'asignatura'

/** La parte «?…» que corresponde a la sección: el Explorador conserva `codigo` y `art`, Mis asignaturas
 *  lleva `asignatura` si hay una abierta, y en las demás secciones esos datos sobran. */
export function busquedaDeVista(vista: VistaId, busquedaActual: string, asignaturaAbierta: string | null): string {
  const p = new URLSearchParams(busquedaActual)
  if (vista !== 'explorador') {
    p.delete('codigo')
    p.delete('art')
  }
  p.delete(PARAM_ASIGNATURA)
  if (vista === 'modulos' && asignaturaAbierta) p.set(PARAM_ASIGNATURA, asignaturaAbierta)
  const s = p.toString()
  return s ? `?${s}` : ''
}
