// Pasapalabra jurídico, sin IA: el rosco se arma con el banco de términos de la ley (bancoJuegos.ts).

import { barajar, TERMINOS, terminosDeArea, type TerminoLegal } from './bancoJuegos'
import type { AreaPractica, EntradaRosco, ModoLetra } from '../types'

export const LETRAS = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'.split('')

/** minúsculas, sin tildes ni signos; la ñ se conserva (es otra letra). */
export function normalizar(s: string): string {
  return s
    .toLowerCase()
    .replace(/\d/g, '')
    .replace(/ñ/g, '1')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/1/g, 'ñ')
    .replace(/[^a-zñ ]/g, '')
    .trim()
}

/** Un término distinto por letra: primero los del área que empiezan con ella; si no hay, los que la contienen; y
 *  recién entonces los de otras materias. Las letras sin ningún término (K, W) no salen: antes que inventar, se omiten. */
export function generarRosco(area: AreaPractica, azar: () => number = Math.random): EntradaRosco[] {
  const propios = barajar(terminosDeArea(area), azar)
  const ajenos = area === 'general' ? [] : barajar(TERMINOS.filter((t) => !propios.includes(t)), azar)
  const listos = (lista: TerminoLegal[]) => lista.map((t) => ({ t, p: normalizar(t.palabra) }))
  const [suyos, otros] = [listos(propios), listos(ajenos)]
  const grupos: [typeof suyos, ModoLetra][] = [
    [suyos, 'empieza'],
    [suyos, 'contiene'],
    [otros, 'empieza'],
    [otros, 'contiene'],
  ]
  // para cada letra, sus términos posibles en orden de preferencia
  const opciones = new Map(
    LETRAS.map((l) => {
      const letra = l.toLowerCase()
      const lista = grupos.flatMap(([terminos, modo]) =>
        terminos
          .filter(({ p }) => (modo === 'empieza' ? p.startsWith(letra) : p.includes(letra) && !p.startsWith(letra)))
          .map((x) => ({ ...x, modo }))
      )
      return [l, lista] as const
    })
  )
  const elegidos = new Map<string, { t: TerminoLegal; modo: ModoLetra }>()
  const duena = new Map<string, string>()
  // si el término que necesita una letra ya está tomado, la otra letra se cambia a uno de los suyos (así una letra
  // con muchas opciones nunca deja sin palabra a una difícil)
  const ubicar = (l: string, vistos: Set<string>): boolean => {
    const libres = opciones.get(l)!.filter((o) => !vistos.has(o.p))
    for (const o of [...libres.filter((x) => !duena.has(x.p)), ...libres.filter((x) => duena.has(x.p))]) {
      if (vistos.has(o.p)) continue
      vistos.add(o.p)
      const otra = duena.get(o.p)
      if (otra && !ubicar(otra, vistos)) continue
      duena.set(o.p, l)
      elegidos.set(l, o)
      return true
    }
    return false
  }
  for (const l of [...LETRAS].sort((a, b) => opciones.get(a)!.length - opciones.get(b)!.length)) ubicar(l, new Set())
  return LETRAS.filter((l) => elegidos.has(l)).map((letra) => {
    const { t, modo } = elegidos.get(letra)!
    return {
      letra,
      modo,
      palabra: normalizar(t.palabra),
      palabraVisible: t.palabra,
      definicion: t.pista,
      codigoOrigen: t.codigo,
      articulo: t.articulo,
      estado: 'pendiente',
    }
  })
}

/** Compara la respuesta del usuario con la palabra correcta de forma indulgente. */
export function esRespuestaCorrecta(respuesta: string, esperada: string): boolean {
  const r = normalizar(respuesta)
  const e = normalizar(esperada)
  if (!r || !e) return false
  if (r === e) return true
  // Tolerancia: si el usuario escribe la palabra con un caracter de diferencia
  // (typo simple), la damos por buena solo si la palabra esperada es ≥ 5 letras.
  if (e.length >= 5 && distanciaLevenshtein(r, e) <= 1) return true
  return false
}

function distanciaLevenshtein(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length
  const matriz: number[][] = []
  for (let i = 0; i <= b.length; i++) matriz[i] = [i]
  for (let j = 0; j <= a.length; j++) matriz[0][j] = j
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b[i - 1] === a[j - 1]) matriz[i][j] = matriz[i - 1][j - 1]
      else
        matriz[i][j] = Math.min(
          matriz[i - 1][j - 1] + 1,
          matriz[i][j - 1] + 1,
          matriz[i - 1][j] + 1
        )
    }
  }
  return matriz[b.length][a.length]
}
