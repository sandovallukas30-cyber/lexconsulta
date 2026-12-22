import { DONACION_URL } from '../../config'
import { ApoyarPrimaLex } from '../ui/ApoyarPrimaLex'
import { precargarVista } from '../../vistas'
import { useEffect, useState } from 'react'
import { useDialogo } from '../../hooks/useDialogo'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../../store/useStore'
import { useAjustes } from '../../store/useAjustes'
import { ModalCodigos, ModalConfiguracion } from '../ui/ventanas'
import { useAbiertaAlgunaVez } from '../ui/perezoso'
import { EnfoqueEnMenu } from './EnfoqueEnMenu'
import { useEsMovil } from '../../hooks/useEsMovil'
import { BotonCuenta } from '../ui/ModalCuenta'
import { LogoPrimaLex, NombrePrimaLex } from '../ui/LogoPrimaLex'
import { cuentasDisponibles } from '../../services/supabase'
import type { VistaId } from '../../types'

interface ItemMenu {
  id: VistaId
  icono: string
  label: string
}

// Menú centrado en estudiantes: herramientas de estudio.
const itemsSemana: ItemMenu[] = [
  { id: 'hoy', icono: 'ti-sun', label: 'Hoy' },
  { id: 'tareas', icono: 'ti-checkbox', label: 'Tareas' },
  { id: 'calendario', icono: 'ti-calendar', label: 'Calendario' },
  { id: 'enfoque', icono: 'ti-hourglass-high', label: 'Enfoque' },
]

const itemsAcademicos: ItemMenu[] = [
  { id: 'modulos', icono: 'ti-layout-grid', label: 'Mis asignaturas' },
  { id: 'explorador', icono: 'ti-book-2', label: 'Explorador' },
  { id: 'colecciones', icono: 'ti-stack-2', label: 'Colecciones' },
  { id: 'mapasmentales', icono: 'ti-hierarchy-2', label: 'Mapas mentales' },
  { id: 'practica', icono: 'ti-puzzle', label: 'Práctica' },
  { id: 'herramientas', icono: 'ti-calculator', label: 'Herramientas' },
]

// secciones del menú, con su título (se ocultan al retraer el menú)
const GRUPOS: { titulo: string; items: ItemMenu[]; conCodigos?: boolean }[] = [
  { titulo: 'Menú principal', items: [...itemsSemana, ...itemsAcademicos.filter((i) => i.id === 'modulos' || i.id === 'practica')] },
  { titulo: 'Biblioteca', items: itemsAcademicos.filter((i) => i.id === 'explorador' || i.id === 'colecciones' || i.id === 'mapasmentales' || i.id === 'herramientas'), conCodigos: true },
]

