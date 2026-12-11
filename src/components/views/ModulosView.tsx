import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { ModalRespaldo } from '../ui/ModalRespaldo'
import { useStore } from '../../store/useStore'
import { MODULOS } from '../../data/modulos'
import { ModuloCard } from '../ui/ModuloCard'
import { ModuloDetalle, type Tab } from '../ui/ModuloDetalle'
import { RamoFicha } from '../ui/RamoFicha'
import { formatoNota, resumenNotas } from '../../services/notas'
import { ModalRamo } from '../ui/ModalRamo'
import { diasHasta, evaluacionesPendientes, obtenerProximosEventos, formatearCountdown, urgenciaDe, moduloDesdeRamo, type EvaluacionPendiente, type Urgencia } from '../../services/modulosAcademico'
import type { Ramo } from '../../types'
import { useAjustes } from '../../store/useAjustes'


/** Color del chip de cuenta regresiva: ≤3 días rojo, ≤7 ámbar, más gris. */
function claseUrgencia(u: Urgencia, modoOscuro: boolean): string {
  if (u === 'urgente') return modoOscuro ? 'bg-red-500/15 text-red-300' : 'bg-red-50 text-red-700'
  if (u === 'proximo') return modoOscuro ? 'bg-amber-500/15 text-amber-300' : 'bg-amber-50 text-amber-700'
  if (u === 'vencido') return modoOscuro ? 'bg-zinc-700 text-zinc-300' : 'bg-zinc-100 text-zinc-600'
  return modoOscuro ? 'bg-zinc-700/60 text-zinc-300' : 'bg-zinc-100 text-zinc-600'
}

/** Nombre, color e ícono de un módulo del catálogo O de un Ramo propio --
 *  antes solo se buscaba en MODULOS y las evaluaciones de los Ramos se
 *  descartaban sin mostrarse. */
function resolverModulo(id: string, ramos: Ramo[]): { nombre: string; color: string; icono: string } | null {
  const m = MODULOS.find((x) => x.id === id)
  if (m) return m
  const r = ramos.find((x) => x.id === id)
  if (!r) return null
  return moduloDesdeRamo(r, MODULOS.filter((x) => r.modulosVinculados.includes(x.id)))
}

function FilaEvaluacion({
  item, ramos, modoOscuro, onAbrir,
}: {
  item: EvaluacionPendiente
  ramos: Ramo[]
  modoOscuro: boolean
  onAbrir: (moduloId: string, tab: Tab, evaluacionId?: string) => void
}) {
  const modulo = resolverModulo(item.moduloId, ramos)
  if (!modulo) return null
  const u = urgenciaDe(item.dias)
  const e = item.evaluacion
  return (
    <button
      // abre Exámenes con ESTA evaluación en edición: para una vencida es
      // justo lo que hay que hacer (anotar la nota o corregir la fecha)
      onClick={() => onAbrir(item.moduloId, 'examenes', e.id)}
      className={`w-full flex items-center gap-3 p-3 min-h-[56px] rounded-xl border text-left transition-colors ${
        modoOscuro ? 'bg-zinc-800/60 border-zinc-800 hover:bg-zinc-800' : 'bg-white border-zinc-200 hover:bg-zinc-50'
      }`}
    >
      <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `color-mix(in srgb, ${modulo.color} 14%, transparent)` }}>
        <i className="ti ti-clipboard-check text-base" style={{ color: modulo.color }} />
      </div>
      <div className="flex-1 min-w-0">
        <div className={`text-sm font-medium truncate ${modoOscuro ? 'text-zinc-100' : 'text-zinc-900'}`}>{e.nombre}</div>
        <div className={`text-xs truncate ${modoOscuro ? 'text-zinc-400' : 'text-zinc-500'}`}>
          {modulo.nombre} · {e.ponderacion}% · {formatearFechaLarga(e.fecha)}
        </div>
      </div>
      <span className={`text-xs font-semibold px-2 py-1 rounded-md flex-shrink-0 ${claseUrgencia(u, modoOscuro)}`}>
        {formatearCountdown(item.dias)}
      </span>
    </button>
  )
}

function formatearFechaLarga(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(a, m - 1, d).toLocaleDateString('es-CL', { weekday: 'short', day: 'numeric', month: 'short' })
}

const MAX_PROXIMAS = 5

/** Las 3 clases pendientes más cercanas, en una línea compacta (antes se
 *  mezclaban con las evaluaciones en la misma lista). */
/** B3: evaluaciones sin nota ordenadas por cercanía (todas las de módulos
 *  Y ramos), con cuenta regresiva y color por urgencia; vencidas aparte. */
