import { useMemo } from 'react'
import { useStore } from '../../store/useStore'
import { useEnfoque } from '../../store/useEnfoque'
import { MODULOS } from '../../data/modulos'
import { horasMin, minutosPorRamo } from '../../services/enfoque'
import { colorRamo, hoyISO, nombreRamo, sumarDiasISO } from '../../services/tareasPlan'

/** Progreso visible en Hoy (punto 15 del plan): minutos de enfoque por asignatura en los últimos
 *  7 días (cada una con su color) y dominio por área según lo respondido en Práctica.
 *  Solo muestra datos que existen: sin enfoque ni práctica, no dibuja barras vacías. */
export function TuAvance() {
  const ramos = useStore((s) => s.ramos)
  const progreso = useStore((s) => s.progresoModulos)
  const sesiones = useEnfoque((e) => e.sesiones)
  const setVista = useStore((s) => s.setVistaActiva)

  const desde = sumarDiasISO(hoyISO(), -6)
  const porRamo = useMemo(
    () => minutosPorRamo(sesiones, desde).filter((m) => m.ramoId && nombreRamo(m.ramoId, ramos)).slice(0, 5),
    [sesiones, desde, ramos]
  )
  const maxMin = Math.max(1, ...porRamo.map((m) => m.minutos))
  const dominio = useMemo(
    () =>
      MODULOS.map((m) => ({ modulo: m, p: progreso[m.id] }))
        .filter((x) => (x.p?.ejerciciosResueltos ?? 0) > 0)
        .sort((a, b) => (b.p?.porcentajeDominio ?? 0) - (a.p?.porcentajeDominio ?? 0))
        .slice(0, 4),
    [progreso]
  )

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-[13px] font-bold mb-2" style={{ color: 'var(--neu-ink2)' }}>Enfoque por asignatura · últimos 7 días</h3>
        {porRamo.length === 0 ? (
          <p className="text-[13px]" style={{ color: 'var(--neu-ink3)' }}>
            Cuando hagas un bloque de enfoque con una asignatura elegida, aquí ves cuánto le dedicaste.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {porRamo.map((m) => {
              const color = colorRamo(m.ramoId, ramos)
              return (
                <li key={m.ramoId}>
                  <div className="flex items-baseline justify-between gap-3 text-[13px]">
                    <span className="font-semibold truncate" style={{ color: 'var(--neu-ink)' }}>{nombreRamo(m.ramoId, ramos)}</span>
                    <span className="tabular-nums flex-shrink-0" style={{ color: 'var(--neu-ink2)' }}>{horasMin(m.minutos)}</span>
                  </div>
                  <div className="h-1.5 rounded-full mt-1 overflow-hidden" style={{ background: 'var(--neu-bg3)' }} aria-hidden="true">
                    <div className="h-full rounded-full" style={{ width: `${Math.max(4, (m.minutos / maxMin) * 100)}%`, background: color }} />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      <div>
        <h3 className="text-[13px] font-bold mb-2" style={{ color: 'var(--neu-ink2)' }}>Dominio por área · según Práctica</h3>
        {dominio.length === 0 ? (
          <p className="text-[13px]" style={{ color: 'var(--neu-ink3)' }}>
            Responde preguntas en{' '}
            <button onClick={() => setVista('practica')} className="underline font-semibold" style={{ color: 'var(--neu-ink)' }}>Práctica</button>{' '}
            y aquí aparece cuánto dominas cada área.
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-2">
            {dominio.map(({ modulo, p }) => (
              <li key={modulo.id} className="rounded-xl p-3" style={{ background: 'var(--neu-bg)' }}>
                <p className="text-[13px] font-semibold truncate" style={{ color: 'var(--neu-ink)' }}>{modulo.nombre}</p>
                <p className="titulo-serif text-[22px] leading-tight tabular-nums" style={{ color: 'var(--neu-ink)' }}>
                  {p?.porcentajeDominio ?? 0}
                  <span className="text-[13px] font-sans font-medium" style={{ color: 'var(--neu-ink2)' }}> %</span>
                </p>
                <p className="text-[12px]" style={{ color: 'var(--neu-ink3)' }}>{p?.ejerciciosResueltos} {p?.ejerciciosResueltos === 1 ? 'pregunta' : 'preguntas'}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
