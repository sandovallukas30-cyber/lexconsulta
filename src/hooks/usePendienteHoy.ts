import { useMemo } from 'react'
import { useStore } from '../store/useStore'
import { contarHoy, todasLasTarjetas, unirEstados, type PendienteHoy } from '../services/repasoHoy'

/** Lo que hay para repasar hoy, sumando apuntes y artículos guardados. */
export function usePendienteHoy(): PendienteHoy {
  const academico = useStore((s) => s.academicoModulos)
  const colecciones = useStore((s) => s.colecciones)
  const repasoApuntes = useStore((s) => s.repasoApuntes)
  return useMemo(() => contarHoy(todasLasTarjetas(academico, colecciones), unirEstados(repasoApuntes, colecciones)), [academico, colecciones, repasoApuntes])
}
