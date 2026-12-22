import type { ArticuloColeccion, Coleccion, DatosAcademicosModulo, EstadoTarjetaRepaso, RegistroPrueba } from '../types'
import { nombreCortoMetadata } from '../data/codigosMetadata'
import { probabilidadRecordar, resultados, TARJETA_NUEVA } from './fsrs'
import { tarjetasDeAsignaturas, type TarjetaDeMazo } from './mazoRepaso'
import { estadoArticulo } from './repasoColeccion'
import { aEstadoFSRS } from './tarjetasApunte'

/** Un solo repaso: junta las tarjetas de los apuntes y los artículos de las Colecciones, que antes se repasaban por
 *  separado. También calcula cuánto recuerdas de verdad (reemplaza al «% de dominio», que solo miraba los juegos y
 *  nunca bajaba). Lógica pura. */

/** «Asignatura» con la que aparecen los artículos guardados en los filtros del repaso. */
export const RAMO_ARTICULOS = '__articulos'
const PREFIJO = 'articulo|'
/** Tarjetas nuevas por sesión: más de 10 de una vez no se alcanzan a fijar y mañana vuelven todas juntas. */
export const NUEVAS_POR_SESION = 10
export const POR_SESION = 20

export interface RefArticulo {
  coleccionId: string
  codigo: ArticuloColeccion['codigo']
  articulo: string
}

const idArticulo = (coleccionId: string, a: Pick<ArticuloColeccion, 'codigo' | 'articulo'>) => `${PREFIJO}${coleccionId}|${a.codigo}|${a.articulo}`

export function refDeTarjeta(id: string): RefArticulo | null {
  if (!id.startsWith(PREFIJO)) return null
  const [, coleccionId, codigo, ...resto] = id.split('|')
  return { coleccionId, codigo: codigo as RefArticulo['codigo'], articulo: resto.join('|') }
}

/** Los artículos guardados como tarjetas. `texto` entrega el contenido si el código ya está descargado. */
export function tarjetasDeColecciones(colecciones: Coleccion[], texto: (ref: RefArticulo) => string = () => ''): TarjetaDeMazo[] {
  return colecciones.flatMap((c) =>
    c.articulos.map((a) => ({
      id: idArticulo(c.id, a),
      tipo: 'articulo' as const,
      frente: `${a.articulo} · ${nombreCortoMetadata(a.codigo)}`,
      reverso: texto({ coleccionId: c.id, codigo: a.codigo, articulo: a.articulo }),
      seccion: c.titulo,
      ramoId: RAMO_ARTICULOS,
      apunteTitulo: c.titulo,
    }))
  )
}

/** El repaso de un artículo en el mismo formato que el de las tarjetas de apuntes; undefined si nunca se repasó. */
function estadoComoTarjeta(a: ArticuloColeccion): EstadoTarjetaRepaso | undefined {
  if (!a.fsrs && a.caja === undefined && a.proximoRepaso === undefined) return undefined
  const e = estadoArticulo(a)
  return {
    caja: a.caja ?? 1,
    proximo: a.proximoRepaso ?? 0,
    aciertos: 0,
    fallos: e.olvidos,
    ultimo: e.ultima ?? 0,
    fase: e.fase,
    estabilidad: e.estabilidad,
    dificultad: e.dificultad,
    olvidos: e.olvidos,
  }
}

/** Estados de tarjetas y artículos en un solo mapa. */
export function unirEstados(repasoApuntes: Record<string, EstadoTarjetaRepaso>, colecciones: Coleccion[]): Record<string, EstadoTarjetaRepaso> {
  const salida = { ...repasoApuntes }
  for (const c of colecciones) {
    for (const a of c.articulos) {
      const e = estadoComoTarjeta(a)
      if (e) salida[idArticulo(c.id, a)] = e
    }
  }
  return salida
}

