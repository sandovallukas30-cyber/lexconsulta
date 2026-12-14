/** Vencimiento de plazos según cómo los cuenta cada régimen. Es una ayuda de estudio: no considera
 *  suspensiones del procedimiento, ampliaciones ni el feriado judicial. */
import { feriadosConNombre, isoLocal } from './feriados'
import type { CodigoTipo } from '../types'

export type Regla = 'civil' | 'penal' | 'laboral' | 'administrativo' | 'corridos'
export type Unidad = 'dias' | 'meses' | 'anios'

export interface InfoRegla {
  nombre: string
  explicacion: string
  refs: { codigo: CodigoTipo; articulo: string }[]
  /** Unidades que tienen sentido con esta forma de contar. */
  unidades: Unidad[]
}

export const REGLAS: Record<Regla, InfoRegla> = {
  civil: {
    nombre: 'Procedimiento civil',
    explicacion: 'Días hábiles: no se cuentan domingos ni festivos. El sábado sí cuenta. Se empieza a contar al día siguiente de la notificación.',
    refs: [{ codigo: 'pci', articulo: 'Art. 59' }, { codigo: 'pci', articulo: 'Art. 66' }],
    unidades: ['dias'],
  },
  penal: {
    nombre: 'Procedimiento penal',
    explicacion: 'Todos los días cuentan. Si el plazo vence en domingo o festivo, pasa al día siguiente que no lo sea.',
    refs: [{ codigo: 'ppe', articulo: 'Art. 14' }],
    unidades: ['dias'],
  },
  laboral: {
    nombre: 'Laboral',
    explicacion: 'Días hábiles: no se cuentan domingos ni festivos. El sábado sí cuenta.',
    refs: [{ codigo: 'lab', articulo: 'Art. 435' }],
    unidades: ['dias'],
  },
  administrativo: {
    nombre: 'Administrativo (Ley 19.880)',
    explicacion: 'No se cuentan sábados, domingos ni festivos. Si el plazo de meses o años vence en día inhábil, pasa al hábil siguiente.',
    refs: [{ codigo: 'pad', articulo: 'Art. 25' }],
    unidades: ['dias', 'meses', 'anios'],
  },
  corridos: {
    nombre: 'Días corridos (regla general)',
    explicacion: 'Cuentan todos los días, también los festivos. Los plazos de meses y años vencen en el mismo número del mes que corresponda.',
    refs: [{ codigo: 'civ', articulo: 'Art. 48' }, { codigo: 'civ', articulo: 'Art. 50' }],
    unidades: ['dias', 'meses', 'anios'],
  },
}

export interface Resultado {
  vence: string
  /** Días que no se contaron, con el motivo (solo reglas de días hábiles). */
  saltados: { fecha: string; motivo: string }[]
  /** Si el último día era inhábil y el vencimiento se corrió, cuál era. */
  corridoDesde?: { fecha: string; motivo: string }
  /** El vencimiento cae en domingo o festivo y esta regla no lo mueve. */
  avisoInhabil?: string
}

function aFecha(iso: string): Date {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(a, m - 1, d)
}

/** null si los datos no sirven para calcular. */
export function calcularPlazo(p: { desde: string; cantidad: number; unidad: Unidad; regla: Regla; extras?: string[] }): Resultado | null {
  const { desde, cantidad, unidad, regla } = p
  if (!/^\d{4}-\d{2}-\d{2}$/.test(desde) || !Number.isInteger(cantidad) || cantidad < 1) return null
  if (cantidad > (unidad === 'dias' ? 1000 : unidad === 'meses' ? 120 : 30)) return null
  if (!REGLAS[regla].unidades.includes(unidad)) return null

  const extras = new Set(p.extras ?? [])
  const cache = new Map<number, Map<string, string>>()
  const festivo = (d: Date): string | null => {
    const iso = isoLocal(d)
    const anio = d.getFullYear()
    if (!cache.has(anio)) cache.set(anio, feriadosConNombre(anio))
    return cache.get(anio)!.get(iso) ?? (extras.has(iso) ? 'Feriado que agregaste' : null)
  }
  const inhabil = (d: Date): string | null => {
    if (d.getDay() === 0) return 'Domingo'
    if (d.getDay() === 6 && regla === 'administrativo') return 'Sábado'
    return festivo(d)
  }

  const saltados: Resultado['saltados'] = []
  let cursor = aFecha(desde)
  const avanzar = () => {
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1)
  }

  if (unidad === 'dias' && (regla === 'civil' || regla === 'laboral' || regla === 'administrativo')) {
    let contados = 0
    while (contados < cantidad) {
      avanzar()
      const motivo = inhabil(cursor)
      if (motivo) saltados.push({ fecha: isoLocal(cursor), motivo })
      else contados++
    }
    return { vence: isoLocal(cursor), saltados }
  }

  if (unidad === 'dias') {
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + cantidad)
  } else {
    // mismo número en el mes de término; si no existe, el último día de ese mes (art. 48 del Código Civil)
    const meses = unidad === 'meses' ? cantidad : cantidad * 12
    const ultimo = new Date(cursor.getFullYear(), cursor.getMonth() + meses + 1, 0).getDate()
    cursor = new Date(cursor.getFullYear(), cursor.getMonth() + meses, Math.min(cursor.getDate(), ultimo))
  }

  const motivo = inhabil(cursor)
  if (motivo && (regla === 'penal' || regla === 'administrativo')) {
    const original = { fecha: isoLocal(cursor), motivo }
    while (inhabil(cursor)) avanzar()
    return { vence: isoLocal(cursor), saltados, corridoDesde: original }
  }
  return { vence: isoLocal(cursor), saltados, ...(motivo ? { avisoInhabil: motivo } : {}) }
}

