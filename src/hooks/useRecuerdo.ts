import { useMemo } from 'react'
import { useStore } from '../store/useStore'
import { calcularRecuerdo, RAMO_ARTICULOS, todasLasTarjetas, unirEstados, type Recuerdo } from '../services/repasoHoy'

/** Cuánto recuerdas hoy de cada asignatura (y de los artículos guardados), solo donde hay tarjetas. */
export function useRecuerdoPorRamo(): Map<string, Recuerdo> {
  const academico = useStore((s) => s.academicoModulos)
  const colecciones = useStore((s) => s.colecciones)
  const repasoApuntes = useStore((s) => s.repasoApuntes)
  const pruebas = useStore((s) => s.erroresPrueba)
  return useMemo(() => {
    const grupos = new Map<string, { id: string }[]>()
    for (const t of todasLasTarjetas(academico, colecciones)) {
      const lista = grupos.get(t.ramoId)
      if (lista) lista.push(t)
      else grupos.set(t.ramoId, [t])
    }
    const estados = unirEstados(repasoApuntes, colecciones)
    return new Map([...grupos].map(([id, tarjetas]) => [id, calcularRecuerdo(tarjetas, estados, pruebas)]))
  }, [academico, colecciones, repasoApuntes, pruebas])
}

export { RAMO_ARTICULOS }
