import { describe, expect, it } from 'vitest'
import type { SesionClase } from '../types'
import { agregarClasesDelHorario } from './clasesSemestre'

const base = { bloques: [{ dia: 0, inicio: '08:30' }, { dia: 2, inicio: '10:00', sala: 'A1' }], desde: '2027-03-08', hasta: '2027-03-21', omitirFeriados: true }

describe('clases a partir del horario', () => {
  it('crea una por bloque y semana, numeradas', () => {
    const r = agregarClasesDelHorario([], base)
    expect(r.creadas).toBe(4)
    expect(r.clases.map((c) => c.fecha)).toEqual(['2027-03-08', '2027-03-10', '2027-03-15', '2027-03-17'])
    expect(r.clases.map((c) => c.tema)).toEqual(['Clase 1', 'Clase 2', 'Clase 3', 'Clase 4'])
    expect(r.clases[1].sala).toBe('A1')
  })
  it('no duplica ni cambia las que ya estaban', () => {
    const mia: SesionClase = { id: 'x', fecha: '2027-03-10', hora: '10:00', tema: 'Contratos', completada: true }
    const r = agregarClasesDelHorario([mia], base)
    expect(r.creadas).toBe(3)
    expect(r.clases.find((c) => c.id === 'x')).toEqual(mia)
    expect(agregarClasesDelHorario(r.clases, base)).toEqual({ clases: r.clases, creadas: 0 })
  })
})
