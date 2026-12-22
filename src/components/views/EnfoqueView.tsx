import { SelectPrima } from '../ui/SelectPrima'
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence } from 'framer-motion'
import { useStore } from '../../store/useStore'
import { registrarUso } from '../../services/uso'
import { avisar } from '../../store/useAvisos'
import { useEnfoque, esFlow, msEnfocados, msMostrados } from '../../store/useEnfoque'
import { useAhora } from '../../hooks/useMotorEnfoque'
import { AnilloProgreso } from '../ui/AnilloProgreso'
import { Segmentado } from '../ui/Segmentado'
import { CalificarSesion } from '../ui/CalificarSesion'
import { EnfoqueEstadisticas } from '../enfoque/EnfoqueEstadisticas'
import { EnfoqueHistorial } from '../enfoque/EnfoqueHistorial'
import { ContenidoAmbiente } from '../enfoque/PanelAmbiente'
import { FondoEnfoque, useConFondo } from '../enfoque/FondoEnfoque'
import { useEnfoqueLocal } from '../../store/useEnfoqueLocal'
import { SONIDOS } from '../../services/ambiente'
import { esFondo, infoFondo } from '../../services/fondos'
import { useSala } from '../../store/useSala'
import { SelectorRamo } from '../ui/SelectorRamo'
import { colorRamo, hoyISO, nombreRamo } from '../../services/tareasPlan'
import {
  horasMin,
  minutosEnFecha,
  mmss,
  NOMBRE_MODO,
  rachaMeta,
  type Modo,
  type Tecnica,
} from '../../services/enfoque'

const ModoConcentracion = lazy(() => import('../enfoque/ModoConcentracion').then((m) => ({ default: m.ModoConcentracion })))


function useEstilos() {
  const modoOscuro = useStore((s) => s.modoOscuro)
  return {
    modoOscuro,
    tarjeta: `rounded-tarjeta border p-4 sm:p-5 shadow-tarjeta ${modoOscuro ? 'bg-zinc-800/60 border-zinc-800' : 'bg-white border-zinc-200'}`,
    campo: `h-control px-3 rounded-control border text-sm outline-none campo-foco w-full ${
      modoOscuro ? 'bg-zinc-800 border-zinc-700 text-zinc-100' : 'bg-white border-zinc-300 text-zinc-900'
    }`,
    suave: modoOscuro ? 'text-zinc-400' : 'text-zinc-500',
    titulo: modoOscuro ? 'text-white' : 'text-zinc-900',
  }
}

