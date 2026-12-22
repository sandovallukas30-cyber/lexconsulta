import { SelectPrima } from '../ui/SelectPrima'
import { useEffect, useMemo, useState } from 'react'
import { useStore } from '../../store/useStore'
import { useVigilancia } from '../../services/vigilanciaLey'
import { useHerramientas } from '../../store/useHerramientas'
import { LoQueSigue } from '../hoy/LoQueSigue'
import { Solemnes } from '../hoy/Solemnes'
import { CompartirSemana } from '../hoy/CompartirSemana'
import { PrimerosPasos, AvisoEjemplos } from '../hoy/PrimerosPasos'
import { TuAvance } from '../hoy/TuAvance'
import { useCuenta } from '../../store/useCuenta'
import { AnilloProgreso } from '../ui/AnilloProgreso'
import { SelectorRamo } from '../ui/SelectorRamo'
import { useEnfoque, msMostrados } from '../../store/useEnfoque'
import { useAhora } from '../../hooks/useMotorEnfoque'
import { horasMin, minutosEnFecha, mmss, type Tecnica } from '../../services/enfoque'
import { calcularRachaEstudio } from '../../services/actividadEstudio'
import { NUEVAS_POR_SESION } from '../../services/repasoHoy'
import { usePendienteHoy } from '../../hooks/usePendienteHoy'
import { claseEnCurso } from '../../services/loQueSigue'
import { colorRamo, filtrarTareas, hoyISO, nombreRamo, sumarDiasISO, ETIQUETA_PRIORIDAD } from '../../services/tareasPlan'
import { fechaLarga as fechaLargaISO } from '../../services/calendario'
import { etiquetaSemana, resumenSemana } from '../../services/miSemana'

function saludo(): string {
  const h = new Date().getHours()
  return h < 12 ? 'Buenos días' : h < 20 ? 'Buenas tardes' : 'Buenas noches'
}

/** Nombre de pila para el saludo: solo si la cuenta trae un nombre real (no el usuario del correo). */
function nombreDePila(perfil: { nombre: string; email: string } | null): string | null {
  if (!perfil) return null
  const nombre = perfil.nombre.trim()
  if (!nombre || nombre === 'Tu cuenta' || nombre === perfil.email.split('@')[0]) return null
  const primero = nombre.split(/\s+/)[0]
  return primero.length > 1 ? primero : null
}

function fechaLarga(): string {
  const t = new Date().toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' })
  return t.charAt(0).toUpperCase() + t.slice(1)
}

function Tarjeta({
  titulo,
  derecha,
  children,
  className = '',
}: {
  titulo: string
  derecha?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={`neu-raised p-5 sm:p-6 ${className}`}>
      <div className="flex items-baseline gap-3 mb-3">
        <h2 className="titulo-serif text-[21px] leading-tight flex-1" style={{ color: 'var(--neu-ink)' }}>{titulo}</h2>
        {derecha}
      </div>
      {children}
    </section>
  )
}

type ItemDia =
  | { tipo: 'clase'; orden: string; moduloId: string; id: string; tema: string; hora?: string; sala?: string; asistio?: boolean }
  | { tipo: 'evaluacion'; orden: string; moduloId: string; id: string; nombre: string; ponderacion: number; nota: number | null }
  | { tipo: 'tarea'; orden: string; id: string; titulo: string; ramoId: string | null; prioridad: 'alta' | 'media' | 'baja' }

function AvisoCambiosLey() {
  const n = useVigilancia((s) => s.cambios.length)
  const setVistaActiva = useStore((s) => s.setVistaActiva)
  if (n === 0) return null
  return (
    <button
      onClick={() => {
        useHerramientas.getState().setPestana('cambios')
        setVistaActiva('herramientas')
      }}
      className="sin-neu w-full flex items-center gap-3 rounded-2xl p-4 text-left"
      style={{ background: 'var(--pastel-cielo)', color: 'var(--neu-ink)' }}
    >
      <i className="ti ti-gavel text-xl" aria-hidden="true" />
      <span className="flex-1 text-[14px] font-bold">
        {n === 1 ? 'Cambió un artículo que guardaste' : `Cambiaron ${n} artículos que guardaste`}
      </span>
      <i className="ti ti-chevron-right" aria-hidden="true" />
    </button>
  )
}