function ProximasEvaluaciones({ modoOscuro, onAbrir }: { modoOscuro: boolean; onAbrir: (moduloId: string, tab: Tab, evaluacionId?: string) => void }) {
  const academicoModulos = useStore((s) => s.academicoModulos)
  const ramos = useStore((s) => s.ramos)
  const [verTodas, setVerTodas] = useState(false)
  const [verVencidas, setVerVencidas] = useState(false)
  const { proximas, vencidas } = useMemo(() => {
    const r = evaluacionesPendientes(academicoModulos)
    // solo las que tienen a dónde navegar (módulo del catálogo o ramo existente)
    const valida = (x: EvaluacionPendiente) => resolverModulo(x.moduloId, ramos) !== null
    return { proximas: r.proximas.filter(valida), vencidas: r.vencidas.filter(valida) }
  }, [academicoModulos, ramos])

  const hayClases = useMemo(() => obtenerProximosEventos(academicoModulos).some((e) => e.tipo === 'clase' && diasHasta(e.fecha) >= 0), [academicoModulos])
  if (proximas.length === 0 && vencidas.length === 0 && !hayClases) return null
  const visibles = verTodas ? proximas : proximas.slice(0, MAX_PROXIMAS)
  const suave = modoOscuro ? 'text-zinc-400' : 'text-zinc-500'

  return (
    <section aria-labelledby="titulo-proximas-evaluaciones" className="neu-raised p-5">
      <div className="flex items-baseline justify-between gap-2 mb-3">
        <h2 id="titulo-proximas-evaluaciones" className="text-[18px] font-bold" style={{ color: 'var(--neu-ink)', fontFamily: 'var(--font-head)' }}>
          Evaluaciones
        </h2>
        {proximas.length > 0 && <span className={`text-xs ${suave}`}>{proximas.length} pendiente{proximas.length === 1 ? '' : 's'}</span>}
      </div>
      {proximas.length === 0 ? (
        <p className={`text-sm ${suave}`}>No tienes evaluaciones próximas registradas.</p>
      ) : (
        <div className="grid grid-cols-1 gap-2">
          {visibles.map((x) => (
            <FilaEvaluacion key={`${x.moduloId}-${x.evaluacion.id}`} item={x} ramos={ramos} modoOscuro={modoOscuro} onAbrir={onAbrir} />
          ))}
        </div>
      )}
      {proximas.length > MAX_PROXIMAS && (
        <button onClick={() => setVerTodas((v) => !v)} className="mt-2 text-xs font-medium min-h-[36px]" style={{ color: 'var(--accent-texto)' }}>
          {verTodas ? 'Ver menos' : `Ver todas (${proximas.length})`}
        </button>
      )}
      {vencidas.length > 0 && (
        <div className="mt-3">
          <button
            onClick={() => setVerVencidas((v) => !v)}
            aria-expanded={verVencidas}
            className={`flex items-center gap-1.5 text-xs font-medium min-h-[36px] ${suave}`}
          >
            <i className={`ti ti-chevron-right text-sm transition-transform ${verVencidas ? 'rotate-90' : ''}`} />
            Vencidas sin nota ({vencidas.length}) — anota la nota o corrige la fecha
          </button>
          {verVencidas && (
            <div className="grid grid-cols-1 gap-2 mt-1">
              {vencidas.map((x) => (
                <FilaEvaluacion key={`${x.moduloId}-${x.evaluacion.id}`} item={x} ramos={ramos} modoOscuro={modoOscuro} onAbrir={onAbrir} />
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  )
}

function MisRamos({
  modoOscuro,
  onAbrirRamo,
  onEditarRamo,
}: {
  modoOscuro: boolean
  onAbrirRamo: (id: string) => void
  onEditarRamo: (ramo: Ramo) => void
}) {
  const ramos = useStore((s) => s.ramos)
  const academico = useStore((s) => s.academicoModulos)

  // promedio general y ramos en riesgo (antes vivía en una lista aparte, "Mi semestre", que repetía los ramos)
  const { general, enRiesgo } = useMemo(() => {
    const filas = ramos.map((r) => resumenNotas(academico[r.id]?.evaluaciones ?? [])).filter((n) => n.estado !== 'sin-datos')
    const conPromedio = filas.filter((n) => n.promedio !== null)
    return {
      general: conPromedio.length > 0 ? conPromedio.reduce((a, n) => a + (n.promedio as number), 0) / conPromedio.length : null,
      enRiesgo: filas.filter((n) => n.estado === 'imposible' || (n.estado === 'posible' && (n.necesaria ?? 0) >= 6)).length,
    }
  }, [ramos, academico])
  const suave = modoOscuro ? 'text-zinc-400' : 'text-zinc-500'

  return (
    <section aria-labelledby="titulo-mis-ramos">
      <div className="flex flex-wrap justify-between items-center gap-x-4 gap-y-2 mb-3">
        <div className="flex items-baseline gap-3 flex-wrap">
          <h2 id="titulo-mis-ramos" className={`text-sm font-semibold flex items-center gap-1.5 ${modoOscuro ? 'text-zinc-300' : 'text-zinc-700'}`}>
            <i className="ti ti-school text-base" aria-hidden="true" />
            Tus asignaturas
          </h2>
          {general !== null && (
            <span className={`text-xs ${suave}`}>
              Promedio general <strong className={modoOscuro ? 'text-white' : 'text-zinc-900'}>{formatoNota(general)}</strong>
              {enRiesgo > 0 && <span className="font-medium" style={{ color: 'var(--neu-danger)' }}> · {enRiesgo} en riesgo</span>}
            </span>
          )}
        </div>

      </div>

      {ramos.length === 0 ? (
        <div className={`flex flex-col items-center justify-center text-center py-6 sm:py-10 rounded-xl border border-dashed ${
          modoOscuro ? 'border-zinc-800 text-zinc-500' : 'border-zinc-300 text-zinc-400'
        }`}>
          <i className="ti ti-school text-2xl mb-2 opacity-60" aria-hidden="true" />
          <p className="text-sm">Agrega las asignaturas que cursas este semestre, con sus profesores y horario.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ramos.map((ramo) => (
            <RamoFicha
              key={ramo.id}
              ramo={ramo}
              modulos={MODULOS.filter((m) => ramo.modulosVinculados.includes(m.id))}
              onClick={() => onAbrirRamo(ramo.id)}
              onEditar={() => onEditarRamo(ramo)}
            />
          ))}
        </div>
      )}
    </section>
  )
}

export function ModulosView() {
  const modoOscuro = useStore((s) => s.modoOscuro)
  const progresoModulos = useStore((s) => s.progresoModulos)
  const moduloActivoId = useStore((s) => s.moduloActivoId)
  const setModuloActivo = useStore((s) => s.setModuloActivo)
  const ramos = useStore((s) => s.ramos)
  const [tabInicial, setTabInicial] = useState<Tab | undefined>(undefined)
  const [evaluacionEnfocada, setEvaluacionEnfocada] = useState<string | undefined>(undefined)
  // si Hoy pidió "Crear mi primer ramo", el modal abre al montar
  const [modalAbierto, setModalAbierto] = useState(() => useStore.getState().nuevoRamoPendiente)
  const [ramoEditando, setRamoEditando] = useState<Ramo | null>(null)
  const [respaldoAbierto, setRespaldoAbierto] = useState(false)
  useEffect(() => {
    useStore.getState().limpiarNuevoRamo()
  }, [])

  const modulosOrdenados = [...MODULOS].sort((a, b) => a.orden - b.orden)
  // las áreas del catálogo no ocupan la pantalla de entrada: abiertas solo si aún no hay ramos propios, o si el usuario las abrió
  const catalogoElegido = useAjustes((s) => s.catalogoAbierto)
  const setCatalogoAbierto = useAjustes((s) => s.set)
  const catalogoVisible = catalogoElegido ?? ramos.length === 0
  const alternarCatalogo = (v: boolean) => setCatalogoAbierto({ catalogoAbierto: v })
  const moduloDeCatalogo = moduloActivoId ? MODULOS.find((m) => m.id === moduloActivoId) : undefined
  // Un Ramo propio se abre con el mismo moduloActivoId (su id de Ramo hace
  // de id de "módulo virtual" -- ver moduloDesdeRamo): si el id activo no
  // está en el catálogo fijo, se busca acá antes de darlo por inexistente.
  const ramoActivo = !moduloDeCatalogo && moduloActivoId ? ramos.find((r) => r.id === moduloActivoId) : undefined
  const moduloActivo = moduloDeCatalogo ?? (ramoActivo ? moduloDesdeRamo(ramoActivo, MODULOS.filter((m) => ramoActivo.modulosVinculados.includes(m.id))) : undefined)

  const abrirModulo = (moduloId: string, tab?: Tab, evaluacionId?: string) => {
    setTabInicial(tab)
    setEvaluacionEnfocada(evaluacionId)
    setModuloActivo(moduloId)
  }

  const abrirNuevoRamo = () => {
    setRamoEditando(null)
    setModalAbierto(true)
  }

  const abrirEdicionRamo = (ramo: Ramo) => {
    setRamoEditando(ramo)
    setModalAbierto(true)
  }

  // ModalRamo se renderiza UNA sola vez, envolviendo ambas ramas (detalle y
  // lista) -- antes vivía solo dentro del `return` de la lista, así que
  // "Editar ramo" desde dentro del detalle (ModuloDetalle ya hizo su propio
  // `return` antes de llegar ahí) nunca llegaba a montarlo: el botón
  // encendía el estado pero no había ningún <ModalRamo> presente para
  // mostrarlo.
  if (moduloActivo) {
    return (
      <>
        <ModuloDetalle
          modulo={moduloActivo}
          modoOscuro={modoOscuro}
          tabInicial={tabInicial}
          evaluacionEnfocada={evaluacionEnfocada}
          onVolver={() => setModuloActivo(null)}
          onEditar={ramoActivo ? () => abrirEdicionRamo(ramoActivo) : undefined}
          ramo={ramoActivo}
        />
        <ModalRamo abierto={modalAbierto} ramoEditando={ramoEditando} onCerrar={() => setModalAbierto(false)} />
      </>
    )
  }

  return (
    <div className={`h-full overflow-y-auto ${modoOscuro ? 'bg-zinc-900' : 'bg-zinc-50'}`}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <div className="flex flex-wrap items-start gap-3">
          <div className="basis-full sm:basis-0 flex-1 min-w-0">
            <h1 className="titulo-pagina">Mis asignaturas</h1>
            <p className="text-sm mt-1" style={{ color: 'var(--neu-ink2)' }}>Las asignaturas que cursas este semestre y sus evaluaciones. Más abajo, las áreas del derecho: un catálogo general para explorar, aparte de tu malla.</p>
          </div>
          <button
            onClick={() => setRespaldoAbierto(true)}
            title="Exportar o importar un respaldo de tus asignaturas, apuntes, colecciones y mapas"
            className="boton boton-suave flex-shrink-0"
          >
            <i className="ti ti-database-export text-sm" aria-hidden="true" />
            <span>Respaldo</span>
          </button>
          <button onClick={abrirNuevoRamo} className="boton boton-primario flex-shrink-0 flex-1 sm:flex-none">
            <i className="ti ti-plus text-sm" aria-hidden="true" />
            Agregar asignatura
          </button>
        </div>

        <div className="mt-6 space-y-6">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] items-start">
            <MisRamos
              modoOscuro={modoOscuro}
              onAbrirRamo={(id) => abrirModulo(id)}
              onEditarRamo={abrirEdicionRamo}
            />
            <ProximasEvaluaciones modoOscuro={modoOscuro} onAbrir={abrirModulo} />
          </div>
          <section aria-label="Áreas del derecho">
            <button
              onClick={() => alternarCatalogo(!catalogoVisible)}
              aria-expanded={catalogoVisible}
              aria-controls="areas-del-derecho"
              className="sin-neu w-full min-h-[44px] flex items-center gap-3 text-left mb-2 rounded-xl"
            >
              <i className={`ti ti-chevron-right transition-transform ${catalogoVisible ? 'rotate-90' : ''}`} style={{ color: 'var(--neu-ink2)' }} aria-hidden="true" />
              <i className="ti ti-world text-base" style={{ color: 'var(--neu-ink2)' }} aria-hidden="true" />
              <span className={`text-sm font-semibold ${modoOscuro ? 'text-zinc-200' : 'text-zinc-800'}`}>Áreas del derecho</span>
              <span className={`text-xs ${modoOscuro ? 'text-zinc-500' : 'text-zinc-500'}`}>
                {catalogoVisible ? 'Ocultar el catálogo' : `Catálogo general: ${modulosOrdenados.length} áreas con su código, no son asignaturas tuyas`}
              </span>
            </button>
            {catalogoVisible && (
              <div id="areas-del-derecho" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {modulosOrdenados.map((modulo) => (
                  <ModuloCard
                    key={modulo.id}
                    modulo={modulo}
                    progreso={progresoModulos[modulo.id]}
                    modoOscuro={modoOscuro}
                    onClick={() => abrirModulo(modulo.id)}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <ModalRamo abierto={modalAbierto} ramoEditando={ramoEditando} onCerrar={() => setModalAbierto(false)} />
      <AnimatePresence>{respaldoAbierto && <ModalRespaldo onCerrar={() => setRespaldoAbierto(false)} />}</AnimatePresence>
    </div>
  )
}
