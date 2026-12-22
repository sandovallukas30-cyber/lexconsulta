import { SelectPrima } from './SelectPrima'
import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { useStore } from '../../store/useStore'
import { nombreRamo } from '../../services/tareasPlan'
import { registrarUso } from '../../services/uso'
import {
  contarPorEstado,
  FILTROS_INICIALES,
  filtrarMazo,
  NOMBRES_ESTADO,
  seccionesDe,
  tituloMazo,
  type FiltroEstado,
  type FiltrosMazo,
  type TarjetaDeMazo,
} from '../../services/mazoRepaso'
import { contarHoy, POR_SESION, RAMO_ARTICULOS, sesionDeHoy, todasLasTarjetas, unirEstados } from '../../services/repasoHoy'
import { conTexto } from '../../services/textoArticulos'
import type { Ramo } from '../../types'
import { RepasoApunte } from './RepasoApunte'

const nombreDe = (id: string, ramos: Ramo[]) => (id === RAMO_ARTICULOS ? 'Artículos guardados' : nombreRamo(id, ramos) ?? id)

const ESTADOS: FiltroEstado[] = ['pendientes', 'dificiles', 'nuevas', 'todas']

/** «Repasar»: la sesión de hoy en un toque (tarjetas de apuntes y artículos guardados, mezclados) y, si quieres elegir,
 *  los filtros por estado, asignatura y sección. */
