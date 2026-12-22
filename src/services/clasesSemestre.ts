import type { BloqueHorario, SesionClase } from '../types'
import { generarFechasClases } from './horario'

/** Un semestre dura unas 16 semanas. */
export const SEMANAS_SEMESTRE = 16

/** Suma a `previas` las clases del horario entre dos fechas. No toca las que ya están (ni sus días) y numera las nuevas
 *  por orden de fecha. La usan el formulario de la asignatura y «Generar clases». */
export function agregarClasesDelHorario(
  previas: SesionClase[],
  p: { bloques: BloqueHorario[]; desde: string; hasta: string; omitirFeriados: boolean },
  nuevoId: () => string = () => crypto.randomUUID()
): { clases: SesionClase[]; creadas: number } {
  const nuevas = generarFechasClases({ ...p, fechasExistentes: new Set(previas.map((c) => c.fecha)) })
  if (nuevas.length === 0) return { clases: previas, creadas: 0 }
  const ids = new Set<string>()
  const creadas: SesionClase[] = nuevas.map((n) => {
    const id = nuevoId()
    ids.add(id)
    return { id, fecha: n.fecha, hora: n.hora, ...(n.sala ? { sala: n.sala } : {}), tema: '', completada: false }
  })
  const todas = [...previas, ...creadas].sort((a, b) => a.fecha.localeCompare(b.fecha) || (a.hora ?? '').localeCompare(b.hora ?? ''))
  return { clases: todas.map((c, i) => (ids.has(c.id) ? { ...c, tema: `Clase ${i + 1}` } : c)), creadas: creadas.length }
}
