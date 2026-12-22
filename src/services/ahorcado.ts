// "El Acusado", ahorcado jurídico, sin IA: la palabra sale del banco de términos de la ley (bancoJuegos.ts).

import { barajar, terminosDeArea } from './bancoJuegos'
import { normalizar } from './pasapalabra'
import type { AreaPractica, CodigoTipo } from '../types'

export const ERRORES_MAXIMOS = 6

export interface PalabraAhorcado {
  palabra: string
  palabraVisible: string
  definicion: string
  codigoOrigen?: CodigoTipo
  articulo?: string
}

/** Un término del área que no haya salido en la sesión (`evitar`); si ya salieron todos, vuelve a empezar. */
export function elegirPalabraAhorcado(area: AreaPractica, evitar: string[] = [], azar: () => number = Math.random): PalabraAhorcado {
  const todas = barajar(terminosDeArea(area), azar).map((t) => ({
    palabra: normalizar(t.palabra).toUpperCase(),
    palabraVisible: t.palabra,
    definicion: t.pista,
    codigoOrigen: t.codigo,
    articulo: t.articulo,
  }))
  return todas.find((t) => t.palabra.length >= 4 && !evitar.includes(t.palabra)) ?? todas[0]
}

/** Letras únicas (sin espacios) que deben adivinarse para ganar la partida. */
export function letrasDeLaPalabra(palabra: string): string[] {
  return Array.from(new Set(palabra.replace(/[^A-ZÑ]/g, '').split('')))
}