export interface PlazoFrecuente {
  id: string
  nombre: string
  cantidad: number
  unidad: Unidad
  regla: Regla
  ref: { codigo: CodigoTipo; articulo: string }
  aviso?: string
}

export const PLAZOS_FRECUENTES: PlazoFrecuente[] = [
  { id: 'contestar', nombre: 'Contestar demanda ordinaria civil', cantidad: 18, unidad: 'dias', regla: 'civil', ref: { codigo: 'pci', articulo: 'Art. 258' }, aviso: 'Vale si la notificación fue dentro del territorio del tribunal; fuera de él se aumenta según la tabla de emplazamiento (art. 259).' },
  { id: 'reposicion', nombre: 'Reposición de autos y decretos (civil)', cantidad: 5, unidad: 'dias', regla: 'civil', ref: { codigo: 'pci', articulo: 'Art. 181' } },
  { id: 'apelacion', nombre: 'Apelación civil', cantidad: 5, unidad: 'dias', regla: 'civil', ref: { codigo: 'pci', articulo: 'Art. 189' } },
  { id: 'apelacion-def', nombre: 'Apelación de sentencia definitiva civil', cantidad: 10, unidad: 'dias', regla: 'civil', ref: { codigo: 'pci', articulo: 'Art. 189' } },
  { id: 'proteccion', nombre: 'Recurso de protección', cantidad: 30, unidad: 'dias', regla: 'corridos', ref: { codigo: 'aap', articulo: 'N° 1' }, aviso: 'Se cuenta desde el acto u omisión, o desde que se tuvo conocimiento cierto.' },
  { id: 'apelacion-penal', nombre: 'Apelación penal', cantidad: 5, unidad: 'dias', regla: 'penal', ref: { codigo: 'ppe', articulo: 'Art. 366' } },
  { id: 'nulidad', nombre: 'Recurso de nulidad penal', cantidad: 15, unidad: 'dias', regla: 'penal', ref: { codigo: 'ppe', articulo: 'Art. 372' } },
  { id: 'despido', nombre: 'Demanda por despido injustificado', cantidad: 60, unidad: 'dias', regla: 'laboral', ref: { codigo: 'lab', articulo: 'Art. 168' }, aviso: 'Un reclamo ante la Inspección del Trabajo suspende el plazo; en total no puede pasar de 90 días hábiles.' },
  { id: 'repo-adm', nombre: 'Reposición administrativa', cantidad: 5, unidad: 'dias', regla: 'administrativo', ref: { codigo: 'pad', articulo: 'Art. 59' } },
  { id: 'presc-ejec', nombre: 'Prescripción de acción ejecutiva', cantidad: 3, unidad: 'anios', regla: 'corridos', ref: { codigo: 'civ', articulo: 'Art. 2515' }, aviso: 'No considera interrupción ni suspensión de la prescripción.' },
  { id: 'presc-ord', nombre: 'Prescripción de acción ordinaria', cantidad: 5, unidad: 'anios', regla: 'corridos', ref: { codigo: 'civ', articulo: 'Art. 2515' }, aviso: 'No considera interrupción ni suspensión de la prescripción.' },
]