/** La última vez que cada tarjeta salió en un simulacro. */
function ultimasPruebas(pruebas: Record<string, RegistroPrueba>): Map<string, RegistroPrueba> {
  const m = new Map<string, RegistroPrueba>()
  for (const r of Object.values(pruebas)) {
    const previo = m.get(r.origen)
    if (!previo || r.ultimo > previo.ultimo) m.set(r.origen, r)
  }
  return m
}

export interface Recuerdo {
  total: number
  /** Cuántas has repasado o respondido en un simulacro alguna vez. */
  vistas: number
  /** Cuántas recordarías hoy (suma de probabilidades, redondeada). */
  recuerdas: number
  porcentaje: number
}

/** Probabilidad (0-1) de recordar hoy una tarjeta; null si nunca se ha estudiado. Un simulacro posterior al último
 *  repaso manda: si la fallaste, no la recuerdas; si la acertaste sin haberla repasado, cuenta como un primer «Bien». */
export function probabilidadHoy(estado: EstadoTarjetaRepaso | undefined, prueba: RegistroPrueba | undefined, ahora: number): number | null {
  if (prueba && prueba.ultimo > (estado?.ultimo ?? 0)) {
    if (!prueba.ok) return 0
    if (!estado) return probabilidadRecordar(resultados(TARJETA_NUEVA, prueba.ultimo)[3].estado, ahora)
  }
  return estado ? probabilidadRecordar(aEstadoFSRS(estado), ahora) : null
}

export function calcularRecuerdo(
  tarjetas: { id: string }[],
  estados: Record<string, EstadoTarjetaRepaso>,
  pruebas: Record<string, RegistroPrueba> = {},
  ahora: number = Date.now()
): Recuerdo {
  const ultimas = ultimasPruebas(pruebas)
  let vistas = 0
  let suma = 0
  for (const t of tarjetas) {
    const p = probabilidadHoy(estados[t.id], ultimas.get(t.id), ahora)
    if (p === null) continue
    vistas++
    suma += p
  }
  const total = tarjetas.length
  return { total, vistas, recuerdas: Math.round(suma), porcentaje: total > 0 ? Math.round((suma / total) * 100) : 0 }
}

export interface PendienteHoy {
  /** Ya estudiadas y que hoy vuelven. */
  tocan: number
  /** Nunca repasadas. */
  nuevas: number
}

/** Todas las tarjetas del estudiante: apuntes y artículos guardados. */
export function todasLasTarjetas(academico: Record<string, DatosAcademicosModulo>, colecciones: Coleccion[]): TarjetaDeMazo[] {
  return [...tarjetasDeAsignaturas(academico), ...tarjetasDeColecciones(colecciones)]
}

export function contarHoy(tarjetas: { id: string }[], estados: Record<string, EstadoTarjetaRepaso>, ahora: number = Date.now()): PendienteHoy {
  let tocan = 0
  let nuevas = 0
  for (const t of tarjetas) {
    const e = estados[t.id]
    if (!e) nuevas++
    else if (e.proximo <= ahora) tocan++
  }
  return { tocan, nuevas }
}

/** La sesión de hoy: primero lo que vuelve (lo más olvidado antes) y, si queda espacio, algunas nuevas. */
export function sesionDeHoy<T extends { id: string }>(tarjetas: T[], estados: Record<string, EstadoTarjetaRepaso>, ahora: number = Date.now()): T[] {
  const prob = (t: T) => probabilidadRecordar(aEstadoFSRS(estados[t.id]), ahora) ?? 0
  const tocan = tarjetas
    .filter((t) => estados[t.id] && estados[t.id].proximo <= ahora)
    .map((t) => ({ t, p: prob(t) }))
    .sort((a, b) => a.p - b.p)
    .map((x) => x.t)
    .slice(0, POR_SESION)
  const nuevas = tarjetas.filter((t) => !estados[t.id]).slice(0, Math.min(NUEVAS_POR_SESION, POR_SESION - tocan.length))
  return [...tocan, ...nuevas]
}
