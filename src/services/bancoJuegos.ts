import terminos from '../data/juegos/terminos.json'
import type { AreaPractica, CodigoTipo, PreguntaDestello } from '../types'

/** Banco de los juegos de Práctica, SIN IA: cada pista es una cita textual de la ley (tools/juegos/generar.mjs
 *  la copia del artículo y bancoJuegos.test.ts comprueba que siga ahí). Nada se redacta ni se inventa. */

export interface TerminoLegal {
  palabra: string
  pista: string
  codigo: CodigoTipo
  articulo: string
}

export const TERMINOS = terminos as TerminoLegal[]

const CODIGOS_POR_AREA: Record<Exclude<AreaPractica, 'general'>, CodigoTipo[]> = {
  civil: ['civ'],
  penal: ['pen', 'ppe'],
  laboral: ['lab', 'acc'],
  procesal: ['pci', 'cot', 'ppe'],
  constitucional: ['con'],
  comercial: ['com', 'soc'],
  tributario: ['tri'],
  administrativo: ['pad', 'trn'],
  recursos_naturales: ['min', 'agu'],
}

export function terminosDeArea(area: AreaPractica): TerminoLegal[] {
  return area === 'general' ? TERMINOS : TERMINOS.filter((t) => CODIGOS_POR_AREA[area].includes(t.codigo))
}

export function barajar<T>(lista: readonly T[], azar: () => number = Math.random): T[] {
  const r = [...lista]
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}

/** Una pregunta de alternativas por término: la cita de la ley y cuatro conceptos, de la misma materia si alcanzan. */
export function preguntasDeConceptos(codigo: CodigoTipo, azar: () => number = Math.random): PreguntaDestello[] {
  const area = (Object.keys(CODIGOS_POR_AREA) as Exclude<AreaPractica, 'general'>[]).find((a) => CODIGOS_POR_AREA[a].includes(codigo))
  return TERMINOS.filter((t) => t.codigo === codigo).map((t) => {
    const cercanos = barajar((area ? terminosDeArea(area) : []).filter((x) => x.palabra !== t.palabra), azar)
    const resto = barajar(TERMINOS.filter((x) => x.palabra !== t.palabra), azar)
    const otras = [...new Set([...cercanos, ...resto].map((x) => x.palabra))].slice(0, 3)
    const opciones = barajar([t.palabra, ...otras], azar)
    return {
      id: `concepto:${codigo}:${t.palabra}`,
      articulo: t.articulo,
      pregunta: `¿A qué concepto se refiere la ley? «${t.pista}»`,
      descripcionBreve: 'Conceptos de la ley',
      opciones,
      respuestaCorrecta: opciones.indexOf(t.palabra),
      codigo,
      dificultad: 'normal',
      explicacion: `Es «${t.palabra}». Lo dice el ${t.articulo}.`,
    }
  })
}

export function cuantosConceptos(codigo: string): number {
  return TERMINOS.filter((t) => t.codigo === codigo).length
}
