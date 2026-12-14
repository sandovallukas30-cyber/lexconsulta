import { useId, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore } from '../../store/useStore'
import { useAjustes } from '../../store/useAjustes'
import { useCuenta } from '../../store/useCuenta'
import { useEnfoque } from '../../store/useEnfoque'
import { cuentasDisponibles } from '../../services/supabase'
import { calcularRachaEstudio } from '../../services/actividadEstudio'
import { minutosEnFecha } from '../../services/enfoque'
import { hoyISO } from '../../services/tareasPlan'
import { AVATARES_ANIMALES } from '../../data/avataresAnimales'
import { DONACION_URL } from '../../config'
import { AvatarAnimal } from './AvatarAnimal'

/** Perfil en Configuración: una tarjeta con portada, la foto (con un anillo que muestra el enfoque de hoy
 *  contra la meta diaria), el nombre y tres cifras reales del uso. La foto se cambia tocándola; las acciones
 *  de la cuenta y la donación van debajo, más discretas. No se inventan cifras: todo sale de lo guardado. */
export function TarjetaPerfil({ opciones }: { opciones?: React.ReactNode } = {}) {
  const perfil = useCuenta((s) => s.perfil)
  const abrirCuenta = useCuenta((s) => s.abrirModal)
  const animal = useAjustes((s) => s.avatarAnimal)
  const poner = useAjustes((s) => s.set)
  const dias = useStore((s) => s.diasActividadEstudio)
  const tareas = useStore((s) => s.tareasPlan)
  const sesiones = useEnfoque((e) => e.sesiones)
  const meta = useEnfoque((e) => e.ajustes.metaDia)
  const [eligiendo, setEligiendo] = useState(false)
  const idSelector = useId()
  const refSelector = useRef<HTMLElement>(null)

  const nombre = perfil?.nombre ?? 'Sin cuenta'
  const racha = calcularRachaEstudio(dias)
  const minutosTotal = useMemo(() => sesiones.reduce((s, x) => s + x.minutos, 0), [sesiones])
  const hechas = tareas.filter((t) => t.hecha).length
  const hoyMin = minutosEnFecha(sesiones, hoyISO())
  const avance = meta > 0 ? Math.min(1, hoyMin / meta) : 0

  const cifras = [
    { valor: String(racha), unidad: racha === 1 ? 'día' : 'días', etiqueta: 'Racha', icono: 'ti-bolt' },
    { valor: minutosTotal < 60 ? String(minutosTotal) : String(Math.round(minutosTotal / 60)), unidad: minutosTotal < 60 ? 'min' : 'h', etiqueta: 'Enfoque', icono: 'ti-hourglass-high' },
    { valor: String(hechas), unidad: '', etiqueta: hechas === 1 ? 'Tarea hecha' : 'Tareas hechas', icono: 'ti-checkbox' },
  ]

  // anillo de la foto: 100 = círculo completo
  const R = 47
  const C = 2 * Math.PI * R

  return (
    <div className="space-y-4">
      <section aria-label="Tu tarjeta" className="tarjeta-perfil rounded-[22px] overflow-hidden">
        <div className="portada-perfil h-28 sm:h-32 m-2 rounded-[16px]" aria-hidden="true" />
        <div className="px-5 pb-5 -mt-14 sm:-mt-16">
          <div className="flex items-end justify-between gap-3">
            <button
              type="button"
              onClick={() => setEligiendo((v) => !v)}
              aria-expanded={eligiendo}
              aria-controls={idSelector}
              aria-label="Cambiar foto de perfil"
              title="Cambiar foto de perfil"
              className="sin-tactil relative w-[104px] h-[104px] rounded-full flex-shrink-0 grid place-items-center"
              style={{ background: 'var(--neu-card)' }}
            >
              <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full -rotate-90" aria-hidden="true">
                <circle cx="50" cy="50" r={R} fill="none" stroke="var(--neu-bg3)" strokeWidth="3" />
                {avance > 0 && (
                  <circle cx="50" cy="50" r={R} fill="none" stroke="var(--accent-base)" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${C * avance} ${C}`} />
                )}
              </svg>
              <FotoPerfil nombre={perfil?.nombre ?? 'Prima Lex'} url={perfil?.avatar ?? null} animal={animal} />
              <span className="absolute bottom-1 right-1 w-7 h-7 rounded-full grid place-items-center text-sm" style={{ background: 'var(--neu-ink)', color: 'var(--neu-card)' }} aria-hidden="true">
                <i className="ti ti-pencil" />
              </span>
            </button>
            <p className="text-xs pb-2 text-right" style={{ color: 'var(--neu-ink3)' }}>
              Enfoque de hoy
              <span className="block text-sm font-semibold tabular-nums" style={{ color: 'var(--neu-ink)' }}>
                {hoyMin} de {meta} min
              </span>
            </p>
          </div>

          <div className="mt-3 min-w-0">
            <h4 className="titulo-serif text-[1.6rem] leading-tight truncate" style={{ color: 'var(--neu-ink)' }}>{nombre}</h4>
            <p className={`text-sm mt-0.5 ${perfil ? 'truncate' : ''}`} style={{ color: 'var(--neu-ink2)' }}>
              {perfil ? perfil.email : 'Tus datos se guardan solo en este dispositivo.'}
            </p>
          </div>

          <dl className="mt-4 grid grid-cols-3 rounded-2xl" style={{ background: 'var(--neu-bg3)' }}>
            {cifras.map((c, i) => (
              <div key={c.etiqueta} className="px-2 py-3 text-center" style={i > 0 ? { boxShadow: 'inset 1px 0 0 var(--neu-line)' } : undefined}>
                <dd className="text-xl font-bold tabular-nums leading-none" style={{ color: 'var(--neu-ink)' }}>
                  {c.valor}
                  {c.unidad && <span className="text-sm leading-none font-semibold ml-0.5" style={{ color: 'var(--neu-ink2)' }}> {c.unidad}</span>}
                </dd>
                <dt className="text-xs mt-1.5 flex items-center justify-center gap-1" style={{ color: 'var(--neu-ink2)' }}>
                  <i className={`ti ${c.icono}`} aria-hidden="true" /> {c.etiqueta}
                </dt>
              </div>
            ))}
          </dl>

          {cuentasDisponibles && (
            <button onClick={abrirCuenta} className="boton boton-primario w-full mt-4 justify-center">
              <i className={`ti ${perfil ? 'ti-settings-2' : 'ti-login'}`} aria-hidden="true" />
              {perfil ? 'Gestionar mi cuenta' : 'Entrar o crear una cuenta'}
            </button>
          )}
        </div>
      </section>

      <AnimatePresence initial={false}>
        {eligiendo && (
          <motion.section
            id={idSelector}
            ref={refSelector}
            onAnimationComplete={() => refSelector.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })}
            aria-label="Elegir foto de perfil"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="rounded-2xl border p-4" style={{ borderColor: 'var(--neu-line)', background: 'var(--neu-card)' }}>
              <div className="flex items-center justify-between gap-3 mb-3">
                <p className="text-sm font-semibold" style={{ color: 'var(--neu-ink)' }}>Elige tu foto</p>
                <button type="button" onClick={() => setEligiendo(false)} className="boton boton-fantasma boton-chico">Listo</button>
              </div>
              <div role="radiogroup" aria-label="Foto de perfil" className="grid grid-cols-5 sm:grid-cols-7 gap-2">
                <OpcionFoto activa={animal === null} etiqueta={perfil?.avatar ? 'Mi foto' : 'Inicial'} onClick={() => poner({ avatarAnimal: null })}>
                  <FotoPerfil nombre={perfil?.nombre ?? 'Prima Lex'} url={perfil?.avatar ?? null} animal={null} chica />
                </OpcionFoto>
                {AVATARES_ANIMALES.map((a) => (
                  <OpcionFoto key={a.id} activa={animal === a.id} etiqueta={a.nombre} onClick={() => poner({ avatarAnimal: a.id })}>
                    <AvatarAnimal id={a.id} className="w-12 h-12" />
                  </OpcionFoto>
                ))}
              </div>
              <p className="text-xs mt-3" style={{ color: 'var(--neu-ink3)' }}>Se guarda en este dispositivo.</p>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {opciones}

      {DONACION_URL && (
        <div className="flex items-center gap-3 rounded-2xl border px-4 py-3" style={{ borderColor: 'var(--neu-line)' }}>
          <i className="ti ti-heart text-lg flex-shrink-0" style={{ color: 'var(--neu-ink2)' }} aria-hidden="true" />
          <p className="text-[13px] flex-1 min-w-0" style={{ color: 'var(--neu-ink2)' }}>
            Prima Lex es gratis y la hacemos entre estudiantes. Una donación voluntaria ayuda a mantenerla; no desbloquea nada.
          </p>
          <a href={DONACION_URL} target="_blank" rel="noopener noreferrer" className="boton boton-suave boton-chico flex-shrink-0">
            Apoyar
          </a>
        </div>
      )}
    </div>
  )
}

function FotoPerfil({ nombre, url, animal, chica }: { nombre: string; url: string | null; animal: string | null; chica?: boolean }) {
  const [falla, setFalla] = useState(false)
  const tam = chica ? 'w-12 h-12 text-lg' : 'w-[86px] h-[86px] text-3xl'
  if (animal) return <AvatarAnimal id={animal} className={chica ? 'w-12 h-12' : 'w-[86px] h-[86px]'} />
  if (url && !falla) return <img src={url} alt="" referrerPolicy="no-referrer" onError={() => setFalla(true)} className={`${tam} rounded-full object-cover`} />
  return (
    <span className={`${tam} rounded-full flex items-center justify-center font-extrabold text-white`} style={{ background: 'var(--accent-base)' }} aria-hidden="true">
      {nombre.trim().charAt(0).toUpperCase() || '?'}
    </span>
  )
}

function OpcionFoto({ activa, etiqueta, onClick, children }: { activa: boolean; etiqueta: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={activa}
      aria-label={etiqueta}
      title={etiqueta}
      onClick={onClick}
      className="sin-tactil flex flex-col items-center gap-1 rounded-2xl p-1.5 transition-colors"
      style={activa ? { boxShadow: '0 0 0 2px var(--accent-base)' } : undefined}
    >
      {children}
      <span className="text-[11px] font-semibold truncate max-w-full" style={{ color: activa ? 'var(--accent-texto)' : 'var(--neu-ink2)' }}>{etiqueta}</span>
    </button>
  )
}