function Paso({
  etiqueta, valor, min, max, onChange, unidad = 'min', deshabilitado,
}: {
  etiqueta: string
  valor: number
  min: number
  max: number
  onChange: (n: number) => void
  unidad?: string
  deshabilitado?: boolean
}) {
  const e = useEstilos()
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className={`text-sm ${e.modoOscuro ? 'text-zinc-300' : 'text-zinc-700'}`}>{etiqueta}</span>
      <div className="flex items-center gap-1.5">
        <button
          aria-label={`Menos ${etiqueta}`}
          disabled={deshabilitado || valor <= min}
          onClick={() => onChange(Math.max(min, valor - 1))}
          className="boton boton-suave boton-chico boton-icono"
        >
          <i className="ti ti-minus" aria-hidden="true" />
        </button>
        <span className={`w-16 text-center text-sm font-semibold tabular-nums ${e.titulo}`}>
          {valor} {unidad}
        </span>
        <button
          aria-label={`Más ${etiqueta}`}
          disabled={deshabilitado || valor >= max}
          onClick={() => onChange(Math.min(max, valor + 1))}
          className="boton boton-suave boton-chico boton-icono"
        >
          <i className="ti ti-plus" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

/** Botón grande que abre un panel (Ajustes, Fondo y sonido): con ícono, título y un resumen de lo elegido. */
function BotonPastel({ icono, titulo, resumen, fondo, abierto, onClick }: { icono: string; titulo: string; resumen: string; fondo: string; abierto: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-expanded={abierto}
      className="flex items-center gap-3 text-left rounded-2xl px-4 py-3 min-h-[56px] transition-transform active:scale-[0.98]"
      style={{ background: fondo, color: 'var(--neu-ink)', outline: abierto ? '2px solid var(--trazo)' : 'none', outlineOffset: '-2px' }}
    >
      <i className={`ti ${icono} text-xl`} aria-hidden="true" />
      <span className="flex-1 min-w-0">
        <span className="block text-xs font-semibold" style={{ color: 'var(--neu-ink)', opacity: 0.8 }}>{titulo}</span>
        <span className="block text-[15px] font-bold truncate">{resumen}</span>
      </span>
      <i className={`ti ti-chevron-down text-sm transition-transform ${abierto ? 'rotate-180' : ''}`} aria-hidden="true" />
    </button>
  )
}

/** Duraciones típicas para cambiar con un toque (enfoque · descanso corto; el largo va aparte). */
const DURACIONES = [
  { foco: 25, corto: 5, largo: 15 },
  { foco: 50, corto: 10, largo: 20 },
  { foco: 90, corto: 20, largo: 30 },
]

function Temporizador({ concentracion }: { concentracion: boolean }) {
  const e = useEstilos()
  const s = useEnfoque()
  const tareas = useStore((st) => st.tareasPlan)
  const unidadesRamo = useStore((st) => (s.ramoId ? st.academicoModulos[s.ramoId]?.unidades : undefined)) ?? []
  const [panel, setPanel] = useState(false)
  // Escape cierra el panel lateral
  useEffect(() => {
    if (!panel) return
    const alTeclear = (ev: KeyboardEvent) => ev.key === 'Escape' && setPanel(false)
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [panel])
  const conFondo = useConFondo()
  const fondoId = useEnfoqueLocal((st) => st.fondo)
  const sonidoId = useEnfoqueLocal((st) => st.sonido)
  const nombreFondo = infoFondo(esFondo(fondoId) ? fondoId : 'ninguno').nombre
  const nombreSonido = SONIDOS.find(([id]) => id === sonidoId)?.[1]
  const corriendo = s.estado === 'corriendo'
  const ahora = useAhora(corriendo)
  const flow = esFlow(s)
  const ms = msMostrados(s, ahora)
  const enfocadoMin = Math.floor(msEnfocados(s, ahora) / 60_000)

  // el anillo: en Pomodoro se vacía; en Flowtime se llena con cada bloque del largo de un Pomodoro
  const bloque = Math.max(60_000, s.ajustes.foco * 60_000)
  const progreso = flow ? (ms % bloque) / bloque || (ms > 0 ? 1 : 0) : s.totalMs ? ms / s.totalMs : 0
  const color = 'var(--trazo)' // tinta oscura (en oscuro, clara), también en los descansos
  const detenido = s.estado === 'detenido'

  const pendientes = useMemo(
    () => tareas.filter((t) => !t.hecha && (!s.ramoId || !t.ramoId || t.ramoId === s.ramoId)),
    [tareas, s.ramoId]
  )

  // la unidad y la tarea se eligen en Ajustes; aquí solo se recuerdan
  const objetivo = [unidadesRamo.find((u) => u.id === s.unidadId)?.nombre, tareas.find((t) => t.id === s.tareaId)?.titulo].filter(Boolean).join(' · ')

  // barra espaciadora: iniciar o pausar (si no estás escribiendo ni sobre un botón)
  useEffect(() => {
    const alTeclear = (ev: KeyboardEvent) => {
      if (ev.code !== 'Space' || ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat) return
      const el = ev.target instanceof HTMLElement ? ev.target : null
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(el.tagName) || el.closest('[role=dialog],[role=menu],[role=listbox]'))) return
      ev.preventDefault()
      const st = useEnfoque.getState()
      if (st.estado === 'corriendo') st.pausar()
      else st.iniciar()
    }
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [])

  const alIniciar = () => {
    // pedir permiso de avisos con un gesto del usuario, solo la primera vez
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') void Notification.requestPermission()
    s.iniciar()
  }

  const etiquetaCentro = s.modo === 'foco' ? (flow ? 'Flowtime' : 'Enfoque') : NOMBRE_MODO[s.modo]
  const puedeTerminar = s.modo === 'foco' && s.estado !== 'detenido' && enfocadoMin >= 1

  return (
    <section className={`${e.tarjeta} enf-tarjeta relative overflow-hidden flex flex-col items-center${conFondo ? ' enf-con-fondo' : ''}`} aria-label="Temporizador">
      {/* el fondo elegido se ve aquí mismo (no solo en el modo concentración); con ese modo abierto no se dibuja dos veces */}
      {!concentracion && <FondoEnfoque />}
      <div className="relative z-10 w-full flex flex-col items-center">
      <div className="w-full max-w-xs mt-6">
        <label className="block">
          <span className={`block text-xs font-medium mb-1 ${e.suave}`}>¿De qué asignatura?</span>
          <SelectorRamo
            valor={s.ramoId}
            onChange={(v) => s.setObjetivo(v, v === s.ramoId ? s.tareaId : null)}
            className={e.campo}
            etiqueta="Asignatura de la sesión"
            textoVacio="Sin asignatura"
          />
        </label>
        {objetivo && <p className={`text-xs mt-1.5 text-center truncate ${e.suave}`}>{objetivo}</p>}
      </div>

      <div className="my-4">
        <AnilloProgreso
          progreso={progreso}
          tamano={210}
          grosor={14}
          color={color}
          modoOscuro={e.modoOscuro}
          etiqueta={`${etiquetaCentro}: ${mmss(ms)}`}
        >
          <span className={`text-5xl font-bold tabular-nums tracking-tight ${e.titulo}`} aria-live="off">
            {mmss(ms)}
          </span>
          <span className={`text-sm mt-1 ${e.suave}`}>{etiquetaCentro}</span>
          {s.modo === 'foco' && s.estado !== 'detenido' && !flow && (
            <span className={`text-xs mt-1 ${e.suave}`}>{enfocadoMin} min enfocados</span>
          )}
        </AnilloProgreso>
      </div>

      <div className="flex items-center gap-2">
        <button onClick={s.reiniciar} aria-label="Reiniciar" title="Reiniciar" disabled={detenido && !flow} className="boton boton-suave boton-icono">
          <i className="ti ti-rotate" aria-hidden="true" />
        </button>
        <button
          onClick={corriendo ? s.pausar : alIniciar}
          className="boton boton-primario px-8 min-w-[140px]"
          style={{ background: 'var(--tinta-boton)', color: 'var(--tinta-boton-texto)' }}
        >
          <i className={`ti ${corriendo ? 'ti-player-pause' : 'ti-player-play'}`} aria-hidden="true" />
          {corriendo ? 'Pausar' : s.estado === 'pausado' ? 'Reanudar' : 'Iniciar'}
        </button>
        {s.modo === 'foco' ? (
          <button
            onClick={s.terminar}
            disabled={!puedeTerminar}
            aria-label="Terminar y guardar la sesión"
            title="Terminar y guardar la sesión"
            className="boton boton-suave boton-icono"
          >
            <i className="ti ti-flag-check" aria-hidden="true" />
          </button>
        ) : (
          <button onClick={s.saltarDescanso} aria-label="Saltar el descanso" title="Saltar el descanso" className="boton boton-suave boton-icono">
            <i className="ti ti-player-skip-forward" aria-hidden="true" />
          </button>
        )}
      </div>
      {s.modo === 'foco' && s.estado !== 'detenido' && !puedeTerminar && (
        <p className="text-xs text-center mt-2" style={{ color: 'var(--neu-ink2)' }}>
          Para guardar esta sesión hace falta al menos 1 minuto enfocado.
        </p>
      )}

      <div className="flex items-center justify-center gap-2 mt-4 flex-wrap">
        {!flow && s.estado !== 'detenido' && (
          <button onClick={() => { s.extender(5); avisar.info('Se sumaron 5 minutos a este tramo') }} className="boton boton-fantasma boton-chico" title="Sumar 5 minutos a este tramo" aria-label="Sumar 5 minutos a este tramo">
            <i className="ti ti-plus" aria-hidden="true" /> 5 min
          </button>
        )}
        {s.modo === 'foco' && s.inicioSesion !== null && (
          <button onClick={s.distraje} className="boton boton-fantasma boton-chico" title="Anota cuando te distraes: alimenta tus patrones">
            <i className="ti ti-bolt" aria-hidden="true" /> Me distraje{s.distracciones > 0 ? ` · ${s.distracciones}` : ''}
          </button>
        )}
      </div>

      <div className="w-full max-w-md mt-4"><CalificarSesion /></div>

      <div className="flex items-center gap-1.5 mt-5" aria-label={`Ciclo: ${s.ciclo % s.ajustes.cada} de ${s.ajustes.cada} enfoques`} role="img">
        {Array.from({ length: s.ajustes.cada }).map((_, i) => (
          <span
            key={i}
            className="w-2.5 h-2.5 rounded-full transition-colors"
            style={{ background: i < s.ciclo % s.ajustes.cada ? 'var(--accent-base)' : e.modoOscuro ? '#323c4e' : '#d5dbe6' }}
          />
        ))}
      </div>

      <div className="w-full max-w-md mt-6 grid">
        <BotonPastel
          icono="ti-adjustments-horizontal"
          titulo="Ajustes"
          resumen={[flow ? 'Flowtime' : `Pomodoro ${s.ajustes.foco} · ${s.ajustes.corto}`, fondoId !== 'ninguno' && nombreFondo, sonidoId !== 'apagado' && nombreSonido].filter(Boolean).join(' · ')}
          fondo="var(--tinte)"
          abierto={panel}
          onClick={() => setPanel((a) => !a)}
        />
      </div>
      {panel && createPortal(
        <div className="fixed inset-0 z-[60]" role="presentation">
          <div className="absolute inset-0" style={{ background: 'rgba(15,16,32,.28)' }} onClick={() => setPanel(false)} />
          <aside
            role="dialog"
            aria-label="Ajustes del enfoque"
            className="enf-panel-lateral absolute top-3 bottom-3 right-3 w-[min(400px,calc(100vw-24px))] overflow-y-auto rounded-[26px] p-5 space-y-5"
            style={{ background: 'var(--neu-card)', color: 'var(--neu-ink)', boxShadow: 'var(--sombra-marco)' }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Ajustes</h2>
              <button onClick={() => setPanel(false)} className="boton boton-suave boton-icono" aria-label="Cerrar">
                <i className="ti ti-x" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3">
              <label className="block">
                <span className={`block text-xs font-medium mb-1 ${e.suave}`}>¿Con qué tarea?</span>
                <SelectPrima
                  aria-label="Tarea de la sesión"
                  value={s.tareaId ?? ''}
                  onChange={(ev) => {
                    const t = tareas.find((x) => x.id === ev.target.value)
                    s.setObjetivo(t?.ramoId ?? s.ramoId, t?.id ?? null)
                  }}
                  className={e.campo}
                >
                  <option value="">Sin tarea</option>
                  {pendientes.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.titulo}
                    </option>
                  ))}
                </SelectPrima>
              </label>
              {unidadesRamo.length > 0 && (
                <label className="block">
                  <span className={`block text-xs font-medium mb-1 ${e.suave}`}>¿Qué unidad?</span>
                  <SelectPrima aria-label="Unidad de la sesión" value={s.unidadId ?? ''} onChange={(ev) => s.setUnidad(ev.target.value || null)} className={e.campo}>
                    <option value="">Todo el ramo</option>
                    {unidadesRamo.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.nombre}
                      </option>
                    ))}
                  </SelectPrima>
                </label>
              )}
            </div>
            <Segmentado<Tecnica>
              id="tecnica"
              etiqueta="Técnica"
              valor={s.tecnica}
              onChange={s.setTecnica}
              deshabilitado={!detenido}
              opciones={[
                { valor: 'pomodoro', texto: 'Pomodoro' },
                { valor: 'flowtime', texto: 'Flowtime' },
              ]}
            />
            <p className={`text-xs ${e.suave}`}>
              {flow
                ? 'Flowtime: el reloj sube mientras te concentras y paras cuando quieras; el descanso se sugiere según cuánto enfocaste.'
                : `Pomodoro: ${s.ajustes.foco} min de enfoque y ${s.ajustes.corto} de descanso; cada ${s.ajustes.cada} enfoques, un descanso largo de ${s.ajustes.largo}.`}
            </p>
            {detenido && !flow && s.modo === 'foco' && (
              <div className="flex items-center justify-center gap-1.5 mt-4 flex-wrap" role="group" aria-label="Duraciones rápidas">
                {DURACIONES.map((d) => {
                  const activa = s.ajustes.foco === d.foco && s.ajustes.corto === d.corto
                  return (
                    <button
                      key={d.foco}
                      onClick={() => s.ajustar({ foco: d.foco, corto: d.corto, largo: d.largo })}
                      aria-pressed={activa}
                      title={`${d.foco} min de enfoque, ${d.corto} de descanso`}
                      aria-label={`${d.foco} · ${d.corto}: ${d.foco} minutos de enfoque y ${d.corto} de descanso`}
                      className={`boton boton-chico ${activa ? 'boton-primario' : 'boton-fantasma'}`}
                    >
                      {d.foco} · {d.corto}
                    </button>
                  )
                })}
              </div>
            )}
            <div className="grid grid-cols-3 gap-2">
              {([
                ['Enfoque (min)', 'foco', 5, 120],
                ['Descanso corto', 'corto', 1, 30],
                ['Descanso largo', 'largo', 5, 60],
              ] as const).map(([et, k, min, max]) => (
                <label key={k} className="block text-xs font-semibold" style={{ color: 'var(--neu-ink2)' }}>
                  {et}
                  <input
                    type="number"
                    min={min}
                    max={max}
                    value={s.ajustes[k]}
                    disabled={s.estado === 'corriendo'}
                    onChange={(ev) => {
                      const n = Math.round(Number(ev.target.value))
                      if (n >= min && n <= max) s.ajustar({ [k]: n })
                    }}
                    className="mt-1 w-full rounded-xl px-3 min-h-[44px] text-sm font-semibold outline-none border border-transparent focus:border-[var(--accent-base)]"
                    style={{ background: 'var(--neu-bg3)', color: 'var(--neu-ink)' }}
                  />
                </label>
              ))}
            </div>
            <div className={`divide-y ${e.modoOscuro ? 'divide-zinc-800' : 'divide-zinc-100'}`}>
              <Paso etiqueta="Largo cada" valor={s.ajustes.cada} min={2} max={8} unidad="enfoques" onChange={(n) => s.ajustar({ cada: n })} />
              <Paso etiqueta="Meta del día" valor={s.ajustes.metaDia} min={15} max={600} onChange={(n) => s.ajustar({ metaDia: n })} />
              <label className="flex items-center justify-between py-2 cursor-pointer">
                <span className="text-sm">Sonido al terminar</span>
                <input type="checkbox" checked={s.ajustes.sonido} onChange={(ev) => s.ajustar({ sonido: ev.target.checked })} style={{ accentColor: 'var(--accent-base)' }} className="w-4 h-4" />
              </label>
              <label className="flex items-center justify-between py-2 cursor-pointer">
                <span className="text-sm">Empezar solo el siguiente tramo</span>
                <input type="checkbox" checked={s.ajustes.autoSiguiente} onChange={(ev) => s.ajustar({ autoSiguiente: ev.target.checked })} style={{ accentColor: 'var(--accent-base)' }} className="w-4 h-4" />
              </label>
            </div>
            <div>
              <p className={`text-xs font-semibold mb-1 ${e.suave}`}>Pasar a mano a un descanso</p>
            <Segmentado<Modo>
              id="modo"
              etiqueta="Modo del temporizador"
              valor={s.modo}
              onChange={s.setModo}
              deshabilitado={!detenido}
              opciones={[
                { valor: 'foco', texto: 'Enfoque' },
                { valor: 'corto', texto: 'Descanso corto' },
                { valor: 'largo', texto: 'Descanso largo' },
              ]}
            />
            </div>
            <ContenidoAmbiente />
          </aside>
        </div>,
        document.body
      )}
      </div>
    </section>
  )
}

