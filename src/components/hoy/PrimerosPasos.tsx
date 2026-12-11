import { useStore } from '../../store/useStore'
import { avisar } from '../../store/useAvisos'
import { ASIGNATURAS_EJEMPLO } from '../../services/asignaturasEjemplo'

/** Primer uso (punto 6 del plan): lo que sirve sin preparar nada (Explorador y Práctica) va primero;
 *  después, armar el semestre con asignaturas propias o probar con ejemplos genéricos que se borran juntos. */
export function PrimerosPasos() {
  const setVista = useStore((s) => s.setVistaActiva)

  const cargarEjemplos = () => {
    const st = useStore.getState()
    const ids = ASIGNATURAS_EJEMPLO.map((a) => st.crearRamo(a))
    avisar.conDeshacer('Cargué 3 asignaturas de ejemplo. Puedes borrarlas cuando quieras desde Hoy.', () => {
      const s2 = useStore.getState()
      ids.forEach((id) => s2.eliminarRamo(id))
    })
  }

  const ya = [
    { icono: 'ti-book-2', titulo: 'Busca un artículo', texto: '54 códigos y leyes, con índice y búsqueda.', accion: () => setVista('explorador') },
    { icono: 'ti-puzzle', titulo: 'Practica con preguntas', texto: 'Preguntas sacadas del texto de cada código.', accion: () => setVista('practica') },
  ]

  return (
    <section className="neu-raised p-5 sm:p-6" aria-labelledby="titulo-primeros-pasos">
      <h2 id="titulo-primeros-pasos" className="titulo-serif text-[22px] leading-tight" style={{ color: 'var(--neu-ink)' }}>
        Empieza por aquí
      </h2>
      <p className="text-sm mt-1" style={{ color: 'var(--neu-ink2)' }}>
        Esto ya funciona sin preparar nada:
      </p>
      <div className="grid sm:grid-cols-2 gap-3 mt-3">
        {ya.map((x) => (
          <button
            key={x.titulo}
            onClick={x.accion}
            className="sin-neu text-left rounded-2xl p-4 flex items-start gap-3 transition-colors hover:bg-[var(--neu-bg3)]"
            style={{ background: 'var(--neu-bg)', boxShadow: 'var(--neu-plana)' }}
          >
            <span className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'var(--neu-ink)', color: 'var(--neu-card)' }}>
              <i className={`ti ${x.icono} text-lg`} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-[15px] font-bold" style={{ color: 'var(--neu-ink)' }}>{x.titulo}</span>
              <span className="block text-[13px]" style={{ color: 'var(--neu-ink2)' }}>{x.texto}</span>
            </span>
          </button>
        ))}
      </div>
      <p className="text-sm mt-5" style={{ color: 'var(--neu-ink2)' }}>
        Para que Hoy muestre tus clases, evaluaciones y repaso, carga tu semestre:
      </p>
      <div className="flex flex-wrap gap-2 mt-2">
        <button onClick={() => useStore.getState().pedirNuevoRamo()} className="boton boton-primario">
          <i className="ti ti-plus text-sm" aria-hidden="true" />
          Crear mi primera asignatura
        </button>
        <button onClick={cargarEjemplos} className="boton boton-suave">
          Probar con asignaturas de ejemplo
        </button>
      </div>
      <p className="text-[13px] mt-2" style={{ color: 'var(--neu-ink3)' }}>
        Los ejemplos son genéricos (sin profesores, horarios ni notas) y se borran con un clic.
      </p>
    </section>
  )
}

/** Aviso mientras haya asignaturas de ejemplo: un clic las borra todas (con deshacer). */
export function AvisoEjemplos() {
  const ramos = useStore((s) => s.ramos)
  const ejemplos = ramos.filter((r) => r.ejemplo)
  if (ejemplos.length === 0) return null

  const borrar = () => {
    const st = useStore.getState()
    const borrados = ejemplos.map((r) => st.eliminarRamo(r.id)).filter((x) => x !== null)
    avisar.conDeshacer(`Borré ${borrados.length} ${borrados.length === 1 ? 'asignatura de ejemplo' : 'asignaturas de ejemplo'}.`, () => {
      const s2 = useStore.getState()
      borrados.forEach((b) => s2.restaurarRamo(b.ramo, b.datos))
    })
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3" style={{ background: 'var(--neu-bg3)' }} role="status">
      <i className="ti ti-info-circle text-lg" style={{ color: 'var(--neu-ink2)' }} aria-hidden="true" />
      <p className="text-sm flex-1 min-w-[12rem]" style={{ color: 'var(--neu-ink)' }}>
        Estás viendo {ejemplos.length === 1 ? 'una asignatura de ejemplo' : `${ejemplos.length} asignaturas de ejemplo`}.
      </p>
      <button onClick={borrar} className="boton boton-chico boton-suave">Borrar ejemplos</button>
    </div>
  )
}
