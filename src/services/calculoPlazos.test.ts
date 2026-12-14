import { describe, expect, it } from 'vitest'
import { calcularPlazo, PLAZOS_FRECUENTES, REGLAS } from './calculoPlazos'
import { feriadosConNombre } from './feriados'
import { PLANTILLAS_ESCRITOS } from '../data/plantillasEscritos'

describe('feriados de Chile', () => {
  const tiene = (anio: number, ...fechas: string[]) => {
    const f = feriadosConNombre(anio)
    for (const d of fechas) expect([d, f.has(d)]).toEqual([d, true])
  }
  it('mueve San Pedro, Encuentro de Dos Mundos y las Iglesias Evangélicas', () => {
    tiene(2027, '2027-06-28', '2027-10-11') // eran martes
    tiene(2023, '2023-10-27') // el 31 era martes
    tiene(2029, '2029-10-15') // el 12 era viernes
  })
  it('incluye Pueblos Indígenas y los puentes de septiembre y enero', () => {
    tiene(2026, '2026-06-21')
    tiene(2024, '2024-06-20', '2024-09-20')
    tiene(2027, '2027-09-17')
    tiene(2023, '2023-01-02')
    expect(feriadosConNombre(2026).has('2026-09-17')).toBe(false)
  })
})

describe('calcularPlazo', () => {
  it('civil: salta domingos y festivos, el sábado cuenta', () => {
    // notificado el jueves 17-09-2026: 18 y 19 son festivos y el 20 domingo
    const r = calcularPlazo({ desde: '2026-09-17', cantidad: 5, unidad: 'dias', regla: 'civil' })!
    expect(r.vence).toBe('2026-09-25') // lun 21, mar 22, mié 23, jue 24, vie 25
    expect(r.saltados.map((s) => s.fecha)).toEqual(['2026-09-18', '2026-09-19', '2026-09-20'])
    expect(calcularPlazo({ desde: '2026-12-11', cantidad: 1, unidad: 'dias', regla: 'civil' })!.vence).toBe('2026-12-12') // sábado
  })
  it('administrativo: el sábado no cuenta', () => {
    expect(calcularPlazo({ desde: '2026-12-11', cantidad: 1, unidad: 'dias', regla: 'administrativo' })!.vence).toBe('2026-12-14')
  })
  it('penal: cuenta todos y solo corre el vencimiento inhábil', () => {
    const r = calcularPlazo({ desde: '2026-12-15', cantidad: 5, unidad: 'dias', regla: 'penal' })!
    expect(r.corridoDesde).toEqual({ fecha: '2026-12-20', motivo: 'Domingo' })
    expect(r.vence).toBe('2026-12-21')
  })
  it('corridos: no corre el vencimiento pero avisa', () => {
    const r = calcularPlazo({ desde: '2026-11-25', cantidad: 30, unidad: 'dias', regla: 'corridos' })!
    expect(r.vence).toBe('2026-12-25')
    expect(r.avisoInhabil).toBe('Navidad')
  })
  it('meses y años: mismo número, o el último del mes', () => {
    expect(calcularPlazo({ desde: '2027-01-31', cantidad: 1, unidad: 'meses', regla: 'corridos' })!.vence).toBe('2027-02-28')
    expect(calcularPlazo({ desde: '2024-02-29', cantidad: 3, unidad: 'anios', regla: 'corridos' })!.vence).toBe('2027-02-28')
  })
  it('respeta los feriados agregados a mano y rechaza datos malos', () => {
    expect(calcularPlazo({ desde: '2026-12-09', cantidad: 1, unidad: 'dias', regla: 'civil', extras: ['2026-12-10'] })!.vence).toBe('2026-12-11')
    expect(calcularPlazo({ desde: '', cantidad: 5, unidad: 'dias', regla: 'civil' })).toBeNull()
    expect(calcularPlazo({ desde: '2026-01-05', cantidad: 0, unidad: 'dias', regla: 'civil' })).toBeNull()
    expect(calcularPlazo({ desde: '2026-01-05', cantidad: 2, unidad: 'meses', regla: 'civil' })).toBeNull()
  })
})

describe('artículos citados por la calculadora y las plantillas', () => {
  const archivos: Record<string, string> = {
    pci: 'codigoProcCivil', ppe: 'codigoProcPenal', lab: 'codigoTrabajo', civ: 'codigoCivil', con: 'constitucion', pad: 'leyProcAdministrativo', aap: 'autoAcordadoProteccion',
  }
  const datos = import.meta.glob<{ articulos: { a: string }[] }>('../data/*.json', { eager: true, import: 'default' })
  const refs = [
    ...PLAZOS_FRECUENTES.map((p) => p.ref),
    ...Object.values(REGLAS).flatMap((r) => r.refs),
    ...PLANTILLAS_ESCRITOS.flatMap((p) => p.partes.flatMap((x) => (x.ref ? [x.ref] : []))),
  ]
  it('todos existen en los textos de la app', () => {
    const faltan = refs.filter((r) => !datos[`../data/${archivos[r.codigo]}.json`]?.articulos.some((a) => a.a === r.articulo))
    expect(faltan).toEqual([])
  })
})
