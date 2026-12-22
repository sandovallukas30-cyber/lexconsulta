import { describe, expect, it } from 'vitest'
import { preguntasDeConceptos, TERMINOS, terminosDeArea } from './bancoJuegos'
import { generarRosco, normalizar } from './pasapalabra'
import { elegirPalabraAhorcado } from './ahorcado'
import type { AreaPractica } from '../types'

// La promesa del banco: cada pista está TEXTUAL en el artículo que cita y no contiene la respuesta.
const archivos = import.meta.glob('../data/*.json', { eager: true, import: 'default' }) as Record<string, { articulos?: { a: string; t: string }[] }>
const ARCHIVO: Record<string, string> = {
  civ: 'codigoCivil', pen: 'codigoPenal', ppe: 'codigoProcPenal', pci: 'codigoProcCivil', cot: 'codigoOrgTrib', lab: 'codigoTrabajo',
  acc: 'leyAccidentesTrabajo', con: 'constitucion', com: 'codigoComercio', soc: 'leySociedadesAnonimas', tri: 'codigoTributario',
  pad: 'leyProcAdministrativo', trn: 'leyTransparencia', min: 'codigoMineria', agu: 'codigoAguas',
}
const AREAS: AreaPractica[] = ['general', 'civil', 'penal', 'laboral', 'procesal', 'constitucional', 'comercial', 'tributario', 'administrativo', 'recursos_naturales']

describe('banco de los juegos', () => {
  it('cada pista está textual en su artículo', () => {
    for (const t of TERMINOS) {
      const art = archivos[`../data/${ARCHIVO[t.codigo]}.json`]?.articulos?.find((a) => a.a === t.articulo)
      expect(art, `${t.codigo} ${t.articulo}`).toBeDefined()
      const texto = art!.t.replace(/\s+/g, ' ').toLowerCase()
      let desde = 0
      // los trozos entre rayas deben aparecer en el mismo orden
      for (const trozo of t.pista.toLowerCase().split('_____')) {
        const i = texto.indexOf(trozo, desde)
        expect(i, `${t.palabra}: «${trozo}»`).toBeGreaterThanOrEqual(0)
        desde = i + trozo.length
      }
    }
  })

  it('ninguna pista contiene la respuesta completa', () => {
    for (const t of TERMINOS) expect(` ${normalizar(t.pista)} `, t.palabra).not.toContain(` ${normalizar(t.palabra)} `)
  })
})

describe('juegos sin IA', () => {
  it('el rosco trae las 25 letras con término en cada área, sin repetir término y cumpliendo la consigna', () => {
    for (const area of AREAS) {
      for (let k = 0; k < 60; k++) {
        const rosco = generarRosco(area)
        // todas menos K y W, que ningún término de la ley contiene
        expect(rosco.map((r) => r.letra).join(''), area).toBe('ABCDEFGHIJLMNÑOPQRSTUVXYZ')
        expect(new Set(rosco.map((r) => r.palabra)).size).toBe(rosco.length)
        for (const r of rosco) {
          const l = r.letra.toLowerCase()
          expect(r.modo === 'empieza' ? r.palabra.startsWith(l) : r.palabra.includes(l), `${r.letra} ${r.palabra}`).toBe(true)
        }
      }
    }
  })

  it('cada área prefiere sus propios términos', () => {
    const civil = new Set(terminosDeArea('civil').map((t) => t.palabra))
    const rosco = generarRosco('civil')
    expect(rosco.filter((r) => civil.has(r.palabraVisible)).length).toBeGreaterThan(rosco.length * 0.7)
  })

  it('El Acusado no repite hasta agotar el área y siempre entrega una palabra', () => {
    const salidas: string[] = []
    const n = terminosDeArea('tributario').length
    for (let i = 0; i < n + 3; i++) salidas.push(elegirPalabraAhorcado('tributario', salidas).palabra)
    expect(new Set(salidas.slice(0, n)).size).toBe(n)
    for (const p of salidas) expect(p).toMatch(/^[A-ZÑ ]{4,}$/)
  })

  it('el Quiz arma cuatro alternativas distintas con una sola correcta', () => {
    for (const codigo of ['civ', 'com', 'tri', 'agu'] as const) {
      for (const p of preguntasDeConceptos(codigo)) {
        expect(new Set(p.opciones).size).toBe(4)
        expect(p.explicacion).toContain(p.opciones[p.respuestaCorrecta])
      }
    }
  })
})