export function MazoRepaso({ onVolver }: { onVolver: () => void }) {
  const academico = useStore((s) => s.academicoModulos)
  const ramos = useStore((s) => s.ramos)
  const colecciones = useStore((s) => s.colecciones)
  const repasoApuntes = useStore((s) => s.repasoApuntes)
  const estados = useMemo(() => unirEstados(repasoApuntes, colecciones), [repasoApuntes, colecciones])
  const [filtros, setFiltros] = useState<FiltrosMazo>(FILTROS_INICIALES)
  const [mazo, setMazo] = useState<{ titulo: string; tarjetas: TarjetaDeMazo[]; enOrden: boolean } | null>(null)

  const [eligiendo, setEligiendo] = useState(false)
  const [cargando, setCargando] = useState(false)

  const todas = useMemo(() => todasLasTarjetas(academico, colecciones), [academico, colecciones])
  const hoy = useMemo(() => contarHoy(todas, estados), [todas, estados])
  const asignaturas = useMemo(() => {
    const cuenta = new Map<string, number>()
    for (const t of todas) cuenta.set(t.ramoId, (cuenta.get(t.ramoId) ?? 0) + 1)
    return Array.from(cuenta, ([id, n]) => ({ id, n, nombre: nombreDe(id, ramos) })).sort((a, b) => b.n - a.n)
  }, [todas, ramos])
  const secciones = useMemo(() => seccionesDe(todas, filtros.ramos), [todas, filtros.ramos])
  const conteos = useMemo(() => contarPorEstado(todas, estados, filtros), [todas, estados, filtros])
  const coinciden = conteos[filtros.estado]

  const alternarRamo = (id: string) =>
    setFiltros((f) => {
      const ramosNuevos = f.ramos.includes(id) ? f.ramos.filter((x) => x !== id) : [...f.ramos, id]
      // si la sección elegida ya no existe en las asignaturas marcadas, se suelta
      const quedan = seccionesDe(todas, ramosNuevos).some((s) => s.seccion === f.seccion)
      return { ...f, ramos: ramosNuevos, seccion: quedan ? f.seccion : '' }
    })

  const abrir = async (titulo: string, elegidas: TarjetaDeMazo[], enOrden: boolean) => {
    if (elegidas.length === 0 || cargando) return
    setCargando(true)
    const tarjetas = await conTexto(elegidas)
    setCargando(false)
    setMazo({ titulo, tarjetas, enOrden })
  }
  const repasarHoy = () => {
    registrarUso('practica.mazo')
    void abrir('Lo de hoy', sesionDeHoy(todas, estados), true)
  }
  // desde Hoy se entra directo a la sesión
  useEffect(() => {
    if (!useStore.getState().repasoPendiente) return
    useStore.getState().limpiarRepaso()
    repasarHoy()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const repasar = () => {
    registrarUso('practica.mazo')
    void abrir(tituloMazo(filtros, filtros.ramos.map((id) => nombreDe(id, ramos))), filtrarMazo(todas, estados, filtros), false)
  }

  const suave = { color: 'var(--neu-ink2)' }
  const etiqueta = 'block text-[11px] font-bold uppercase tracking-[0.08em] mb-1.5'

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-2xl mx-auto p-4 sm:p-6 space-y-4">
        <header className="flex items-center gap-3">
          <button onClick={onVolver} className="boton boton-chico boton-suave" aria-label="Volver a Práctica">
            <i className="ti ti-arrow-left" aria-hidden="true" />
          </button>
          <h1 className="titulo-pagina titulo-visible flex-1 min-w-0 truncate">Repasar</h1>
        </header>

        {todas.length === 0 ? (
          <section className="neu-raised p-5" aria-label="Sin tarjetas">
            <p className="text-sm font-semibold" style={{ color: 'var(--neu-ink)' }}>Todavía no hay tarjetas</p>
            <p className="text-sm mt-1" style={suave}>
              Se crean solas desde tus apuntes: cada viñeta «- **Término:** definición» y cada recuadro 🎯 o 💡. También puedes importar un mazo de Anki o Quizlet desde la pestaña Apuntes de una asignatura.
            </p>
          </section>
        ) : (
          <>
          <section className="rounded-[22px] p-5 sm:p-6 text-center" style={{ background: 'var(--tinte)' }} aria-label="Repaso de hoy">
            {hoy.tocan + hoy.nuevas === 0 ? (
              <>
                <p className="titulo-serif text-[24px] leading-tight" style={{ color: 'var(--neu-ink)' }}>Estás al día</p>
                <p className="text-sm mt-1" style={suave}>Hoy no te toca repasar nada. Si quieres adelantar, elige abajo qué repasar.</p>
              </>
            ) : (
              <>
                <p className="titulo-serif text-[24px] leading-tight" style={{ color: 'var(--neu-ink)' }}>
                  {hoy.tocan > 0 ? `${hoy.tocan} ${hoy.tocan === 1 ? 'tarjeta vuelve' : 'tarjetas vuelven'} hoy` : `${hoy.nuevas} ${hoy.nuevas === 1 ? 'tarjeta nueva' : 'tarjetas nuevas'}`}
                </p>
                <p className="text-sm mt-1" style={suave}>
                  {hoy.tocan > 0 && hoy.nuevas > 0 ? `Y tienes ${hoy.nuevas} sin estudiar. ` : ''}
                  Van mezclados tus apuntes y los artículos que guardaste, de a {POR_SESION} como máximo.
                </p>
                <button onClick={repasarHoy} disabled={cargando} className="boton boton-primario mt-4 px-8">
                  {cargando ? 'Preparando…' : 'Repasar ahora'}
                </button>
              </>
            )}
          </section>
          <button onClick={() => setEligiendo((v) => !v)} aria-expanded={eligiendo} className="min-h-11 flex items-center gap-2 text-[15px] font-bold" style={{ color: 'var(--neu-ink)' }}>
            Elegir qué repasar
            <i className={`ti ti-chevron-down transition-transform ${eligiendo ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          {eligiendo && <section className="neu-raised p-5 space-y-5" aria-label="Elegir qué repasar">
            <div>
              <span className={etiqueta} style={{ color: 'var(--neu-ink3)' }}>Qué repasar</span>
              <div className="flex gap-2 flex-wrap" role="group" aria-label="Estado de las tarjetas">
                {ESTADOS.map((e) => (
                  <button key={e} onClick={() => setFiltros((f) => ({ ...f, estado: e }))} aria-pressed={filtros.estado === e} className={`boton boton-chico ${filtros.estado === e ? 'boton-primario' : 'boton-suave'}`}>
                    {NOMBRES_ESTADO[e]} <span className="opacity-70 tabular-nums">{conteos[e]}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className={etiqueta} style={{ color: 'var(--neu-ink3)' }}>
                Asignaturas {filtros.ramos.length === 0 && <span className="normal-case tracking-normal font-medium">· todas</span>}
              </span>
              <div className="flex gap-2 flex-wrap" role="group" aria-label="Asignaturas">
                {asignaturas.map((a) => (
                  <button key={a.id} onClick={() => alternarRamo(a.id)} aria-pressed={filtros.ramos.includes(a.id)} className={`boton boton-chico ${filtros.ramos.includes(a.id) ? 'boton-primario' : 'boton-suave'}`}>
                    {a.nombre} <span className="opacity-70 tabular-nums">{a.n}</span>
                  </button>
                ))}
              </div>
            </div>

            {secciones.length > 1 && (
              <label className="block">
                <span className={etiqueta} style={{ color: 'var(--neu-ink3)' }}>Sección del apunte o colección</span>
                <SelectPrima value={filtros.seccion} onChange={(e) => setFiltros((f) => ({ ...f, seccion: e.target.value }))} className="w-full h-control px-3 rounded-control border text-sm bg-[var(--neu-bg)] border-zinc-200 text-[var(--neu-ink)]">
                  <option value="">Todas las secciones</option>
                  {secciones.map((s) => (
                    <option key={s.seccion} value={s.seccion}>
                      {s.seccion} ({s.n})
                    </option>
                  ))}
                </SelectPrima>
              </label>
            )}

            <div aria-live="polite">
              <p className="text-sm font-semibold" style={{ color: 'var(--neu-ink)' }}>
                {coinciden === 0 ? 'Ninguna tarjeta coincide' : `${coinciden} ${coinciden === 1 ? 'tarjeta coincide' : 'tarjetas coinciden'}`}
              </p>
              {coinciden > 20 && (
                <p className="text-xs mt-0.5" style={suave}>
                  Se repasan de a 20 por sesión, primero las que más cuestan.
                </p>
              )}
              {coinciden === 0 && filtros.estado === 'pendientes' && (
                <p className="text-xs mt-0.5" style={suave}>
                  No te toca nada hoy con estos filtros. Prueba con «Todas» o «Nuevas».
                </p>
              )}
            </div>
            <button onClick={repasar} disabled={coinciden === 0 || cargando} className="boton boton-suave w-full">
              Repasar estas
            </button>
          </section>}
          </>
        )}
      </div>
      <AnimatePresence>{mazo && <RepasoApunte mazo={mazo} onCerrar={() => setMazo(null)} />}</AnimatePresence>
    </div>
  )
}