export function Sidebar() {
  const vistaActiva = useStore((s) => s.vistaActiva)
  const setVistaActiva = useStore((s) => s.setVistaActiva)
  const codigos = useStore((s) => s.codigos)
  const modoOscuro = useStore((s) => s.modoOscuro)
  const toggleModoOscuro = useStore((s) => s.toggleModoOscuro)
  const avatarAnimal = useAjustes((s) => s.avatarAnimal)
  const colapsadoEscritorio = useStore((s) => s.sidebarColapsado)
  const toggleSidebarEscritorio = useStore((s) => s.toggleSidebar)
  const menuMovilAbierto = useStore((s) => s.menuMovilAbierto)
  const setMenuMovilAbierto = useStore((s) => s.setMenuMovilAbierto)
  // En móvil el sidebar es un panel que se superpone al contenido (antes
  // medía siempre 256 px y dejaba 118 px de contenido a 375 px): nunca
  // colapsado, y "colapsar" = cerrarlo.
  const esMovil = useEsMovil()
  const colapsado = esMovil ? false : colapsadoEscritorio
  const toggleSidebar = esMovil ? () => setMenuMovilAbierto(false) : toggleSidebarEscritorio
  // en móvil el menú es un panel: el foco entra, Tab no se escapa a la página de atrás y Esc lo cierra
  const refMenu = useDialogo<HTMLElement>(esMovil && menuMovilAbierto, () => setMenuMovilAbierto(false))
  const irA = (id: VistaId) => {
    setVistaActiva(id)
    if (esMovil) setMenuMovilAbierto(false)
  }
  const [modalCodigos, setModalCodigos] = useState(false)
  const acercaAbierto = useStore((s) => s.acercaAbierto)
  const acercaPestana = useStore((s) => s.acercaPestana)
  const abrirAcerca = useStore((s) => s.abrirAcerca)
  const cerrarAcerca = useStore((s) => s.cerrarAcerca)
  const montarCodigos = useAbiertaAlgunaVez(modalCodigos)
  const montarConfiguracion = useAbiertaAlgunaVez(acercaAbierto)

  // Atajo: Ctrl/Cmd + B para colapsar
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // defaultPrevented: el campo de un apunte ya usó Ctrl+B para negrita
      // (antes además colapsaba el menú)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b' && !e.defaultPrevented) {
        e.preventDefault()
        if (esMovil) setMenuMovilAbierto(false)
        else toggleSidebarEscritorio()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [esMovil, setMenuMovilAbierto, toggleSidebarEscritorio])

  // Esc cierra el panel móvil
  useEffect(() => {
    if (!esMovil || !menuMovilAbierto) return
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuMovilAbierto(false)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [esMovil, menuMovilAbierto, setMenuMovilAbierto])

  const activos = codigos.filter((c) => c.activo).length
  const total = codigos.length

  return (
    <>
      <AnimatePresence>
        {esMovil && menuMovilAbierto && (
          <motion.div
            key="fondo-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[65] bg-black/40"
            onClick={() => setMenuMovilAbierto(false)}
            aria-hidden
          />
        )}
      </AnimatePresence>
      <motion.aside
        ref={refMenu}
        role={esMovil && menuMovilAbierto ? 'dialog' : undefined}
        aria-modal={esMovil && menuMovilAbierto ? true : undefined}
        initial={false}
        animate={esMovil ? { x: menuMovilAbierto ? 0 : -320, width: 312 } : { x: 0, width: colapsado ? 96 : 276 }}
        transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
        aria-label="Menú principal"
        // en móvil se cierra también deslizándolo hacia la izquierda
        drag={esMovil && menuMovilAbierto ? 'x' : false}
        dragConstraints={{ left: -320, right: 0 }}
        dragElastic={{ left: 0.2, right: 0 }}
        dragSnapToOrigin
        onDragEnd={(_, info) => {
          if (info.offset.x < -70 || info.velocity.x < -400) setMenuMovilAbierto(false)
        }}
        // en móvil, cerrado = fuera de la pantalla e inerte (no se puede tabular a él)
        inert={esMovil && !menuMovilAbierto ? true : undefined}
        className={`flex flex-col gap-3 overflow-y-auto overflow-x-hidden p-4 ${
          esMovil ? 'fixed inset-y-0 left-0 z-[70] shadow-2xl bg-[var(--neu-bg)] rounded-r-[28px]' : 'relative flex-shrink-0 pr-2'
        }`}
      >
        {/* El botón de colapsar/expandir vive SIEMPRE en el mismo lugar (esquina superior izquierda de
            la tarjeta): se abre y se cierra tocando el mismo punto, sin mover el cursor ni el dedo. */}
        <div className={`flex-shrink-0 flex items-center gap-2.5 py-2 ${!esMovil && colapsado ? 'justify-center px-0' : 'pl-[6px] pr-2'}`}>
          {esMovil ? (
            <>
              <button
                onClick={toggleSidebar}
                title="Cerrar menú"
                aria-label="Cerrar menú"
                className="boton boton-fantasma w-11 h-11 flex-shrink-0 flex items-center justify-center rounded-[14px]"
              >
                <i className="ti ti-x text-xl" />
              </button>
              <MarcaPrimaLex />
            </>
          ) : (
            <>
              {/* En escritorio el propio logo es el botón: así la marca se ve siempre, también con el menú plegado, y
                  sigue en el mismo punto de la tarjeta para plegar y desplegar sin mover el cursor. */}
              <button
                onClick={toggleSidebar}
                title={colapsado ? 'Expandir (Ctrl+B)' : 'Colapsar (Ctrl+B)'}
                aria-label={colapsado ? 'Expandir menú lateral' : 'Colapsar menú lateral'}
                aria-expanded={!colapsado}
                className={`boton boton-fantasma flex items-center gap-2.5 min-w-0 !p-0 text-left rounded-[14px] ${colapsado ? 'flex-none !justify-center' : 'flex-1 !justify-start'}`}
              >
                <LogoPrimaLex size={44} className="flex-shrink-0" />
                {!colapsado && (
                  <span className="anim-aparece min-w-0 block">
                    <NombrePrimaLex className="block text-[17px] leading-tight" />
                  </span>
                )}
              </button>
              {!colapsado && (
                <button
                  onClick={toggleSidebar}
                  title="Colapsar el menú (Ctrl+B)"
                  aria-label="Colapsar menú lateral"
                  className="boton boton-fantasma boton-icono flex-shrink-0 mr-0.5"
                  style={{ color: 'var(--neu-ink3)' }}
                >
                  <i className="ti ti-layout-sidebar-left-collapse text-xl" aria-hidden="true" />
                </button>
              )}
            </>
          )}
        </div>

        <nav className={`min-h-0 overflow-y-auto py-1 ${colapsado ? 'px-0' : 'px-0'}`}>
          {GRUPOS.map((g, i) => (
            <div key={g.titulo} role="group" aria-label={g.titulo} className={i > 0 ? 'mt-4' : ''}>
              {/* título de grupo en gris; con el menú plegado queda una línea fina */}
              {colapsado
                ? i > 0 && <div aria-hidden="true" className="h-px mb-2 mx-3" style={{ background: 'var(--neu-line)' }} />
                : <p className="px-3.5 pb-1.5 text-[13px]" style={{ color: 'var(--neu-ink3)' }}>{g.titulo}</p>}
              <div className="space-y-1">
                {g.items.map((item) => (
                  <BotonNav
                    key={item.id}
                    item={item}
                    activo={vistaActiva === item.id}
                    colapsado={colapsado}
                    onClick={() => irA(item.id)}
                  />
                ))}
                {g.conCodigos && (
                  <BotonNav
                    item={{ id: 'hoy', icono: 'ti-books', label: 'Códigos' }}
                    activo={false}
                    colapsado={colapsado}
                    detalle={colapsado ? undefined : String(activos)}
                    titulo={`Códigos · ${activos} de ${total} activos (incluye leyes especiales)`}
                    onClick={() => {
                      if (esMovil) setMenuMovilAbierto(false)
                      setModalCodigos(true)
                    }}
                  />
                )}
              </div>
            </div>
          ))}
        </nav>

        <div className="mt-auto flex-shrink-0" data-pie-menu>
          <BotonNav
            item={{ id: 'hoy', icono: 'ti-settings', label: 'Configuración' }}
            activo={false}
            colapsado={colapsado}
            titulo={colapsado ? 'Configuración · Perfil, apariencia, avisos, datos y legal' : undefined}
            onClick={() => {
              if (esMovil) setMenuMovilAbierto(false)
              abrirAcerca('perfil')
            }}
          />

          {!colapsado && (
            <p className="pie-legal mt-1 px-3.5 text-[12px] leading-snug" style={{ color: 'var(--neu-ink3)' }}>
              <a href="/privacidad" target="_blank" rel="noopener noreferrer" className="underline">Privacidad</a>
              {' · '}
              <a href="/terminos" target="_blank" rel="noopener noreferrer" className="underline">Términos</a>
              {DONACION_URL && (
                <>
                  {' · '}
                  <ApoyarPrimaLex compacto />
                </>
              )}
            </p>
          )}

          {/* cuenta y modo oscuro: al pie del menú */}
          {!colapsado && <p className="px-3.5 pt-3 pb-1 text-[13px]" style={{ color: 'var(--neu-ink3)' }}>Cuenta</p>}
          <div className={`flex items-center ${colapsado ? 'flex-col gap-2 pt-2' : 'justify-between gap-2'}`}>
            {(cuentasDisponibles || avatarAnimal) && <div className={colapsado ? '' : 'flex-1 min-w-0'}><BotonCuenta compacto={colapsado} fila={!colapsado} /></div>}
            <button
              onClick={toggleModoOscuro}
              className="boton boton-suave boton-icono"
              title={modoOscuro ? 'Modo claro' : 'Modo oscuro'}
              aria-label={modoOscuro ? 'Activar modo claro' : 'Activar modo oscuro'}
            >
              <IlustracionTema oscuro={modoOscuro} />
            </button>
          </div>
        </div>
      </motion.aside>

      {montarCodigos && <ModalCodigos abierto={modalCodigos} onCerrar={() => setModalCodigos(false)} alFallar={() => setModalCodigos(false)} />}
      {montarConfiguracion && <ModalConfiguracion abierto={acercaAbierto} onCerrar={cerrarAcerca} pestanaInicial={acercaPestana} alFallar={cerrarAcerca} />}
    </>
  )
}

