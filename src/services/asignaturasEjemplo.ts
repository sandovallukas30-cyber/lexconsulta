import type { Ramo } from '../types'
import { COLORES_RAMO } from './coloresRamo'

/** Asignaturas de ejemplo para el primer uso (punto 6 del plan de mejoras): sirven para ver cómo se
 *  llena Hoy sin cargar nada propio. Son genéricas a propósito: sin profesores, salas, horarios,
 *  códigos de curso ni ponderaciones, porque esos datos cambian por universidad y no hay que inventarlos.
 *  Van marcadas con `ejemplo: true` y se borran todas juntas. */
export const ASIGNATURAS_EJEMPLO: Omit<Ramo, 'id'>[] = [
  { nombre: 'Derecho Civil (ejemplo)', modulosVinculados: ['civil'], color: COLORES_RAMO[0], icono: 'ti-scale', ejemplo: true },
  { nombre: 'Derecho Constitucional (ejemplo)', modulosVinculados: ['constitucional'], color: COLORES_RAMO[1], icono: 'ti-building-bank', ejemplo: true },
  { nombre: 'Introducción al Derecho (ejemplo)', modulosVinculados: [], color: COLORES_RAMO[2], icono: 'ti-book', ejemplo: true },
]

export const hayEjemplos = (ramos: Ramo[]): boolean => ramos.some((r) => r.ejemplo)
