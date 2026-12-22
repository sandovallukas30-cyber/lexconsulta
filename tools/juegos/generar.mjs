// Arma src/data/juegos/terminos.json: el banco de Pasapalabra, El Acusado y parte del Quiz (sin IA).
// Cada pista es una cita textual del artículo; si no calza o delata la respuesta, falla.
// Uso: node tools/juegos/generar.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const raiz = new URL('../../', import.meta.url)
const ARCHIVO = {
  civ: 'codigoCivil', pen: 'codigoPenal', ppe: 'codigoProcPenal', pci: 'codigoProcCivil', cot: 'codigoOrgTrib', lab: 'codigoTrabajo',
  acc: 'leyAccidentesTrabajo', con: 'constitucion', com: 'codigoComercio', soc: 'leySociedadesAnonimas', ins: 'leyInsolvencia',
  tri: 'codigoTributario', pad: 'leyProcAdministrativo', trn: 'leyTransparencia', min: 'codigoMineria', agu: 'codigoAguas',
}
const plano = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const cache = {}
const articulos = (c) => (cache[c] ??= new Map(JSON.parse(readFileSync(new URL(`src/data/${ARCHIVO[c]}.json`, raiz), 'utf8')).articulos.map((a) => [a.a, a.t.replace(/\s+/g, ' ')])))

const salida = []
const malas = []
for (const linea of readFileSync(new URL('terminos.txt', import.meta.url), 'utf8').split(/\r?\n/)) {
  if (!linea.trim() || linea.startsWith('#')) continue
  const [codigo, num, palabra, inicio, fin] = linea.split('|')
  const texto = articulos(codigo).get(`Art. ${num}`)
  if (!texto) { malas.push(`${linea} → no existe el artículo`); continue }
  const i = texto.indexOf(inicio)
  const f = i < 0 ? -1 : texto.indexOf(fin, i)
  if (f < 0) { malas.push(`${codigo} ${num} ${palabra} → no calza ${i < 0 ? 'el inicio' : 'el fin'}: ${texto.slice(Math.max(0, i), Math.max(0, i) + 330)}`); continue }
  const cita = texto.slice(i, f + fin.length)
  // la respuesta (o su raíz) no puede ir en la pista: se tapa con una raya
  const raices = plano(palabra).split(' ').filter((p) => p.length > 3).map((p) => p.slice(0, Math.max(4, p.length - 2)))
  if (plano(palabra).length <= 3) raices.push(plano(palabra))
  let pista = cita
  for (const r of raices) {
    pista = pista.split(/(\s+)/).map((t) => (plano(t).replace(/^[^a-zñ]+/, '').startsWith(r) ? t.replace(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/, '_____') : t)).join('')
  }
  if (cita.length > 330 || cita.length < 12) { malas.push(`${codigo} ${num} ${palabra} → largo ${cita.length}`); continue }
  salida.push({ palabra, pista: pista[0].toUpperCase() + pista.slice(1), codigo, articulo: `Art. ${num}` })
}
if (malas.length) { console.log(malas.join('\n')); console.log(`\n${malas.length} filas por corregir, ${salida.length} bien`); process.exit(1) }
const claves = new Set(salida.map((s) => s.codigo + s.palabra))
if (claves.size !== salida.length) throw new Error('Hay términos repetidos')
writeFileSync(new URL('src/data/juegos/terminos.json', raiz), '[\n' + salida.map((s) => '  ' + JSON.stringify(s)).join(',\n') + '\n]\n')
console.log(salida.length, 'términos')