/** Texto que se pliega con el menú: siempre montado, el ancho y la opacidad pasan por CSS (sin
 *  desmontar, que era lo que se veía a saltos). Con el menú colapsado queda en 0 y oculto a lectores. */
function Etiqueta({ visible, children, className = '' }: { visible: boolean; children: React.ReactNode; className?: string }) {
  return (
    <span
      aria-hidden={!visible}
      className={`grid min-w-0 overflow-hidden ${className}`}
      style={{
        gridTemplateColumns: visible ? '1fr' : '0fr',
        opacity: visible ? 1 : 0,
        marginLeft: visible ? '0.75rem' : 0,
        transition: 'grid-template-columns var(--dur-media) var(--ease-estandar), opacity var(--dur-rapida) var(--ease-estandar), margin-left var(--dur-media) var(--ease-estandar)',
      }}
    >
      <span className="min-w-0 overflow-hidden whitespace-nowrap">{children}</span>
    </span>
  )
}

/** Ilustración simple del cambio de tema: muestra a qué modo se pasa (sol si estás en oscuro, luna si estás en claro). */
function IlustracionTema({ oscuro }: { oscuro: boolean }) {
  return oscuro ? (
    <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
      <circle cx="13" cy="13" r="5.2" fill="#F6B73C" />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4
        return (
          <line
            key={i}
            x1={13 + Math.cos(a) * 8.4}
            y1={13 + Math.sin(a) * 8.4}
            x2={13 + Math.cos(a) * 11}
            y2={13 + Math.sin(a) * 11}
            stroke="#F6B73C"
            strokeWidth="2"
            strokeLinecap="round"
          />
        )
      })}
    </svg>
  ) : (
    <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
      <path d="M20.5 15.6A8.6 8.6 0 0 1 10.4 5.5a8.6 8.6 0 1 0 10.1 10.1Z" fill="#6D74D9" />
      <circle cx="19.6" cy="6.4" r="1.2" fill="#6D74D9" />
      <circle cx="22.4" cy="10.2" r="0.8" fill="#6D74D9" />
    </svg>
  )
}

