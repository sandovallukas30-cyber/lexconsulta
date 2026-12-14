import { describe, expect, it } from 'vitest'
import { articulosGuardados, comparar, diferencias } from './vigilanciaLey'
import { generarArchivoMapa, generarLinkMapa, mapaDesdeHash, mapaDesdeTexto } from './compartirMapa'
import type { MapaMental } from '../types'

const vacia = { textos: {}, cambios: [], revisado: 0 }

describe('vigilancia de cambios en la ley', () => {
  it('junta lo guardado en colecciones, notas y destacados', () => {
    const r = articulosGuardados({
      colecciones: [{ id: '1', titulo: 't', fechaCreacion: 0, fechaModificacion: 0, articulos: [{ codigo: 'civ', articulo: 'Art. 1' }] }],
      notasArticulo: { 'civ:Art. 1': {}, 'pen:Art. 2': {} },
      subrayados: { 'con::Art. 19': ['x'], 'lab::Art. 3': [] },
    })
    expect(r).toEqual(['civ|Art. 1', 'pen|Art. 2', 'con|Art. 19'])
  })

  it('la primera copia no avisa; un cambio sí, y conserva el texto más antiguo', () => {
    const uno = comparar(vacia, ['civ|Art. 1'], () => 'La ley es una declaración.', 1)
    expect(uno.cambios).toEqual([])
    expect(comparar(uno, ['civ|Art. 1'], () => 'La  ley es\nuna declaración.', 2).cambios).toEqual([])
    const dos = comparar(uno, ['civ|Art. 1'], () => 'La ley es una norma.', 3)
    expect(dos.cambios).toHaveLength(1)
    const tres = comparar(dos, ['civ|Art. 1'], () => 'La ley es una regla.', 4)
    expect(tres.cambios).toHaveLength(1)
    expect(tres.cambios[0].antes).toBe('La ley es una declaración.')
    expect(tres.cambios[0].ahora).toBe('La ley es una regla.')
    // si vuelve al texto original, el aviso se retira
    expect(comparar(tres, ['civ|Art. 1'], () => 'La ley es una declaración.', 5).cambios).toEqual([])
  })

  it('si no se puede leer el artículo, conserva la copia', () => {
    const uno = comparar(vacia, ['civ|Art. 1'], () => 'texto', 1)
    expect(comparar(uno, ['civ|Art. 1'], () => null, 2).textos).toEqual({ 'civ|Art. 1': 'texto' })
  })

  it('marca las palabras quitadas y las nuevas', () => {
    expect(diferencias('plazo de cinco días', 'plazo de diez días')).toEqual([
      { tipo: 'igual', texto: 'plazo de' },
      { tipo: 'quitado', texto: 'cinco' },
      { tipo: 'nuevo', texto: 'diez' },
      { tipo: 'igual', texto: 'días' },
    ])
  })
})

describe('compartir mapa mental', () => {
  const mapa: MapaMental = {
    id: 'a', titulo: 'Acción de protección', fechaCreacion: 1, fechaModificacion: 1, moduloId: 'mio',
    nodos: [
      { id: 'n1', posicion: { x: 0, y: 0 }, texto: 'Protección — art. 20 ñ', forma: 'rectangulo', tamanoTexto: 'titulo' },
      { id: 'n2', posicion: { x: 10, y: 20 }, texto: 'Plazo', forma: 'ovalo', tamanoTexto: 'texto' },
    ],
    conexiones: [{ id: 'c1', desde: 'n1', hasta: 'n2' }],
  }

  it('va y vuelve por el enlace, con id propio y sin vínculos privados', async () => {
    const link = await generarLinkMapa(mapa, 'https://ejemplo.cl')
    expect(link.startsWith('https://ejemplo.cl/mapas-mentales#mapa=')).toBe(true)
    const r = (await mapaDesdeHash(link.slice(link.indexOf('#'))))!
    expect(r.id).not.toBe('a')
    expect(r.moduloId).toBeUndefined()
    expect(r.titulo).toBe(mapa.titulo)
    expect(r.nodos.map((n) => n.texto)).toEqual(mapa.nodos.map((n) => n.texto))
    expect(r.conexiones).toHaveLength(1)
    expect(mapaDesdeTexto(generarArchivoMapa(mapa).contenido)!.nodos).toHaveLength(2)
  })

  it('rechaza basura sin romperse', async () => {
    expect(await mapaDesdeHash('#mapa=no-es-un-mapa')).toBeNull()
    expect(await mapaDesdeHash('#otra')).toBeNull()
    expect(mapaDesdeTexto('{"v":1,"titulo":"x","nodos":[{"id":"n"}]}')).toBeNull()
    expect(mapaDesdeTexto('hola')).toBeNull()
  })
})
