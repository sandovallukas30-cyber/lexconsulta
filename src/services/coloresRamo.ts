/** Un color por asignatura (rediseño de diciembre de 2026): tonos apagados, de tinta sobre papel,
 *  que se distinguen entre sí y aguantan texto blanco encima (4,5:1 o más). El último es la tinta
 *  del tema. Una asignatura nueva toma el siguiente de la lista. */
export const COLORES_RAMO = [
  '#3f7d58', // salvia
  '#3d5f99', // azul pizarra
  '#9a5f24', // ocre
  '#8a4a7a', // ciruela
  '#a8473a', // terracota
  '#2f7178', // petróleo
  '#6352a0', // lavanda
  '#69692a', // oliva
  'var(--accent-base)', // tinta
] as const

export function colorParaNuevoRamo(cuantosHay: number): string {
  return COLORES_RAMO[cuantosHay % COLORES_RAMO.length]
}