export function HoyView() {
  const modoOscuro = useStore((s) => s.modoOscuro)
  const nombre = useCuenta((c) => nombreDePila(c.perfil))
  const tareas = useStore((s) => s.tareasPlan)
  const ramos = useStore((s) => s.ramos)
  const academico = useStore((s) => s.academicoModulos)
  const dias = useStore((s) => s.diasActividadEstudio)
  const agregar = useStore((s) => s.agregarTareaPlan)
  const alternarTarea = useStore((s) => s.alternarTareaPlan)
  const setVistaActiva = useStore((s) => s.setVistaActiva)
  const setClasesModulo = useStore((s) => s.setClasesModulo)
  const [nueva, setNueva] = useState('')
  // el día que se mira en «Tu día»: se elige en «Mi semana» (por defecto, hoy)
  const [diaSel, setDiaSel] = useState(() => hoyISO())
  const sesionesFoco = useEnfoque((e) => e.sesiones)
  const metaFoco = useEnfoque((e) => e.ajustes.metaDia)
  const estadoEnfoque = useEnfoque((e) => e.estado)
  const ramoEnfoque = useEnfoque((e) => e.ramoId)
  const tecnica = useEnfoque((e) => e.tecnica)
  const ahoraEnfoque = useAhora(estadoEnfoque === 'corriendo')
  const minFoco = minutosEnFecha(sesionesFoco, hoyISO())

  // la hora se pone al día cada 30 s (clase «en curso»)
  const [ahora, setAhora] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setAhora(new Date()), 30_000)
    return () => window.clearInterval(id)
  }, [])

  const suave = 'var(--neu-ink2)'
  const hoy = hoyISO()

  const paraHoy = useMemo(() => filtrarTareas(tareas, 'hoy'), [tareas])
  const hechasHoy = useMemo(() => tareas.filter((t) => t.hecha && t.hechaEn === hoy).length, [tareas, hoy])
  const enCurso = useMemo(() => claseEnCurso(academico, ramos, hoy, ahora), [academico, ramos, hoy, ahora])

  const esHoy = diaSel === hoy
  const futuro = diaSel > hoy
  // tareas del día: hoy incluye las atrasadas; otro día, solo las pendientes con esa fecha
  const tareasDia = useMemo(() => (esHoy ? paraHoy : tareas.filter((t) => !t.hecha && t.fecha === diaSel)), [esHoy, paraHoy, tareas, diaSel])
  const hechasDia = useMemo(() => (esHoy ? hechasHoy : tareas.filter((t) => t.hecha && t.fecha === diaSel).length), [esHoy, hechasHoy, tareas, diaSel])

  // evaluaciones, clases y tareas del día elegido en una sola línea de tiempo (también lo ya visto: se marca la asistencia)
  const lineaDeTiempo = useMemo(() => {
    const out: ItemDia[] = []
    for (const [moduloId, d] of Object.entries(academico)) {
      for (const c of d.clases ?? []) {
        if (c.fecha === diaSel) out.push({ tipo: 'clase', orden: c.hora ?? '99:99', moduloId, id: c.id, tema: c.tema, hora: c.hora, sala: c.sala, asistio: c.asistio })
      }
      for (const ev of d.evaluaciones ?? []) {
        if (ev.fecha === diaSel) out.push({ tipo: 'evaluacion', orden: '00:00', moduloId, id: ev.id, nombre: ev.nombre, ponderacion: ev.ponderacion, nota: ev.nota })
      }
    }
    out.sort((a, b) => a.orden.localeCompare(b.orden))
    for (const t of tareasDia) out.push({ tipo: 'tarea', orden: '99:99', id: t.id, titulo: t.titulo, ramoId: t.ramoId, prioridad: t.prioridad })
    return out
  }, [academico, diaSel, tareasDia])

  const marcarAsistencia = (moduloId: string, claseId: string, valor: boolean) => {
    const lista = useStore.getState().academicoModulos[moduloId]?.clases ?? []
    setClasesModulo(moduloId, lista.map((c) => (c.id === claseId ? { ...c, asistio: c.asistio === valor ? undefined : valor, completada: valor ? true : c.completada } : c)))
  }
  const pendiente = usePendienteHoy()
  const porRepasar = pendiente.tocan > 0 ? pendiente.tocan : Math.min(pendiente.nuevas, NUEVAS_POR_SESION)
  const racha = calcularRachaEstudio(dias)
  const sinNada = ramos.length === 0 && tareas.length === 0

  const abrirModulo = (id: string) => {
    useStore.setState({ vistaActiva: 'modulos', moduloActivoId: id })
  }

  const agregarRapida = (e: React.FormEvent) => {
    e.preventDefault()
    const t = nueva.trim()
    if (!t) return
    agregar({ titulo: t, ramoId: null, fecha: diaSel, prioridad: 'media' })
    setNueva('')
  }

  // la semana que contiene el día elegido: qué hay cada día
  const semana = useMemo(() => resumenSemana({ academicoModulos: academico, tareasPlan: tareas, ramos }, diaSel), [academico, tareas, ramos, diaSel])
  const nombreDia = (iso: string) => {
    const [anio, mes, dia] = iso.split('-').map(Number)
    return new Date(anio, mes - 1, dia).toLocaleDateString('es-CL', { weekday: 'short' }).replace('.', '').toUpperCase()
  }

  const iniciarEnfoque = () => {
    if (estadoEnfoque === 'detenido') useEnfoque.getState().iniciar()
    setVistaActiva('enfoque')
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-4">
        <header className="min-w-0 pt-1">
          <p className="text-[12px] font-bold uppercase tracking-[0.14em]" style={{ color: 'var(--neu-ink3)' }}>{fechaLarga()}</p>
          <h1 className="titulo-pagina titulo-visible !text-[2.25rem] sm:!text-[2.75rem] mt-1">
            {saludo()}
            {nombre ? `, ${nombre}` : ''}
          </h1>
        </header>

        <AvisoCambiosLey />
        <LoQueSigue />

        {sinNada && <PrimerosPasos />}
        <AvisoEjemplos />

        {porRepasar > 0 && (
          <section className="rounded-[22px] px-5 py-4 flex items-center gap-4" style={{ background: 'var(--tinte)' }} aria-label="Repaso de hoy">
            <div className="min-w-0 flex-1">
              <h2 className="text-[17px] font-bold leading-tight" style={{ color: 'var(--neu-ink)' }}>
                {pendiente.tocan > 0
                  ? `Te ${porRepasar === 1 ? 'toca' : 'tocan'} ${porRepasar} ${porRepasar === 1 ? 'tarjeta' : 'tarjetas'} hoy`
                  : `${porRepasar} ${porRepasar === 1 ? 'tarjeta nueva' : 'tarjetas nuevas'} para partir`}
              </h2>
              <p className="text-[13px]" style={{ color: suave }}>De tus apuntes y artículos guardados</p>
            </div>
            <button onClick={() => useStore.getState().pedirRepaso()} className="boton boton-primario flex-shrink-0">Repasar</button>
          </section>
        )}

        <section className="px-1" aria-label="Mi semana">
          <div className="flex items-center gap-2 px-1 mb-2">
            <h2 className="text-[15px] font-bold flex-1 min-w-0" style={{ color: 'var(--neu-ink)' }}>
              Mi semana <span className="font-medium text-[13px]" style={{ color: suave }}>· {etiquetaSemana(diaSel, hoy)}</span>
            </h2>
            {!esHoy && (
              <button onClick={() => setDiaSel(hoy)} className="boton boton-chico boton-suave">
                Hoy
              </button>
            )}
            <button onClick={() => setDiaSel(sumarDiasISO(diaSel, -7))} className="boton boton-chico boton-suave" aria-label="Semana anterior">
              <i className="ti ti-chevron-left" aria-hidden="true" />
            </button>
            <button onClick={() => setDiaSel(sumarDiasISO(diaSel, 7))} className="boton boton-chico boton-suave" aria-label="Semana siguiente">
              <i className="ti ti-chevron-right" aria-hidden="true" />
            </button>
          </div>
          <ul className="grid grid-cols-7 gap-0.5 sm:gap-1">
            {semana.map((d) => {
              const elegido = d.fecha === diaSel
              const esDiaHoy = d.fecha === hoy
              // la evaluación va en rojo y sin esconder lo demás del día: clases y tareas siguen contándose debajo
              const evaluacion = d.evaluaciones.length > 0 ? `${d.evaluaciones[0]}${d.evaluaciones.length > 1 ? ` +${d.evaluaciones.length - 1}` : ''}` : ''
              const cuentas = [d.clases > 0 && `${d.clases} ${d.clases === 1 ? 'clase' : 'clases'}`, d.tareas > 0 && `${d.tareas} ${d.tareas === 1 ? 'tarea' : 'tareas'}`].filter(Boolean).join(' · ')
              const resumen = [evaluacion, cuentas].filter(Boolean).join(' · ')
              return (
                <li key={d.fecha}>
                  <button
                    onClick={() => setDiaSel(d.fecha)}
                    className="w-full text-center sm:text-left rounded-2xl px-0.5 sm:px-3 py-2.5 transition-colors"
                    style={{
                      background: elegido ? 'var(--tinta-boton)' : 'var(--tinte)',
                      color: elegido ? 'var(--tinta-boton-texto)' : undefined,
                    }}
                    aria-pressed={elegido}
                    aria-current={esDiaHoy ? 'date' : undefined}
                    aria-label={`${fechaLargaISO(d.fecha)}${resumen ? `: ${resumen}` : ''}`}
                  >
                    <span className="block text-[13px] font-bold tracking-wide" style={{ color: elegido ? 'inherit' : 'var(--neu-ink3)' }}>
                      <span className="block sm:inline text-[11px] sm:text-[12px] tracking-[0.08em]">{nombreDia(d.fecha)}</span>{' '}
                      <span className="text-[20px]" style={{ color: elegido ? 'inherit' : 'var(--neu-ink)' }}>{Number(d.fecha.slice(8))}</span>
                      {esDiaHoy && <span className="inline-block w-1.5 h-1.5 rounded-full ml-1.5 align-middle" style={{ background: elegido ? 'currentColor' : 'var(--neu-ink)' }} aria-hidden="true" />}
                    </span>
                    {/* celular: 7 días en una fila; en vez del texto, un punto (rojo = evaluación) */}
                    <span className="sm:hidden flex justify-center gap-0.5 h-2 mt-0.5" aria-hidden="true">
                      {evaluacion && <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--neu-danger)' }} />}
                      {cuentas && <span className="w-1.5 h-1.5 rounded-full" style={{ background: elegido ? 'currentColor' : 'var(--neu-ink3)' }} />}
                    </span>
                    {evaluacion && (
                      <span className="hidden sm:block text-[12px] leading-tight font-semibold line-clamp-2" style={{ color: elegido ? 'inherit' : 'var(--neu-danger)' }}>
                        {evaluacion}
                      </span>
                    )}
                    <span className="hidden sm:block text-[12px] leading-tight min-h-[1.1rem]" style={{ color: elegido ? 'inherit' : 'var(--neu-ink3)', opacity: elegido ? 0.8 : 1 }}>
                      {cuentas}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(300px,380px)] lg:grid-rows-[auto_1fr] gap-4 items-start">
          <Tarjeta
            titulo={esHoy ? 'Tu día' : fechaLargaISO(diaSel)}
            derecha={
              hechasDia + tareasDia.length > 0 ? (
                <span className="text-[13px]" style={{ color: suave }}>
                  {hechasDia} de {hechasDia + tareasDia.length} {hechasDia + tareasDia.length === 1 ? 'tarea hecha' : 'tareas hechas'}
                </span>
              ) : undefined
            }
          >
            {lineaDeTiempo.length === 0 ? (
              <p className="text-sm py-3" style={{ color: suave }}>
                {esHoy
                  ? 'No hay clases con fecha de hoy ni tareas para hoy. Las clases aparecen solas si le pones horario a cada asignatura.'
                  : 'Nada con fecha este día. Puedes agregar una tarea aquí abajo.'}
              </p>
            ) : (
              <ol className="relative">
                {lineaDeTiempo.map((it, i) => {
                  const esClase = it.tipo === 'clase'
                  const esEval = it.tipo === 'evaluacion'
                  const actual = esClase && enCurso?.claseId === it.id
                  const ultimo = i === lineaDeTiempo.length - 1
                  // un color por asignatura: el punto de la línea de tiempo es el de su asignatura
                  const colorItem = it.tipo === 'tarea' ? (it.ramoId ? colorRamo(it.ramoId, ramos) : 'var(--neu-ink3)') : colorRamo(it.moduloId, ramos)
                  return (
                    <li key={`${it.tipo}-${it.id}`} className="grid grid-cols-[3rem_1.25rem_minmax(0,1fr)] sm:grid-cols-[3.25rem_1.25rem_minmax(0,1fr)_auto] gap-x-3 items-start">
                      <span
                        className={`pt-3.5 text-[13px] tabular-nums ${esClase ? 'font-semibold' : 'font-bold uppercase tracking-wide text-[11px]'}`}
                        style={{ color: actual ? 'var(--neu-ink)' : esEval ? 'var(--neu-danger)' : 'var(--neu-ink3)' }}
                      >
                        {esClase ? it.hora ?? '—' : esEval ? 'Eval.' : 'Tarea'}
                      </span>
                      <span className="relative flex justify-center self-stretch" aria-hidden="true">
                        {!ultimo && <span className="absolute top-8 bottom-0 w-px" style={{ background: 'var(--neu-line)' }} />}
                        <span
                          className="mt-4 w-3.5 h-3.5 rounded-full border-2 bg-[var(--neu-card)]"
                          style={{ borderColor: esEval ? 'var(--neu-danger)' : colorItem, background: actual || esClase ? colorItem : undefined }}
                        />
                      </span>
                      {esEval ? (
                        <button onClick={() => abrirModulo(it.moduloId)} className="min-w-0 py-2.5 text-left">
                          <span className="block text-[15px] font-bold sm:truncate" style={{ color: 'var(--neu-ink)' }}>{it.nombre}</span>
                          <span className="block text-[13px] truncate" style={{ color: suave }}>
                            {nombreRamo(it.moduloId, ramos) ?? 'Asignatura'} · {it.nota !== null ? `Nota ${String(it.nota).replace('.', ',')}` : `vale ${it.ponderacion} %`}
                          </span>
                        </button>
                      ) : esClase ? (
                        <button onClick={() => abrirModulo(it.moduloId)} className="min-w-0 py-2.5 text-left">
                          <span className="block text-[15px] font-bold sm:truncate" style={{ color: 'var(--neu-ink)' }}>{it.tema || nombreRamo(it.moduloId, ramos) || 'Clase'}</span>
                          <span className="block text-[13px] truncate" style={{ color: suave }}>
                            {nombreRamo(it.moduloId, ramos) ?? 'Asignatura'}{it.sala ? ` · ${it.sala}` : ''}
                          </span>
                        </button>
                      ) : (
                        <div className="min-w-0 py-2.5">
                          <span className="block text-[15px] font-bold sm:truncate" style={{ color: 'var(--neu-ink)' }}>{it.titulo}</span>
                          <span className="flex items-center gap-2 flex-wrap text-[13px]" style={{ color: suave }}>
                            {it.ramoId && (
                              <span className="px-2 py-0.5 rounded-md text-[12px] font-bold" style={{ background: `color-mix(in srgb, ${colorRamo(it.ramoId, ramos)} 14%, transparent)`, color: 'var(--neu-ink)' }}>
                                {nombreRamo(it.ramoId, ramos)}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full" style={{ background: it.prioridad === 'alta' ? 'var(--neu-danger)' : it.prioridad === 'media' ? 'var(--neu-warn)' : 'var(--neu-ink3)' }} aria-hidden="true" />
                              Prioridad {ETIQUETA_PRIORIDAD[it.prioridad].toLowerCase()}
                            </span>
                          </span>
                        </div>
                      )}
                      <span className="col-start-3 sm:col-start-auto pb-2 sm:py-2 flex gap-1.5 flex-shrink-0 items-center">
                        {esEval ? (
                          <button onClick={() => abrirModulo(it.moduloId)} className="boton boton-chico boton-suave">
                            Ver
                          </button>
                        ) : esClase ? (
                          futuro ? null : actual ? (
                            <span className="text-[13px] font-bold px-3 py-1.5 rounded-full" style={{ background: 'var(--neu-ink)', color: 'var(--neu-card)' }}>
                              Ahora
                            </span>
                          ) : (
                            <span className="flex gap-1.5" role="group" aria-label={`Asistencia a ${it.tema || nombreRamo(it.moduloId, ramos) || 'la clase'}`}>
                              <button onClick={() => marcarAsistencia(it.moduloId, it.id, true)} aria-pressed={it.asistio === true} className="boton boton-chico boton-suave">
                                Fui
                              </button>
                              <button
                                onClick={() => marcarAsistencia(it.moduloId, it.id, false)}
                                aria-pressed={it.asistio === false}
                                className={`boton boton-chico ${it.asistio === false ? '' : 'boton-suave'}`}
                                style={it.asistio === false ? { background: '#dc2626', color: '#fff' } : undefined}
                              >
                                Falté
                              </button>
                            </span>
                          )
                        ) : (
                          <button onClick={() => alternarTarea(it.id)} className="boton boton-chico boton-suave" aria-label={`Marcar como hecha: ${it.titulo}`}>
                            Marcar hecha
                          </button>
                        )}
                      </span>
                    </li>
                  )
                })}
              </ol>
            )}
            <form onSubmit={agregarRapida} className="flex gap-2 mt-4">
              <input
                value={nueva}
                onChange={(e) => setNueva(e.target.value)}
                aria-label={esHoy ? 'Agregar tarea para hoy' : `Agregar tarea para el ${fechaLargaISO(diaSel).toLowerCase()}`}
                placeholder={esHoy ? 'Agregar algo para hoy…' : `Agregar algo para el ${fechaLargaISO(diaSel).split(',')[0].toLowerCase()}…`}
                maxLength={200}
                className={`flex-1 min-w-0 h-control px-3 rounded-control border text-sm outline-none campo-foco ${
                  modoOscuro
                    ? 'bg-zinc-800 border-zinc-700 text-zinc-100 placeholder:text-zinc-500'
                    : 'bg-[var(--neu-bg)] border-zinc-200 text-zinc-900 placeholder:text-zinc-400'
                }`}
              />
              <button type="submit" disabled={!nueva.trim()} className="boton boton-primario">
                Agregar
              </button>
            </form>
            <button onClick={() => setVistaActiva('tareas')} className="mt-2 min-h-11 text-[13px] font-semibold hover:underline" style={{ color: 'var(--neu-ink)' }}>
              Ver todas las tareas <i className="ti ti-chevron-right" aria-hidden="true" />
            </button>
          </Tarjeta>

          <div className="space-y-4 min-w-0 lg:row-span-2">
            {!sinNada && (
              <Tarjeta
                titulo="Próximas evaluaciones"
                derecha={
                  <button onClick={() => setVistaActiva('modulos')} className="text-[13px] font-semibold hover:underline" style={{ color: 'var(--accent-texto)' }}>
                    Mis asignaturas
                  </button>
                }
              >
                <Solemnes />
              </Tarjeta>
            )}

            <section className="neu-raised p-5 sm:p-6" aria-label="Enfoque de hoy">
              <div className="flex items-center gap-4">
                <AnilloProgreso progreso={minFoco / Math.max(1, metaFoco)} tamano={64} grosor={7} modoOscuro={modoOscuro} etiqueta={`${minFoco} de ${metaFoco} minutos de enfoque hoy`}>
                  <span className="text-[13px] font-bold tabular-nums" style={{ color: 'var(--neu-ink)' }}>{Math.round(Math.min(1, minFoco / Math.max(1, metaFoco)) * 100)}%</span>
                </AnilloProgreso>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-[0.08em]" style={{ color: 'var(--neu-ink3)' }}>Enfoque de hoy</p>
                  <p className="titulo-serif text-[26px] leading-tight" style={{ color: 'var(--neu-ink)' }}>
                    {horasMin(minFoco)} <span className="text-[13px] font-medium" style={{ color: suave }}>de {horasMin(metaFoco)}</span>
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 mt-4">
                <label className="min-w-0">
                  <span className="block text-[11px] font-bold uppercase tracking-[0.08em] mb-1" style={{ color: 'var(--neu-ink3)' }}>Asignatura</span>
                  <SelectorRamo
                    valor={ramoEnfoque}
                    onChange={(v) => useEnfoque.getState().setObjetivo(v, null)}
                    textoVacio="Sin asignatura"
                    className="w-full h-control px-3 rounded-control border text-sm bg-[var(--neu-bg)] border-zinc-200 text-[var(--neu-ink)]"
                  />
                </label>
                <label className="min-w-0">
                  <span className="block text-[11px] font-bold uppercase tracking-[0.08em] mb-1" style={{ color: 'var(--neu-ink3)' }}>Técnica</span>
                  <SelectPrima
                    value={tecnica}
                    onChange={(e) => useEnfoque.getState().setTecnica(e.target.value as Tecnica)}
                    disabled={estadoEnfoque !== 'detenido'}
                    className="w-full h-control px-3 rounded-control border text-sm bg-[var(--neu-bg)] border-zinc-200 text-[var(--neu-ink)]"
                  >
                    <option value="pomodoro">Pomodoro</option>
                    <option value="flowtime">Flowtime</option>
                  </SelectPrima>
                </label>
              </div>
              <button onClick={iniciarEnfoque} className="boton boton-primario w-full mt-4">
                {estadoEnfoque === 'detenido' ? 'Iniciar' : `Ver temporizador · ${mmss(msMostrados(useEnfoque.getState(), ahoraEnfoque))}`}
              </button>
            </section>
          </div>
          {/* en pantallas grandes va bajo «Tu día» (la columna derecha ocupa las dos filas): antes quedaba un hueco ahí */}
          {!sinNada && (
            <Tarjeta titulo="Tu avance" className="lg:col-start-1">
              <div className="grid grid-cols-2 gap-3 max-w-md">
                <button onClick={() => setVistaActiva('practica')} className="p-3 rounded-control text-left" style={{ background: 'var(--tinte)' }}>
                  <div className="titulo-serif text-[28px] leading-tight" style={{ color: 'var(--neu-ink)' }}>{pendiente.tocan + pendiente.nuevas}</div>
                  <div className="text-xs" style={{ color: suave }}>{pendiente.tocan + pendiente.nuevas === 1 ? 'tarjeta por repasar' : 'tarjetas por repasar'}</div>
                </button>
                <div className="p-3 rounded-control" style={{ background: 'var(--tinte)' }}>
                  {/* Sin racha no se muestra un «0» que se lea como fracaso: se invita a empezar, sin culpa */}
                  {racha > 0 ? (
                    <>
                      <div className="titulo-serif text-[28px] leading-tight" style={{ color: 'var(--neu-ink)' }}>{racha}</div>
                      <div className="text-xs" style={{ color: suave }}>{racha === 1 ? 'día seguido' : 'días seguidos'}</div>
                    </>
                  ) : (
                    <>
                      <div className="text-base font-bold" style={{ color: 'var(--neu-ink)' }}>Tu racha empieza hoy</div>
                      <div className="text-xs" style={{ color: suave }}>Cualquier estudio cuenta</div>
                    </>
                  )}
                </div>
              </div>
              <p className="text-xs mt-3" style={{ color: suave }}>Cuenta estudiar con apuntes, tarjetas o Práctica, o terminar una tarea.</p>
              <div className="mt-5 pt-5 border-t" style={{ borderColor: 'var(--neu-line)' }}>
                <TuAvance />
              </div>
              <CompartirSemana />
            </Tarjeta>
          )}
        </div>
      </div>
    </div>
  )
}
