/** Compartir un mapa mental sin servidor: va comprimido dentro del propio enlace (después de «#», así no viaja a ningún
 *  lado al abrirlo) o como archivo .json. Lo que se recibe se revisa pieza por pieza antes de agregarlo. */
import { sanearMapa } from './respaldo'
import type { MapaMental } from '../types'

export const PREFIJO_HASH = '#mapa='
const MAX_BYTES = 2_000_000
/** Sobre este largo, algunas apps de mensajería cortan el enlace. */
export const LARGO_LINK_SEGURO = 8000

/** El hash con que se abrió la app (el enrutador puede reescribir la dirección antes de que lo leamos). */
export const HASH_INICIAL = typeof window === 'undefined' ? '' : window.location.hash

function contenido(mapa: MapaMental): string {
  const { titulo, nodos, conexiones } = mapa
  return JSON.stringify({ v: 1, titulo, nodos, conexiones })
}

/** Lee un flujo completo, cortando si pasa del máximo (un enlace malicioso podría inflarse sin límite). */
async function leer(flujo: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const lector = flujo.getReader()
  const partes: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await lector.read()
    if (done) break
    total += value.length
    if (total > MAX_BYTES) {
      await lector.cancel()
      throw new Error('demasiado grande')
    }
    partes.push(value)
  }
  const out = new Uint8Array(total)
  let p = 0
  for (const x of partes) {
    out.set(x, p)
    p += x.length
  }
  return out
}

function transformar(bytes: Uint8Array, paso: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const origen = new ReadableStream<Uint8Array>({
    start(c) {
      c.enqueue(bytes)
      c.close()
    },
  })
  return leer(origen.pipeThrough(paso as unknown as ReadableWritablePair<Uint8Array, Uint8Array>))
}

const aBase64 = (bytes: Uint8Array): string => {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const deBase64 = (s: string): Uint8Array => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

export async function generarLinkMapa(mapa: MapaMental, origen = window.location.origin): Promise<string> {
  const comprimido = await transformar(new TextEncoder().encode(contenido(mapa)), new CompressionStream('gzip'))
  return `${origen}/mapas-mentales${PREFIJO_HASH}${aBase64(comprimido)}`
}

export function generarArchivoMapa(mapa: MapaMental): { nombre: string; contenido: string } {
  const slug = mapa.titulo.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  return { nombre: `mapa-${slug || 'mental'}.json`, contenido: contenido(mapa) }
}

/** Convierte el texto recibido en un mapa nuevo (con id propio), o null si no sirve. */
export function mapaDesdeTexto(texto: string, ahora = Date.now()): MapaMental | null {
  try {
    if (texto.length > MAX_BYTES) return null
    const crudo = JSON.parse(texto) as Record<string, unknown>
    if (!crudo || crudo.v !== 1 || typeof crudo.titulo !== 'string') return null
    const mapa = sanearMapa({ titulo: crudo.titulo.slice(0, 200), nodos: crudo.nodos, conexiones: crudo.conexiones, id: crypto.randomUUID() }, ahora)
    return mapa && mapa.nodos.length > 0 ? { ...mapa, fechaCreacion: ahora, fechaModificacion: ahora, moduloId: undefined } : null
  } catch {
    return null
  }
}

export async function mapaDesdeHash(hash: string): Promise<MapaMental | null> {
  if (!hash.startsWith(PREFIJO_HASH)) return null
  try {
    const bytes = await transformar(deBase64(hash.slice(PREFIJO_HASH.length)), new DecompressionStream('gzip'))
    return mapaDesdeTexto(new TextDecoder().decode(bytes))
  } catch {
    return null
  }
}