function Resumen() {
  const e = useEstilos()
  const sesiones = useEnfoque((s) => s.sesiones)
  const ajustes = useEnfoque((s) => s.ajustes)
  const hoy = hoyISO()
  const minHoy = minutosEnFecha(sesiones, hoy)
  const racha = rachaMeta(sesiones, ajustes.metaDia, hoy)

  return (
    <div className="space-y-4">
      <section className={`${e.tarjeta} flex items-center gap-5`} style={{ background: 'var(--pastel-durazno)', borderColor: 'transparent' }} aria-label="Meta del día">
        <AnilloProgreso progreso={minHoy / Math.max(1, ajustes.metaDia)} tamano={96} grosor={9} modoOscuro={e.modoOscuro} etiqueta={`${minHoy} de ${ajustes.metaDia} minutos hoy`}>
          <span className={`text-lg font-bold tabular-nums ${e.titulo}`}>{Math.round(Math.min(1, minHoy / Math.max(1, ajustes.metaDia)) * 100)}%</span>
        </AnilloProgreso>
        <div>
          <div className={`text-xs font-semibold uppercase tracking-wide ${e.suave}`}>Hoy</div>
          <div className={`text-2xl font-bold ${e.titulo}`}>{horasMin(minHoy)}</div>
          <div className={`text-xs ${e.suave}`}>
            meta {horasMin(ajustes.metaDia)}
            {racha > 0 && ` · ${racha} ${racha === 1 ? 'día' : 'días'} seguidos con meta`}
          </div>
        </div>
      </section>

    </div>
  )
}

