import { describe, expect, it } from 'vitest'
import type { Coleccion, EstadoTarjetaRepaso, RegistroPrueba } from '../types'
import { calcularRecuerdo, contarHoy, refDeTarjeta, sesionDeHoy, tarjetasDeColecciones, unirEstados } from './repasoHoy'

const DIA = 86_400_000
const AHORA = new Date(2026, 11, 21, 12).getTime()
const estado = (haceDias: number, estabilidad: number, venceEn: number): EstadoTarjetaRepaso => ({
  caja: 2, proximo: AHORA + venceEn * DIA, aciertos: 1, fallos: 0, ultimo: AHORA - haceDias * DIA, fase: 'repaso', estabilidad, dificultad: 5, olvidos: 0,
})
const prueba = (origen: string, ok: boolean, haceDias: number): RegistroPrueba => ({ tipo: 'definicion', etiqueta: 'x', origen, aciertos: ok ? 1 : 0, fallos: ok ? 0 : 1, ultimo: AHORA - haceDias * DIA, ok })
const ids = (...x: string[]) => x.map((id) => ({ id }))

const coleccion = {
  id: 'c1', titulo: 'Contratos', fechaCreacion: 0, fechaModificacion: 0,
  articulos: [
    { codigo: 'civ', articulo: 'Art. 1545' },
    { codigo: 'civ', articulo: 'Art. 1546', caja: 2, proximoRepaso: AHORA - DIA },
  ],
} as unknown as Coleccion

describe('cuánto recuerdas hoy', () => {
  it('baja sola con los días si no repasas', () => {
    const e = { a: estado(1, 5, 4) }
    const hoy = calcularRecuerdo(ids('a'), e, {}, AHORA).porcentaje
    const enUnMes = calcularRecuerdo(ids('a'), e, {}, AHORA + 30 * DIA).porcentaje
    expect(hoy).toBeGreaterThan(90)
    expect(enUnMes).toBeLessThan(hoy)
  })
  it('lo nunca estudiado cuenta como no recordado', () => {
    const r = calcularRecuerdo(ids('a', 'b'), { a: estado(0, 5, 4) }, {}, AHORA)
    expect(r).toMatchObject({ total: 2, vistas: 1, recuerdas: 1, porcentaje: 50 })
  })
  it('fallar un simulacro después del repaso la da por olvidada; fallarlo antes, no', () => {
    const e = { a: estado(2, 5, 4) }
    expect(calcularRecuerdo(ids('a'), e, { x: prueba('a', false, 1) }, AHORA).porcentaje).toBe(0)
    expect(calcularRecuerdo(ids('a'), e, { x: prueba('a', false, 3) }, AHORA).porcentaje).toBeGreaterThan(80)
  })
  it('acertar en un simulacro suma aunque nunca la hayas repasado', () => {
    expect(calcularRecuerdo(ids('a'), {}, { x: prueba('a', true, 0) }, AHORA)).toMatchObject({ vistas: 1, recuerdas: 1 })
  })
})

describe('repaso unido', () => {
  it('los artículos guardados entran como tarjetas con su propio estado', () => {
    const t = tarjetasDeColecciones([coleccion])
    expect(refDeTarjeta(t[0].id)).toEqual({ coleccionId: 'c1', codigo: 'civ', articulo: 'Art. 1545' })
    expect(refDeTarjeta('apunte:termino:abc')).toBeNull()
    expect(contarHoy(t, unirEstados({}, [coleccion]), AHORA)).toEqual({ tocan: 1, nuevas: 1 })
  })
  it('parte por lo que vuelve hoy, lo más olvidado primero, y agrega como máximo 10 nuevas', () => {
    const e = { fresca: estado(3, 10, -1), olvidada: estado(30, 2, -20), futura: estado(0, 10, 9) }
    const nuevas = Array.from({ length: 15 }, (_, i) => `n${i}`)
    const s = sesionDeHoy(ids(...nuevas, 'fresca', 'futura', 'olvidada'), e, AHORA).map((t) => t.id)
    expect(s.slice(0, 2)).toEqual(['olvidada', 'fresca'])
    expect(s).toHaveLength(12)
    expect(s).not.toContain('futura')
  })
})
