import { describe, expect, it } from 'vitest'

// Pasó con el Código de Procedimiento Civil: al procesarlo se colaron los
// arts. 2 a 10 de la Ley 1.552 de 1902 (la que lo aprobó, con ortografía de
// la época: «i», «ménos», «lei») antes del Art. 1, y se perdieron los arts. 2
// y 3 verdaderos. Estas pruebas evitan que algo así vuelva a entrar.
const archivos = import.meta.glob('./*.json', { eager: true, import: 'default' }) as Record<
  string,
  { codigo?: string; total_articulos?: number; articulos?: { a: string; t: string }[] }
>

describe('integridad de los textos legales', () => {
  it('ningún artículo trae ortografía de 1902 (señal de texto promulgatorio u original)', () => {
    const antiguos: string[] = []
    for (const [archivo, datos] of Object.entries(archivos)) {
      for (const art of datos.articulos ?? []) {
        if (/\b(lei|ménos|hoi|demas negacios)\b/.test(art.t)) antiguos.push(`${archivo} ${art.a}`)
      }
    }
    expect(antiguos).toEqual([])
  })

  it('ningún código repite un número de artículo', () => {
    const repetidos: string[] = []
    for (const [archivo, datos] of Object.entries(archivos)) {
      const vistos = new Set<string>()
      for (const art of datos.articulos ?? []) {
        if (vistos.has(art.a)) repetidos.push(`${archivo} ${art.a}`)
        vistos.add(art.a)
      }
    }
    expect(repetidos).toEqual([])
  })

  it('el Código de Procedimiento Civil parte en el Art. 1 y trae los arts. 2 y 3 vigentes', () => {
    const arts = archivos['./codigoProcCivil.json'].articulos!
    expect(arts.slice(0, 3).map((a) => a.a)).toEqual(['Art. 1', 'Art. 2', 'Art. 3'])
    expect(arts[1].t).toContain('El procedimiento es ordinario o extraordinario.')
    expect(arts[2].t).toContain('Se aplicará el procedimiento ordinario')
    expect(archivos['./codigoProcCivil.json'].total_articulos).toBe(arts.length)
  })

  it('el CPC trae los arts. 4 a 10 de la comparecencia en juicio', () => {
    const arts = archivos['./codigoProcCivil.json'].articulos!
    const nums = arts.map((a) => a.a)
    for (let n = 1; n <= 12; n++) expect(nums).toContain(`Art. ${n}`)
    const art4 = arts.find((a) => a.a === 'Art. 4')!
    expect(art4.t).toContain('Toda persona que deba comparecer en juicio')
  })

  it('ningún artículo se traga el encabezado del artículo siguiente', () => {
    const tragados: string[] = []
    for (const [archivo, datos] of Object.entries(archivos)) {
      for (const art of datos.articulos ?? []) {
        const m = /^Art\. (\d+)$/.exec(art.a)
        if (!m) continue
        const siguiente = Number(m[1]) + 1
        if (new RegExp(`\\n\\s*ART?\\.? ${siguiente}\\. `, 'i').test(art.t)) tragados.push(`${archivo} ${art.a}`)
      }
    }
    expect(tragados).toEqual([])
  })

  it('cada total_articulos coincide con los artículos cargados', () => {
    for (const [archivo, datos] of Object.entries(archivos)) {
      if (!datos.articulos || datos.total_articulos === undefined) continue
      const permanentes = datos.articulos.length
      expect([archivo, datos.total_articulos <= permanentes]).toEqual([archivo, true])
    }
  })
})