function SesionesDeHoy() {
  const e = useEstilos()
  const sesiones = useEnfoque((s) => s.sesiones)
  const eliminar = useEnfoque((s) => s.eliminarSesion)
  const registrar = useEnfoque((s) => s.registrarManual)
  const ramos = useStore((s) => s.ramos)
  const tareas = useStore((s) => s.tareasPlan)
  const [manual, setManual] = useState('')
  const hoy = hoyISO()
  const delDia = sesiones.filter((x) => x.fecha === hoy).sort((a, b) => b.inicio - a.inicio)

  return (
    <section className={e.tarjeta} aria-label="Sesiones de hoy">
      <h2 className={`text-sm font-semibold mb-2 ${e.modoOscuro ? 'text-zinc-200' : 'text-zinc-800'}`}>Sesiones de hoy</h2>
      {delDia.length === 0 ? (
        <p className={`text-sm py-2 ${e.suave}`}>Aún no hay sesiones hoy. Una sesión se guarda al terminar el tiempo o al apretar «Terminar y guardar» (desde 1 minuto), y queda aquí y en la pestaña Historial.</p>
      ) : (
        <ul className={`divide-y ${e.modoOscuro ? 'divide-zinc-800' : 'divide-zinc-100'}`}>
          {delDia.map((x) => {
            const hora = new Date(x.inicio).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })
            const tarea = x.tareaId ? tareas.find((t) => t.id === x.tareaId)?.titulo : null
            return (
              <li key={x.id} className="flex items-center gap-3 py-2">
                <span className="w-2 h-8 rounded-full flex-shrink-0" style={{ background: colorRamo(x.ramoId, ramos) }} aria-hidden="true" />
                <div className="flex-1 min-w-0">
                  <div className={`text-sm font-medium ${e.titulo}`}>
                    {horasMin(x.minutos)} <span className={`font-normal ${e.suave}`}>· {hora}</span>
                  </div>
                  <div className={`text-xs truncate ${e.suave}`}>{[nombreRamo(x.ramoId, ramos), tarea].filter(Boolean).join(' · ') || 'Sin asignatura'}</div>
                </div>
                <button onClick={() => eliminar(x.id)} aria-label="Eliminar sesión" className="boton boton-fantasma boton-chico boton-icono">
                  <i className="ti ti-trash text-sm" aria-hidden="true" />
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <p className={`text-xs font-medium mt-3 mb-1 ${e.suave}`}>¿Estudiaste sin el reloj?</p>
      <form
        className="flex gap-2"
        onSubmit={(ev) => {
          ev.preventDefault()
          registrar(Number(manual))
          setManual('')
        }}
      >
        <input
          type="number"
          min={1}
          max={600}
          inputMode="numeric"
          value={manual}
          onChange={(ev) => setManual(ev.target.value)}
          aria-label="Minutos estudiados sin el temporizador"
          placeholder="Minutos"
          className={`${e.campo} min-w-0`}
        />
        <button type="submit" disabled={!(Number(manual) >= 1)} className="boton boton-suave">
          Registrar
        </button>
      </form>
    </section>
  )
}

type Pestana = 'temporizador' | 'estadisticas' | 'historial'

export function EnfoqueView() {
  const e = useEstilos()
  const [pestana, setPestana] = useState<Pestana>('temporizador')
  const [concentracion, setConcentracion] = useState(false)
  return (
    <div className={`h-full overflow-y-auto ${e.modoOscuro ? 'bg-zinc-900' : 'bg-zinc-50'}`}>
      <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Segmentado<Pestana>
            id="enfoque-pestana"
            etiqueta="Secciones de Enfoque"
            valor={pestana}
            onChange={setPestana}
            opciones={[
              { valor: 'temporizador', texto: 'Temporizador' },
              { valor: 'estadisticas', texto: 'Estadísticas' },
              { valor: 'historial', texto: 'Historial' },
            ]}
          />
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                registrarUso('enfoque.concentracion')
                setConcentracion(true)
              }}
              className="boton boton-suave boton-icono"
              aria-label="Modo concentración"
              title="Modo concentración: pantalla completa con el temporizador y tu fondo">
              <i className="ti ti-arrows-maximize" aria-hidden="true" />
            </button>
            <button
              onClick={() => useSala.getState().abrir()}
              className="boton boton-borde"
              title="Sala de estudio: un video de YouTube con el temporizador a la vista">
              <i className="ti ti-device-desktop" aria-hidden="true" />
              Sala de estudio
            </button>
          </div>
        </div>
        {pestana === 'temporizador' && (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 items-start">
            <div className="lg:col-span-3">
              <Temporizador concentracion={concentracion} />
            </div>
            <div className="lg:col-span-2 space-y-4">
              <Resumen />
              <SesionesDeHoy />
            </div>
          </div>
        )}
        {pestana === 'estadisticas' && <EnfoqueEstadisticas />}
        {pestana === 'historial' && <EnfoqueHistorial />}
        <AnimatePresence>
          {concentracion && (
            <Suspense key="concentracion" fallback={null}>
              <ModoConcentracion onCerrar={() => setConcentracion(false)} />
            </Suspense>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
