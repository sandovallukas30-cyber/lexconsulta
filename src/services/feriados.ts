/** Feriados de Chile con su nombre. Incluye los que la ley mueve de día. NO incluye jornadas electorales
 *  ni feriados extraordinarios o regionales: quien calcula un plazo puede agregarlos a mano. */

export function isoLocal(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Domingo de Pascua (algoritmo de Meeus/Jones/Butcher, calendario gregoriano). */
function pascua(anio: number): Date {
  const a = anio % 19
  const b = Math.floor(anio / 100)
  const c = anio % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const mes = Math.floor((h + l - 7 * m + 114) / 31)
  const dia = ((h + l - 7 * m + 114) % 31) + 1
  return new Date(anio, mes - 1, dia)
}

/** Día de junio del solsticio de invierno, hora de Chile (Día de los Pueblos Indígenas, desde 2021). */
const SOLSTICIO: Record<number, number> = {
  2021: 21, 2022: 21, 2023: 21, 2024: 20, 2025: 20, 2026: 21, 2027: 21,
  2028: 20, 2029: 20, 2030: 21, 2031: 21, 2032: 20, 2033: 20,
}

/** Años con todos los datos; fuera de este rango el cálculo puede quedar corto. */
export const PRIMER_ANIO = 2021
export const ULTIMO_ANIO = 2033

export function feriadosConNombre(anio: number): Map<string, string> {
  const out = new Map<string, string>()
  const poner = (mes: number, dia: number, nombre: string) => out.set(isoLocal(new Date(anio, mes - 1, dia)), nombre)
  const diaSemana = (mes: number, dia: number) => new Date(anio, mes - 1, dia).getDay() // 0 = domingo

  poner(1, 1, 'Año Nuevo')
  if (diaSemana(1, 2) === 1) poner(1, 2, 'Feriado del 2 de enero')
  const p = pascua(anio)
  poner(p.getMonth() + 1, p.getDate() - 2, 'Viernes Santo')
  poner(p.getMonth() + 1, p.getDate() - 1, 'Sábado Santo')
  poner(5, 1, 'Día del Trabajo')
  poner(5, 21, 'Glorias Navales')
  if (SOLSTICIO[anio]) poner(6, SOLSTICIO[anio], 'Día de los Pueblos Indígenas')

  // Ley 19.668: martes a jueves pasan al lunes anterior; viernes, al lunes siguiente
  const trasladable = (mes: number, dia: number, nombre: string) => {
    const d = diaSemana(mes, dia)
    const salto = d >= 2 && d <= 4 ? 1 - d : d === 5 ? 3 : 0
    poner(mes, dia + salto, nombre)
  }
  trasladable(6, 29, 'San Pedro y San Pablo')
  poner(7, 16, 'Virgen del Carmen')
  poner(8, 15, 'Asunción de la Virgen')
  if (diaSemana(9, 17) === 1 || diaSemana(9, 17) === 5) poner(9, 17, 'Fiestas Patrias')
  poner(9, 18, 'Independencia Nacional')
  poner(9, 19, 'Glorias del Ejército')
  if (diaSemana(9, 20) === 5) poner(9, 20, 'Fiestas Patrias')
  trasladable(10, 12, 'Encuentro de Dos Mundos')
  // Ley 20.299: si cae martes pasa al viernes anterior; si cae miércoles, al viernes siguiente
  const ev = diaSemana(10, 31)
  poner(10, ev === 2 ? 27 : ev === 3 ? 33 : 31, 'Iglesias Evangélicas')
  poner(11, 1, 'Todos los Santos')
  poner(12, 8, 'Inmaculada Concepción')
  poner(12, 25, 'Navidad')
  return out
}
