import { describe, expect, it } from 'vitest'
import { ASIGNATURAS_EJEMPLO, hayEjemplos } from './asignaturasEjemplo'
import { MODULOS } from '../data/modulos'

describe('asignaturas de ejemplo', () => {
  it('son genéricas: sin profesores, salas, horarios ni códigos de curso inventados', () => {
    for (const a of ASIGNATURAS_EJEMPLO) {
      expect(a.ejemplo).toBe(true)
      expect(a.nombre).toMatch(/\(ejemplo\)$/)
      expect(a.profesor ?? a.profesores ?? a.sala ?? a.horario ?? a.bloques ?? a.codigoCurso ?? a.email).toBeUndefined()
    }
  })

  it('solo se vinculan a áreas que existen en el catálogo', () => {
    const ids = new Set(MODULOS.map((m) => m.id))
    for (const a of ASIGNATURAS_EJEMPLO) for (const m of a.modulosVinculados) expect(ids.has(m)).toBe(true)
  })

  it('reconoce si quedan ejemplos cargados', () => {
    expect(hayEjemplos([])).toBe(false)
    expect(hayEjemplos([{ id: 'x', nombre: 'Civil', modulosVinculados: [] }])).toBe(false)
    expect(hayEjemplos([{ id: 'x', nombre: 'Civil (ejemplo)', modulosVinculados: [], ejemplo: true }])).toBe(true)
  })
})
