import { describe, expect, it } from 'vitest'
import { PREGUNTAS_DESTELLO } from './destelloPreguntas'

// Cada pregunta del quiz cita su artículo entre « ». Este test comprueba que
// la cita exista de verdad en ese artículo (texto de la BCN en src/data) y que
// el código de la pregunta sea el del artículo citado. Nació porque el banco
// anterior citaba frases inventadas y ponía preguntas del CPC en Código Civil.
const archivos = import.meta.glob('./*.json', { eager: true, import: 'default' }) as Record<
  string,
  { articulos?: { a: string; t: string }[] }
>

const ARCHIVO_POR_CODIGO: Record<string, string> = {
  con: './constitucion.json',
  civ: './codigoCivil.json',
  pen: './codigoPenal.json',
  lab: './codigoTrabajo.json',
  tri: './codigoTributario.json',
  pci: './codigoProcCivil.json',
  ppe: './codigoProcPenal.json',
  mat: './leyMatrimonioCivil.json',
}

const normalizar = (s: string) => s.replace(/\s+/g, ' ').trim()

describe('banco de preguntas del quiz', () => {
  it('no repite ids', () => {
    const ids = PREGUNTAS_DESTELLO.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('cada respuesta correcta apunta a una opción que existe', () => {
    for (const p of PREGUNTAS_DESTELLO) {
      expect(p.opciones[p.respuestaCorrecta], p.id).toBeDefined()
    }
  })

  for (const p of PREGUNTAS_DESTELLO) {
    it(`${p.id}: las citas están en el ${p.articulo}`, () => {
      const archivo = ARCHIVO_POR_CODIGO[p.codigo]
      expect(archivo, `falta el archivo del código «${p.codigo}» en este test`).toBeDefined()
      const numero = /^Art\. (\d+(?: bis)?)/.exec(p.articulo)?.[1]
      expect(numero, `no se pudo leer el número de «${p.articulo}»`).toBeDefined()
      const art = archivos[archivo].articulos?.find((a) => a.a === `Art. ${numero}`)
      expect(art, `${p.articulo} no está en ${archivo}`).toBeDefined()

      const citas = [...p.explicacion.matchAll(/«([^»]+)»/g)].map((m) => m[1])
      expect(citas.length, 'la explicación debe citar el artículo entre « »').toBeGreaterThan(0)
      const texto = normalizar(art!.t)
      for (const cita of citas) {
        // el punto final de la cita puede no estar en el texto si la frase sigue
        expect(texto, `cita no encontrada: «${cita}»`).toContain(normalizar(cita).replace(/\.$/, ''))
      }
    })
  }
})
