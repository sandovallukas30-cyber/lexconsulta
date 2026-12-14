// Los tonos de Prima Lex (Configuración → Apariencia). Cada uno cambia el degradado del menú, las fichas,
// los botones y lo seleccionado; las letras van siempre en negro o blanco. Los colores están en base.css,
// por `data-color` (la raíz del documento) o `data-muestra` (la muestra de Configuración).

export type TemaColorId = 'lex' | 'azul' | 'esmeralda' | 'ambar' | 'indigo' | 'negro'

export interface TemaColor {
  id: TemaColorId
  nombre: string
  /** Nombre cuando los colores van sólidos (un solo color en vez de dos). */
  nombreSolido: string
}

export type EstiloColor = 'degradado' | 'solido'

export const TEMAS: TemaColor[] = [
  { id: 'lex', nombre: 'Lila y rosa', nombreSolido: 'Lila' },
  { id: 'azul', nombre: 'Celeste', nombreSolido: 'Celeste' },
  { id: 'esmeralda', nombre: 'Menta', nombreSolido: 'Menta' },
  { id: 'ambar', nombre: 'Durazno', nombreSolido: 'Durazno' },
  { id: 'indigo', nombre: 'Lila y celeste', nombreSolido: 'Índigo' },
  { id: 'negro', nombre: 'Negro', nombreSolido: 'Negro' },
]

/** Colores que existieron antes: quien tenía uno guardado (o lo trae de un respaldo) cae en el más parecido. */
const ANTERIORES: Record<string, TemaColorId> = { borgona: 'ambar', violeta: 'lex', pizarra: 'azul' }

export function obtenerTema(id: string): TemaColor {
  const vigente = ANTERIORES[id] ?? id
  return TEMAS.find((t) => t.id === vigente) ?? TEMAS[0]
}

export function aplicarTema(id: string, estilo: EstiloColor = 'degradado'): void {
  if (typeof document === 'undefined') return
  // data-color y no data-tema: data-tema es claro u oscuro (App.tsx), y pisarlo apagaba los tokens del modo oscuro
  document.documentElement.setAttribute('data-color', obtenerTema(id).id)
  document.documentElement.setAttribute('data-relleno', estilo)
}
