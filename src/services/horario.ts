import type { BloqueHorario } from '../types'
import { fechaLocalISO } from './actividadEstudio'
import { feriadosConNombre } from './feriados'

/** Horario estructurado de un ramo y generación de las clases del semestre
 *  (A1 de la auditoría). Lógica pura, sin estado. */

export const DIAS_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
export const DIAS_LARGOS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']

/** Día de la semana de una fecha YYYY-MM-DD: 0 = lunes … 6 = domingo. */
export function diaSemanaISO(iso: string): number {
  const [a, m, d] = iso.split('-').map(Number)
  return (new Date(a, m - 1, d).getDay() + 6) % 7
}

const porDiaYHora = (a: BloqueHorario, b: BloqueHorario) => a.dia - b.dia || a.inicio.localeCompare(b.inicio)

/** "Lun 08:30–09:50 · Mié 10:00" */
export function formatearHorario(bloques: BloqueHorario[]): string {
  return [...bloques]
    .sort(porDiaYHora)
    .map((b) => `${DIAS_CORTOS[b.dia]} ${b.inicio}${b.fin ? `–${b.fin}` : ''}`)
    .join(' · ')
}

/** Feriados del año (ver services/feriados.ts). Son una ayuda: el estudiante revisa el calendario de su universidad. */
export function feriadosChile(anio: number): Set<string> {
  return new Set(feriadosConNombre(anio).keys())
}

export interface ClaseGenerada {
  fecha: string
  hora: string
  sala?: string
}

/** Una clase por cada bloque del horario entre `desde` y `hasta` (ambos
 *  incluidos), salvo las fechas que ya tienen clase y, si se pide, feriados. */
export function generarFechasClases(p: {
  desde: string
  hasta: string
  bloques: BloqueHorario[]
  omitirFeriados: boolean
  fechasExistentes: Set<string>
}): ClaseGenerada[] {
  const out: ClaseGenerada[] = []
  if (p.bloques.length === 0 || p.desde > p.hasta) return out
  const [a, m, d] = p.desde.split('-').map(Number)
  const cursor = new Date(a, m - 1, d)
  const feriados = new Map<number, Set<string>>()
  for (let guard = 0; guard < 400; guard++) {
    const iso = fechaLocalISO(cursor)
    if (iso > p.hasta) break
    const anio = cursor.getFullYear()
    if (!feriados.has(anio)) feriados.set(anio, feriadosChile(anio))
    const esFeriado = p.omitirFeriados && feriados.get(anio)!.has(iso)
    if (!esFeriado && !p.fechasExistentes.has(iso)) {
      const dia = (cursor.getDay() + 6) % 7
      for (const b of [...p.bloques].filter((x) => x.dia === dia).sort(porDiaYHora)) {
        out.push({ fecha: iso, hora: b.inicio, ...(b.sala ? { sala: b.sala } : {}) })
      }
    }
    cursor.setDate(cursor.getDate() + 1)
  }
  return out
}