function BotonNav({
  item,
  activo,
  colapsado,
  onClick,
  detalle,
  titulo,
}: {
  item: ItemMenu
  activo: boolean
  colapsado: boolean
  onClick: () => void
  detalle?: string
  titulo?: string
}) {
  return (
    <button
      onClick={onClick}
      title={titulo ?? (colapsado ? item.label : undefined)}
      aria-current={activo ? 'page' : undefined}
      // C8: bajar el código de la vista antes del clic (~100-300 ms antes)
      onPointerEnter={() => precargarVista(item.id)}
      onFocus={() => precargarVista(item.id)}
      aria-label={colapsado ? item.label : undefined}
      className={`item-menu w-full min-h-[42px] rounded-[20px] text-[15px] text-left relative flex items-center transition-[padding,background-color,color,box-shadow] ${
        colapsado ? 'justify-center px-0' : 'px-3.5'
      } ${
        activo
          ? 'font-semibold text-[var(--neu-ink)] bg-[var(--neu-card)] shadow-[0_1px_3px_rgba(20,24,40,0.10)]'
          : 'font-medium text-[var(--neu-ink2)] hover:text-[var(--neu-ink)] hover:bg-[color-mix(in_srgb,var(--neu-card)_55%,transparent)]'
      }`}
    >
      <i className={`ti ${item.icono} text-[19px] flex-shrink-0`} />
      <Etiqueta visible={!colapsado} className={colapsado ? '' : 'flex-1'}>{item.label}</Etiqueta>
      {detalle && <span className="text-[12px] font-semibold px-2 py-0.5 rounded-full" style={{ background: 'var(--neu-card)', color: 'var(--neu-ink3)' }}>{detalle}</span>}
      {item.id === 'enfoque' && <EnfoqueEnMenu colapsado={colapsado} />}
    </button>
  )
}

/** Logo con el nombre, solo para mirar (en celular el botón de cerrar es la X de al lado). */
function MarcaPrimaLex() {
  return (
    <div className="flex-1 min-w-0 flex items-center gap-2.5">
      <LogoPrimaLex size={44} className="flex-shrink-0" />
      <div className="min-w-0">
        <p className="text-[17px] leading-tight" style={{ color: 'var(--neu-ink)' }}><NombrePrimaLex /></p>
        <p className="sidebar-tagline text-[11px]" style={{ color: 'var(--neu-ink3)' }}>Tu cuaderno de Derecho</p>
      </div>
    </div>
  )
}
