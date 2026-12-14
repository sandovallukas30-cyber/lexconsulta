/** Avisa cuando cambia el texto de un artículo que guardaste (colecciones, notas o destacados). Se guarda en el propio
 *  dispositivo una copia del texto y se compara con el que trae la app; por eso solo puede avisar de cambios
 *  posteriores a la primera copia, y cuando se actualizan los textos de Prima Lex. */
import { create } from 'zustand'
import { useStore } from '../store/useStore'
import { cargarCodigo } from './codigos'
import type { CodigoTipo, Coleccion } from '../types'

export const CLAVE_VIGILANCIA = 'primalex-vigilados-v1'
export const MAX_VIGILADOS = 600

export interface Cambio {
  codigo: CodigoTipo
  articulo: string
  antes: string
  ahora: string
  detectado: number
}

export interface Vigilancia {
  textos: Record<string, string>
  cambios: Cambio[]
  revisado: number
}

const vacia = (): Vigilancia => ({ textos: {}, cambios: [], revisado: 0 })

/** Los espacios y saltos de línea no son una reforma. */
export const normalizarTexto = (t: string): string => t.replace(/\s+/g, ' ').trim()

/** Claves «código|artículo» de todo lo que la persona guardó. */
export function articulosGuardados(datos: { colecciones: Coleccion[]; notasArticulo: Record<string, unknown>; subrayados: Record<string, string[]> }): string[] {
  const out = new Set<string>()
  for (const c of datos.colecciones) for (const a of c.articulos) out.add(`${a.codigo}|${a.articulo}`)
  const sumar = (clave: string, separador: string) => {
    const i = clave.indexOf(separador)
    if (i > 0) out.add(`${clave.slice(0, i)}|${clave.slice(i + separador.length)}`)
  }
  for (const k of Object.keys(datos.notasArticulo)) sumar(k, ':')
  for (const [k, frases] of Object.entries(datos.subrayados)) if (frases.length) sumar(k, '::')
  return [...out].slice(0, MAX_VIGILADOS)
}

/** Compara las copias con los textos vigentes. `actual` devuelve null si el artículo no está disponible. */
export function comparar(previa: Vigilancia, claves: string[], actual: (clave: string) => string | null, ahora = Date.now()): Vigilancia {
  const textos: Record<string, string> = {}
  let cambios = previa.cambios
  for (const clave of claves) {
    const vigente = actual(clave)
    const copia = previa.textos[clave]
    if (vigente === null) {
      if (copia !== undefined) textos[clave] = copia // no se pudo leer: se conserva
      continue
    }
    textos[clave] = vigente
    if (copia === undefined || normalizarTexto(copia) === normalizarTexto(vigente)) continue
    const [codigo, articulo] = clave.split('|') as [CodigoTipo, string]
    const anterior = cambios.find((c) => c.codigo === codigo && c.articulo === articulo)
    // si ya había un aviso sin revisar, se conserva el «antes» más antiguo
    const antes = anterior?.antes ?? copia
    cambios = cambios.filter((c) => c !== anterior)
    if (normalizarTexto(antes) !== normalizarTexto(vigente)) cambios = [{ codigo, articulo, antes, ahora: vigente, detectado: ahora }, ...cambios]
  }
  return { textos, cambios, revisado: ahora }
}

export interface Trozo {
  tipo: 'igual' | 'quitado' | 'nuevo'
  texto: string
}

/** Diferencia palabra por palabra entre dos versiones. */
export function diferencias(antes: string, ahora: string): Trozo[] {
  const a = normalizarTexto(antes).split(' ')
  const b = normalizarTexto(ahora).split(' ')
  if (a.length * b.length > 4_000_000) return [{ tipo: 'quitado', texto: a.join(' ') }, { tipo: 'nuevo', texto: b.join(' ') }]
  const largo = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1))
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) largo[i][j] = a[i] === b[j] ? largo[i + 1][j + 1] + 1 : Math.max(largo[i + 1][j], largo[i][j + 1])
  }
  const out: Trozo[] = []
  const poner = (tipo: Trozo['tipo'], palabra: string) => {
    const ultimo = out[out.length - 1]
    if (ultimo?.tipo === tipo) ultimo.texto += ` ${palabra}`
    else out.push({ tipo, texto: palabra })
  }
  let i = 0
  let j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      poner('igual', a[i])
      i++
      j++
    } else if (i < a.length && (j >= b.length || largo[i + 1][j] >= largo[i][j + 1])) poner('quitado', a[i++])
    else poner('nuevo', b[j++])
  }
  return out
}

export function leerVigilancia(): Vigilancia {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE_VIGILANCIA) ?? '') as Vigilancia
    if (v && typeof v.textos === 'object' && Array.isArray(v.cambios)) return v
  } catch {
    // sin datos o dañados: se empieza de nuevo
  }
  return vacia()
}

function guardar(v: Vigilancia) {
  try {
    localStorage.setItem(CLAVE_VIGILANCIA, JSON.stringify(v))
  } catch {
    // sin espacio: el aviso se pierde, pero la app sigue
  }
}

interface EstadoVigilancia extends Vigilancia {
  revisando: boolean
  revisar: () => Promise<void>
  marcarVisto: (codigo: CodigoTipo, articulo: string) => void
  marcarTodos: () => void
}

export const useVigilancia = create<EstadoVigilancia>()((set, get) => ({
  ...leerVigilancia(),
  revisando: false,
  revisar: async () => {
    if (get().revisando) return
    set({ revisando: true })
    try {
      const claves = articulosGuardados(useStore.getState())
      const codigos = [...new Set(claves.map((c) => c.split('|')[0] as CodigoTipo))]
      const textos = new Map<string, string>()
      await Promise.all(
        codigos.map(async (codigo) => {
          const data = await cargarCodigo(codigo).catch(() => null)
          for (const a of data?.articulos ?? []) textos.set(`${codigo}|${a.a}`, a.t)
        }),
      )
      const nueva = comparar(leerVigilancia(), claves, (c) => textos.get(c) ?? null)
      guardar(nueva)
      set({ ...nueva })
    } finally {
      set({ revisando: false })
    }
  },
  marcarVisto: (codigo, articulo) => {
    const { textos, cambios, revisado } = get()
    const nueva = { textos, revisado, cambios: cambios.filter((c) => c.codigo !== codigo || c.articulo !== articulo) }
    guardar(nueva)
    set(nueva)
  },
  marcarTodos: () => {
    const nueva = { textos: get().textos, revisado: get().revisado, cambios: [] }
    guardar(nueva)
    set(nueva)
  },
}))
