import { useStore } from '../../store/useStore'
import { DESTINOS_NAVEGACION } from '../../data/destinosNavegacion'
import { nombreRamo } from '../../services/tareasPlan'

/** Tarjeta superior del panel en escritorio: «Prima Lex › [ícono] Sección». Dentro de una asignatura
 *  muestra el nombre de la asignatura. En celular y iPad vertical no se ve (ahí hay barra superior). */
export function MigasDePan() {
  const vista = useStore((s) => s.vistaActiva)
  const moduloActivoId = useStore((s) => s.moduloActivoId)
  const ramos = useStore((s) => s.ramos)
  const destino = DESTINOS_NAVEGACION.find((d) => d.id === vista)
  const dentroDeRamo = vista === 'modulos' && moduloActivoId ? nombreRamo(moduloActivoId, ramos) : null
  const etiqueta = dentroDeRamo ?? destino?.largo ?? 'Prima Lex'
  const icono = destino?.icono ?? 'ti-sun'
  return (
    <nav aria-label="Ubicación" className="migas-de-pan hidden escritorio:flex flex-shrink-0 items-center gap-2.5 h-[54px] mx-[18px] mt-4 mb-1 px-5 rounded-[18px] text-[15px]"
      style={{ background: 'var(--neu-card)', border: '1px solid var(--neu-line)' }}>
      <span style={{ color: 'var(--neu-ink3)' }}>Prima Lex</span>
      <i className="ti ti-chevron-right text-[13px]" style={{ color: 'var(--neu-ink3)' }} aria-hidden="true" />
      <i className={`ti ${icono} text-[18px]`} style={{ color: 'var(--neu-ink)' }} aria-hidden="true" />
      <span className="font-semibold truncate" style={{ color: 'var(--neu-ink)' }} aria-current="page">{etiqueta}</span>
    </nav>
  )
}
