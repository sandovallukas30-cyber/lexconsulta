import { MODULOS } from '../data/modulos'
import type { CodigoTipo, Ramo } from '../types'

/** Las normas que más te sirven, primero en el Explorador: las últimas que abriste (solo en este dispositivo) y las de
 *  las áreas de tus asignaturas. */
const CLAVE = 'prima-lex-normas-recientes'
const MAXIMO = 6

export function normasRecientes(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? '[]')
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

export function recordarNorma(tipo: CodigoTipo): void {
  try {
    localStorage.setItem(CLAVE, JSON.stringify([tipo, ...normasRecientes().filter((t) => t !== tipo)].slice(0, MAXIMO)))
  } catch {
    /* sin almacenamiento */
  }
}

export function normasParaTi(recientes: string[], ramos: Pick<Ramo, 'modulosVinculados'>[]): string[] {
  const deAsignaturas = ramos.flatMap((r) => r.modulosVinculados).map((id) => MODULOS.find((m) => m.id === id)?.codigoRelacionado)
  return [...new Set([...recientes, ...deAsignaturas.filter((c) => !!c)] as string[])].slice(0, MAXIMO)
}
