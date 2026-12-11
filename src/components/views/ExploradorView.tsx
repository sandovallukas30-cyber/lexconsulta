import { useAjustes, sumarTamanoCodigo, TAMANO_CODIGO_MIN, TAMANO_CODIGO_MAX } from '../../store/useAjustes'
import { registrarUso } from '../../services/uso'
import { NotaArticulo } from '../ui/NotaArticulo'
import { RecitarMemoria } from '../ui/RecitarMemoria'
import { CompararArticulos } from '../ui/CompararArticulos'
import { useState, useMemo, useEffect, useRef, useCallback, useDeferredValue, type ReactNode, type TouchEvent } from 'react'
import { obtenerCodigo } from '../../services/codigos'
import { citadoPor } from '../../services/citadoPor'
import { createPortal, flushSync } from 'react-dom'
import { motion, AnimatePresence, animate, useMotionValue } from 'framer-motion'
import { useStore } from '../../store/useStore'
import { useProgresoScroll } from '../../hooks/useProgresoScroll'
import { useEsMovil } from '../../hooks/useEsMovil'
import { useCodigo } from '../../hooks/useCodigo'
import { useReferenciasFiltradas } from '../../hooks/useReferencias'
import { SelectorCodigo } from '../ui/SelectorCodigo'
import { EsquemaCodigo } from '../ui/EsquemaCodigo'
import { ContenedorResaltable, ParrafoResaltado } from '../ui/TextoResaltable'
import { useLecturaVoz } from '../../hooks/useLecturaVoz'
import { useWakeLock } from '../../hooks/useWakeLock'
import { modernizar, necesitaModernizacion } from '../../services/moderniza'
import { obtenerMetadata, formatearFechaIndexacion, nombreCortoMetadata } from '../../data/codigosMetadata'
import { construirEsquema, ETIQUETAS_NIVEL, type NodoEsquema } from '../../services/esquema'
import { buscarVinculosArticulo } from '../../services/modulosAcademico'
import { buscarEnCodigo, consultaComoId } from '../../services/buscarEnCodigo'
import { quitarResaltado, resaltarCoincidencia } from '../../services/resaltado'
import { claseInciso, numeralesConIncisos, ubicacionDeParrafo } from '../../services/incisos'
import { citaArticulo, citaDeVarios, citaPrecisa, copiarAlPortapapeles, frasesConCita, textoConCita } from '../../services/citas'
import { avisar } from '../../store/useAvisos'
import { imprimir, useImprimirConCtrlP } from '../../services/impresion'
import { VistaImprimibleArticulo } from '../ui/VistasImprimibles'
import { TAMANOS_FUENTE, TEMAS_LECTURA } from '../../services/lecturaTema'
import { PistaGesto } from '../ui/PistaGesto'
import type { Articulo, CodigoData, CodigoTipo } from '../../types'

const VERDE = 'var(--accent-base)'

export function ExploradorView() {
  const codigoElegido = useStore((s) => s.codigoExploradorActivo)
  const setCodigoElegido = useStore((s) => s.setCodigoExplorador)

  if (!codigoElegido) {
    return (
      <SelectorCodigo
        titulo="Explorador de códigos"
        descripcion="Elige el código que quieres explorar artículo por artículo"
        icono="ti-book-2"
        onElegir={(tipo) => setCodigoElegido(tipo)}
      />
    )
  }

  return <ExploradorInterno tipoActivo={codigoElegido} onCambiarCodigo={() => setCodigoElegido(null)} />
}

function ExploradorInterno({ tipoActivo, onCambiarCodigo }: { tipoActivo: CodigoTipo; onCambiarCodigo: () => void }) {
  // (un hook va siempre arriba: más abajo hay salidas anticipadas mientras carga el código)
  const vecinoEstrecho = useEsMovil()
  const tamanoCodigo = useAjustes((s) => s.tamanoCodigo)
  const ajustarTamano = useAjustes((s) => s.set)

  const modoOscuro = useStore((s) => s.modoOscuro)
  const modernizarLenguaje = useStore((s) => s.modernizarLenguaje)
  const toggleModernizar = useStore((s) => s.toggleModernizar)
  const crearColeccion = useStore((s) => s.crearColeccion)
  const agregarArticuloAColeccion = useStore((s) => s.agregarArticuloAColeccion)
  const setColeccionActiva = useStore((s) => s.setColeccionActiva)
  const setVistaActiva = useStore((s) => s.setVistaActiva)
  const articuloPendiente = useStore((s) => s.articuloExploradorPendiente)
  const recordarArticulo = useStore((s) => s.recordarArticuloExplorador)
  const limpiarArticuloPendiente = useStore((s) => s.limpiarArticuloExploradorPendiente)
  const aplicarModernizacion = modernizarLenguaje && necesitaModernizacion(tipoActivo)
  const transformarTexto = (t: string) => (aplicarModernizacion ? modernizar(t) : t)
  // La selección pertenece a UN código: al cambiar de código deja de valer
  // sola (antes el "Art. 3" del Civil seguía elegido en el Código del Trabajo
  // y además se guardaba como su último artículo leído).
  const [seleccion, setSeleccion] = useState<{ tipo: CodigoTipo; id: string | null }>({ tipo: tipoActivo, id: null })
  const seleccionadoId = seleccion.tipo === tipoActivo ? seleccion.id : null
  const setSeleccionadoId = useCallback((id: string | null) => setSeleccion({ tipo: tipoActivo, id }), [tipoActivo])
  const [indiceAbierto, setIndiceAbierto] = useState(false)
  const [esquemaAbierto, setEsquemaAbierto] = useState(false)
  const [modoLecturaAbierto, setModoLecturaAbierto] = useState(false)
  const [recitando, setRecitando] = useState(false)
  const [comparando, setComparando] = useState(false)
  const [busquedaAbierta, setBusquedaAbierta] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  // coincidencia a marcar en el artículo al abrirlo desde una búsqueda de texto
  const [resaltado, setResaltado] = useState<{ articulo: string; texto: string } | null>(null)
  const refTarjeta = useRef<HTMLElement>(null)
  // La vista imprimible del código completo tiene miles de nodos (~7.900 en el
  // Civil): solo se monta al imprimir (botón o Ctrl+P), no mientras se lee.
  const [imprimiendoCodigo, setImprimiendoCodigo] = useState(false)
  const [reintentando, setReintentando] = useState(false)
  useEffect(() => {
    const antes = () => {
      if (document.body.dataset.imprimir || seleccionadoId) return
      flushSync(() => setImprimiendoCodigo(true))
    }
    const despues = () => setImprimiendoCodigo(false)
    window.addEventListener('beforeprint', antes)
    window.addEventListener('afterprint', despues)
    return () => {
      window.removeEventListener('beforeprint', antes)
      window.removeEventListener('afterprint', despues)
    }
  }, [seleccionadoId])

  // Limpiar la búsqueda cuando cambia el código
  useEffect(() => {
    setBusqueda('')
  }, [tipoActivo])

  // Seguir un enlace de referencia ("ver artículo 1698"), incluso entre
  // códigos: abrirArticuloEnExplorador cambia codigoExploradorActivo Y
  // articuloExploradorPendiente EN EL MISMO set(), así que este efecto y el
  // de arriba (que resetea a null en cada cambio de código) corren en el
  // mismo commit — como React ejecuta los efectos de un componente en el
  // orden en que están declarados, este (declarado después) es el que gana
  // y deja seleccionado el artículo real, no el reset a null.
  useEffect(() => {
    if (!articuloPendiente) return
    setSeleccionadoId(articuloPendiente)
    limpiarArticuloPendiente()
  }, [articuloPendiente, limpiarArticuloPendiente, setSeleccionadoId])

  const { codigo, cargando: cargandoCodigo, error: errorCodigo, reintentar } = useCodigo(tipoActivo)
  const refArticulo = useRef<HTMLDivElement>(null)

  const arts = codigo?.articulos ?? []
  const seleccionado = useMemo(
    () => arts.find((a) => a.a === seleccionadoId) ?? arts[0] ?? null,
    [arts, seleccionadoId]
  )

  const indiceActual = useMemo(
    () => (seleccionado ? arts.findIndex((a) => a.a === seleccionado.a) : -1),
    [arts, seleccionado]
  )

  // El artículo abierto queda en la dirección (?codigo=…&art=…): se puede compartir el enlace, y
  // recargar o volver con «atrás» no pierde el lugar.
  useEffect(() => {
    const art = seleccionado?.a
    if (!art || window.location.pathname !== '/explorador') return
    const p = new URLSearchParams(window.location.search)
    p.set('codigo', tipoActivo)
    p.set('art', art)
    window.history.replaceState(window.history.state, '', `${window.location.pathname}?${p}${window.location.hash}`)
    try {
      // para «Seguir leyendo» en la pantalla de elegir norma
      localStorage.setItem('prima-lex-seguir', JSON.stringify({ codigo: tipoActivo, art }))
    } catch {
      /* sin almacenamiento */
    }
  }, [tipoActivo, seleccionado?.a])
  useEffect(
    () => () => {
      if (window.location.pathname !== '/explorador') return
      const p = new URLSearchParams(window.location.search)
      p.delete('codigo')
      p.delete('art')
      const s = p.toString()
      window.history.replaceState(window.history.state, '', window.location.pathname + (s ? `?${s}` : '') + window.location.hash)
    },
    []
  )

  // Al cambiar de artículo, empezar a leerlo desde arriba (antes quedaba el
  // scroll del artículo anterior y el siguiente se leía desde la mitad)
  useEffect(() => {
    refArticulo.current?.scrollTo({ top: 0 })
    return () => quitarResaltado()
  }, [seleccionado?.a])

  // marcar la coincidencia cuando termina la transición del artículo (250 ms;
  // también si se eligió el MISMO artículo que ya estaba abierto)
  useEffect(() => {
    if (!resaltado) return
    const t = window.setTimeout(() => {
      if (refTarjeta.current && refTarjeta.current.dataset.articulo === resaltado.articulo) {
        resaltarCoincidencia(refTarjeta.current, resaltado.texto, { todas: true, duracionMs: 5000 })
      }
    }, 300)
    return () => window.clearTimeout(t)
  }, [resaltado])

  // en el Modo Lectura, Ctrl+P imprime el artículo que se está leyendo (no
  // el código completo, que es lo que imprime Ctrl+P en la vista normal)
  useImprimirConCtrlP('articulo', modoLecturaAbierto)

  // estadística de uso: cada vez que se cambia de artículo (el primero que se abre solo no cuenta)
  const articuloVisto = useRef<string | null>(null)
  useEffect(() => {
    const clave = seleccionado ? `${tipoActivo}:${seleccionado.a}` : null
    if (clave && articuloVisto.current !== null && articuloVisto.current !== clave) registrarUso('explorador.articulo')
    if (clave) articuloVisto.current = clave
  }, [seleccionado, tipoActivo])

  const copiarConCita = async () => {
    if (!seleccionado) return
    registrarUso('explorador.copiarCita')
    const ok = await copiarAlPortapapeles(textoConCita(tipoActivo, seleccionado))
    if (ok) avisar.exito(`Copiado: ${citaArticulo(tipoActivo, seleccionado.a)}`)
    else avisar.error('No se pudo copiar la cita. Inténtalo de nuevo.')
  }

  const anterior = indiceActual > 0 ? arts[indiceActual - 1] : null
  const siguiente = indiceActual >= 0 && indiceActual < arts.length - 1 ? arts[indiceActual + 1] : null

  // Dirección del último cambio de artículo (1 = siguiente, -1 = anterior, 0 = salto): el artículo nuevo
  // entra deslizándose desde ese lado, y en el celular se cambia deslizando el dedo.
  const indicePrevio = useRef(indiceActual)
  const direccionNav = Math.abs(indiceActual - indicePrevio.current) === 1 ? Math.sign(indiceActual - indicePrevio.current) : 0
  useEffect(() => {
    indicePrevio.current = indiceActual
  }, [indiceActual])
  // Celular/tableta (puntero táctil): el artículo sigue al dedo y el vecino aparece por el lado, como un
  // carrusel. En escritorio (mouse) se mantiene el cambio con fundido.
  const tactil = useMemo(() => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches, [])
  const esTactil = tactil
  const desplazamientoX = useMotionValue(0)
  const refPista = useRef<HTMLDivElement>(null)
  const [arrastrando, setArrastrando] = useState(false)
  // Mientras hay texto seleccionado (para resaltar o citar) el artículo no se desliza: framer-motion apaga la selección de
  // texto (`user-select: none`) en lo que se arrastra, y un gesto de selección no debe cambiar de artículo.
  const [haySeleccion, setHaySeleccion] = useState(false)
  const haySeleccionRef = useRef(false)
  // Un dedo que se queda quieto más de ~0,25 s es el inicio de una selección (pulsación larga): desde ahí, y hasta soltar, el
  // artículo no se desliza aunque el dedo se mueva para extender la selección.
  const [pulsacionLarga, setPulsacionLarga] = useState(false)
  const temporizadorPulsacion = useRef<ReturnType<typeof setTimeout>>(undefined)
  const pulsandoLargo = useRef(false)
  const origenPulsacion = useRef({ x: 0, y: 0 })
  const iniciarPulsacion = (e: React.PointerEvent) => {
    origenPulsacion.current = { x: e.clientX, y: e.clientY }
    clearTimeout(temporizadorPulsacion.current)
    temporizadorPulsacion.current = setTimeout(() => {
      pulsandoLargo.current = true
      setPulsacionLarga(true)
    }, 250)
  }
  // si el dedo se mueve antes de 0,25 s es un deslizamiento, no el comienzo de una selección
  const moverPulsacion = (e: React.PointerEvent) => {
    if (pulsandoLargo.current) return
    if (Math.hypot(e.clientX - origenPulsacion.current.x, e.clientY - origenPulsacion.current.y) > 10) clearTimeout(temporizadorPulsacion.current)
  }
  const terminarPulsacion = () => {
    clearTimeout(temporizadorPulsacion.current)
    // el fin del arrastre de framer llega justo después de soltar: la marca se apaga un instante más tarde
    setTimeout(() => { pulsandoLargo.current = false }, 80)
    setPulsacionLarga(false)
  }
  useEffect(() => {
    if (!esTactil) return
    const alCambiar = () => {
      const hay = !(window.getSelection()?.isCollapsed ?? true)
      haySeleccionRef.current = hay
      setHaySeleccion(hay)
    }
    document.addEventListener('selectionchange', alCambiar)
    return () => document.removeEventListener('selectionchange', alCambiar)
  }, [esTactil])
  // los vecinos se alinean con lo que se ve (el artículo puede estar leído hasta la mitad)
  const [topVecinos, setTopVecinos] = useState(0)
  const cambiandoArticulo = useRef(false)
  // Los vecinos se preparan en un momento libre después de abrir un artículo (ocultos, sin alto): así el gesto no
  // tiene que montarlos justo cuando el dedo ya se está moviendo, que era lo que lo hacía sentirse trabado.
  const [vecinosListos, setVecinosListos] = useState(false)
  const idArticuloActual = seleccionado?.a
  useEffect(() => {
    if (!esTactil) return
    setVecinosListos(false)
    const ric = (window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback
    const cancelar = (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback
    if (ric && cancelar) {
      const id = ric(() => setVecinosListos(true), { timeout: 600 })
      return () => cancelar(id)
    }
    const id = window.setTimeout(() => setVecinosListos(true), 350)
    return () => window.clearTimeout(id)
  }, [esTactil, idArticuloActual])
  // `desdeArrastre`: el dedo ya traía el artículo en movimiento; se sigue con un resorte que parte de su velocidad
  // (sin pausa ni cambio de ritmo al soltar). Con botón o teclado se hace un deslizamiento suave de duración fija.
  const deslizarA = (dir: 1 | -1, vx = 0, desdeArrastre = false) => {
    const destino = dir === 1 ? siguiente : anterior
    if (!destino || cambiandoArticulo.current) return
    cambiandoArticulo.current = true
    if (!desdeArrastre) {
      setTopVecinos(refArticulo.current?.scrollTop ?? 0)
      setArrastrando(true)
    }
    const ancho = refPista.current?.offsetWidth ?? window.innerWidth
    const lanzar = () => {
      animate(desplazamientoX, -dir * ancho, {
        ...(desdeArrastre
          ? { type: 'spring' as const, stiffness: 380, damping: 40, mass: 1, velocity: vx, restDelta: 1, restSpeed: 40 }
          : { duration: 0.34, ease: [0.32, 0.72, 0, 1] as [number, number, number, number] }),
        onComplete: () => {
          // el vecino ya está justo en pantalla: se vuelve «actual» y la pista vuelve a 0 sin salto visible
          flushSync(() => setSeleccionadoId(destino.a))
          desplazamientoX.set(0)
          setArrastrando(false)
          cambiandoArticulo.current = false
        },
      })
    }
    // con botón o teclado, un cuadro para que los vecinos ya estén montados cuando empieza el movimiento
    if (desdeArrastre) lanzar()
    else requestAnimationFrame(lanzar)
  }
  const soltarArrastre = (dx: number, vx: number) => {
    const ancho = refPista.current?.offsetWidth ?? window.innerWidth
    const hayTexto = (window.getSelection()?.toString().length ?? 0) > 0
    const dir: 1 | -1 = dx < 0 ? 1 : -1
    const destino = dir === 1 ? siguiente : anterior
    if (!hayTexto && destino && (Math.abs(dx) > ancho * 0.28 || Math.abs(vx) > 500)) {
      deslizarA(dir, vx, true)
    } else {
      animate(desplazamientoX, 0, { type: 'spring', stiffness: 380, damping: 40, mass: 1, velocity: vx, restDelta: 1, restSpeed: 40, onComplete: () => setArrastrando(false) })
    }
  }

  // Cercanos: 2 antes y 2 después
  const cercanos = useMemo(() => {
    if (indiceActual < 0) return []
    const start = Math.max(0, indiceActual - 2)
    const end = Math.min(arts.length, indiceActual + 3)
    return arts.slice(start, end)
  }, [arts, indiceActual])

  useEffect(() => {
    // No pisar una navegación por referencia en curso: si hay un
    // articuloPendiente todavía sin consumir, ESE es el que corresponde
    // mostrar, no arts[0]. Antes este efecto ganaba la carrera (leía
    // seleccionadoId de su propio closure del render que lo programó, no el
    // valor que el efecto de "consumir pendiente" acababa de fijar en el
    // mismo lote) y una referencia a otro código siempre terminaba
    // mostrando el primer artículo del código destino en vez del referido.
    if (!seleccionadoId && !articuloPendiente && arts.length > 0) {
      // retomar el último artículo leído en este código (C7)
      const ultimo = useStore.getState().ultimoArticuloExplorador[tipoActivo]
      setSeleccionadoId(ultimo && arts.some((a) => a.a === ultimo) ? ultimo : arts[0].a)
    }
  }, [arts, seleccionadoId, articuloPendiente, tipoActivo, setSeleccionadoId])

  // solo lo que el usuario eligió: en el render en que cambia el código,
  // `seleccionado` cae a arts[0] del código nuevo y pisaba lo guardado
  useEffect(() => {
    if (seleccionado && seleccionado.a === seleccionadoId) recordarArticulo(tipoActivo, seleccionado.a)
  }, [seleccionado, seleccionadoId, tipoActivo, recordarArticulo])

  // Atajos: Cmd/Ctrl+K para buscar, flechas para navegar
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        // en el Explorador, Ctrl+K busca en el código (lo dice el botón); sin
        // esto se abrían a la vez esta búsqueda y la Omnibar de App.tsx
        e.stopImmediatePropagation()
        registrarUso('explorador.buscar')
        setBusquedaAbierta(true)
      }
      if (e.key === 'Escape') {
        setBusquedaAbierta(false)
        setIndiceAbierto(false)
      }
    }
    // en captura: corre antes que el atajo global (registrado antes, en App)
    window.addEventListener('keydown', handler, true)
    return () => window.removeEventListener('keydown', handler, true)
  }, [])

  // ← / → cambian de artículo (con teclado físico, también en iPad). No actúan escribiendo, con un menú/diálogo
  // abierto, con texto seleccionado ni en el modo lectura (que tiene su propio atajo).
  const bloqueaFlechas = modoLecturaAbierto || busquedaAbierta || indiceAbierto || comparando || recitando
  useEffect(() => {
    if (bloqueaFlechas) return
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.defaultPrevented) return
      const el = e.target as HTMLElement | null
      if (el?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="menu"], [role="dialog"], [role="tablist"], [role="slider"], [role="listbox"]')) return
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return
      if (!(window.getSelection()?.isCollapsed ?? true)) return
      const dir: 1 | -1 = e.key === 'ArrowRight' ? 1 : -1
      const destino = dir === 1 ? siguiente : anterior
      if (!destino) return
      e.preventDefault()
      if (esTactil) deslizarA(dir)
      else setSeleccionadoId(destino.a)
    }
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  })

  if (cargandoCodigo) {
    return <PantallaCargandoCodigo modoOscuro={modoOscuro} />
  }
  if (!codigo) {
    // Antes: "No hay códigos cargados." sin salida. Casi siempre es un corte
    // de red al bajar el JSON (se descarga recién al abrir el código).
    return (
      <div className={`h-full flex items-center justify-center p-8 ${modoOscuro ? 'bg-zinc-900' : 'bg-zinc-50'}`}>
        <div className="max-w-sm text-center" role="alert">
          <i className={`ti ti-wifi-off text-3xl mb-3 inline-block ${modoOscuro ? 'text-zinc-500' : 'text-zinc-400'}`} aria-hidden />
          <p className={`text-base font-semibold mb-1 ${modoOscuro ? 'text-zinc-100' : 'text-zinc-900'}`}>No se pudo abrir este código</p>
          <p className={`text-sm mb-5 ${modoOscuro ? 'text-zinc-400' : 'text-zinc-600'}`}>
            {errorCodigo ? 'Revisa tu conexión a internet e inténtalo de nuevo.' : 'El código no está disponible.'}
          </p>
          <div className="flex justify-center gap-2">
            {errorCodigo && (
              <button
                onClick={() => {
                  // con la red caída el intento falla al instante y la pantalla no cambiaba: se ve que lo intentó
                  setReintentando(true)
                  window.setTimeout(() => setReintentando(false), 1200)
                  reintentar()
                }}
                disabled={reintentando}
                className="boton boton-primario px-4"
              >
                {reintentando ? 'Reintentando…' : 'Reintentar'}
              </button>
            )}
            <button
              onClick={onCambiarCodigo}
              className="boton boton-borde px-4"
            >
              Elegir otro código
            </button>
          </div>
        </div>
      </div>
    )
  }

  const claseTarjeta = `max-w-3xl mx-3 sm:mx-auto my-4 sm:my-8 rounded-panel p-5 sm:p-10 ${
    modoOscuro ? 'bg-zinc-800/40 border border-zinc-800' : 'bg-white shadow-tarjeta border border-zinc-200/60'
  }`
  const tarjetaVecina = (a: Articulo, posicion: number) => (
    <article className={claseTarjeta}>
      <div className="flex items-center justify-between gap-3 mb-6">
        <h1
          className={`font-serif font-bold whitespace-nowrap ${modoOscuro ? 'text-white' : 'text-zinc-900'}`}
          style={{ fontSize: Math.round(tamanoCodigo * 1.75) }}
        >
          <span style={{ color: 'var(--accent-texto)' }}>{a.a}</span>
        </h1>
        {/* mismas piezas que la cabecera real (solo de adorno): al llegar el artículo no «aparece» el botón ⋯ */}
        <div className="flex items-center justify-end gap-2 min-w-0">
          <span className={`text-xs ${modoOscuro ? 'text-zinc-500' : 'text-zinc-400'}`}>
            {posicion} de {arts.length}
          </span>
          <div className="flex items-center gap-1" aria-hidden="true">
            {!vecinoEstrecho && (
              <span className="boton boton-fantasma boton-chico">
                <i className="ti ti-bookmark text-sm" />
                <span className="hidden sm:inline">Guardar</span>
              </span>
            )}
            <span className="boton boton-fantasma boton-chico boton-icono">
              <i className="ti ti-dots text-lg" />
            </span>
          </div>
        </div>
      </div>
      <ArticuloTexto texto={transformarTexto(a.t)} modoOscuro={modoOscuro} codigo={tipoActivo} articulo={a.a} />
    </article>
  )

  const tarjetaActual = seleccionado ? (
        <motion.article
          key={seleccionado.a}
          ref={refTarjeta}
          data-articulo={seleccionado.a}
          {...(esTactil
            ? { initial: false as const }
            : {
                initial: direccionNav ? { opacity: 0, x: direccionNav * 36 } : { opacity: 0, y: 12 },
                animate: { opacity: 1, x: 0, y: 0 },
                exit: { opacity: 0 },
                transition: { duration: 0.25 },
              })}
          className={`max-w-3xl mx-3 sm:mx-auto my-4 sm:my-8 rounded-panel p-5 sm:p-10 select-text ${
            modoOscuro ? 'bg-zinc-800/40 border border-zinc-800' : 'bg-white shadow-tarjeta border border-zinc-200/60'
          }`}
        >
          <div className="flex items-center justify-between gap-3 mb-6">
            <h1
              className={`font-serif font-bold whitespace-nowrap ${modoOscuro ? 'text-white' : 'text-zinc-900'}`}
              style={{ fontSize: Math.round(tamanoCodigo * 1.75) }}
            >
              <span style={{ color: 'var(--accent-texto)' }}>{seleccionado.a}</span>
            </h1>
            <div className="flex items-center justify-end gap-2 min-w-0">
              <span className={`text-xs ${modoOscuro ? 'text-zinc-500' : 'text-zinc-400'}`}>
                {indiceActual + 1} de {arts.length}
              </span>
              <AccionesArticulo
                codigo={tipoActivo}
                articulo={seleccionado.a}
                modoOscuro={modoOscuro}
                onImprimir={() => imprimir('articulo')}
                onComparar={() => setComparando(true)}
                onRecitar={() => setRecitando(true)}
                onCopiar={copiarConCita}
              />
            </div>
          </div>
          <ArticuloTexto
            texto={transformarTexto(seleccionado.t)}
            modoOscuro={modoOscuro}
            codigo={tipoActivo}
            articulo={seleccionado.a}
          />
          <CitadoPor codigo={tipoActivo} articulo={seleccionado.a} modoOscuro={modoOscuro} />
          <VinculosArticulo codigo={tipoActivo} articulo={seleccionado.a} modoOscuro={modoOscuro} />
          <NotaArticulo key={`${tipoActivo}:${seleccionado.a}`} codigo={tipoActivo} articulo={seleccionado.a} modoOscuro={modoOscuro} />
          {comparando && <CompararArticulos codigo={tipoActivo} articulo={seleccionado.a} onCerrar={() => setComparando(false)} />}
          {recitando && <RecitarMemoria titulo={`${seleccionado.a}`} texto={seleccionado.t} onCerrar={() => setRecitando(false)} />}
        </motion.article>
  ) : null

  return (
    <div className={`h-full flex flex-col ${modoOscuro ? 'bg-zinc-900' : 'bg-zinc-50'}`}>
      <div
        className={`flex items-center gap-1.5 sm:gap-3 px-3 sm:px-6 pt-4 pb-2 sm:pt-6 sm:pb-3 border-b ${
          modoOscuro ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-200'
        }`}
      >
        <button
          onClick={onCambiarCodigo}
          className="boton boton-fantasma group px-2 max-md:px-1 gap-2 max-md:gap-1 min-w-0 flex-shrink"
          title="Cambiar código"
          aria-label="Cambiar código"
        >
          <span
            className="w-7 h-7 rounded-lg flex items-center justify-center max-md:hidden"
            style={{ background: modoOscuro ? 'color-mix(in srgb, var(--accent-base) 15%, transparent)' : 'color-mix(in srgb, var(--accent-base) 6%, transparent)' }}
          >
            <i className="ti ti-book-2 text-base" style={{ color: 'var(--accent-texto)' }} />
          </span>
          <span className={`md:hidden text-sm font-semibold truncate min-w-[9ch] max-w-[11rem] ${modoOscuro ? 'text-white' : 'text-zinc-900'}`}>
            {nombreCortoMetadata(tipoActivo)}
          </span>
          <div className="hidden md:block text-left">
            <p className={`text-sm font-semibold leading-tight ${modoOscuro ? 'text-white' : 'text-zinc-900'}`}>
              {codigo.codigo}
            </p>
            <p className={`text-[11px] leading-tight ${modoOscuro ? 'text-zinc-500' : 'text-zinc-500'}`}>
              {codigo.total_articulos} arts.
              {codigo.total_transitorios ? ` · ${codigo.total_transitorios} trans.` : ''}
            </p>
          </div>
          <i
            className={`ti ti-chevron-down text-xs opacity-0 max-md:opacity-60 group-hover:opacity-60 transition-opacity ${
              modoOscuro ? 'text-zinc-400' : 'text-zinc-500'
            }`}
          />
        </button>

        <FichaCodigo tipo={tipoActivo} modoOscuro={modoOscuro} />

        <div className="flex-1" />

        <button
          onClick={() => {
            registrarUso('explorador.indice')
            setIndiceAbierto(true)
          }}
          aria-label="Índice del código"
          className="boton boton-suave max-sm:boton-icono"
        >
          <i className="ti ti-list-tree text-base" />
          <span className="hidden sm:inline">Índice</span>
        </button>

        <button
          onClick={() => {
            registrarUso('explorador.lectura')
            setModoLecturaAbierto(true)
          }}
          title="Modo lectura: pantalla completa, letra ajustable y lectura en voz alta"
          aria-label="Modo lectura"
          className="boton boton-suave max-md:boton-icono"
        >
          <i className="ti ti-book text-base" />
          <span className="hidden md:inline">Modo lectura</span>
        </button>

        <button
          onClick={() => {
            registrarUso('explorador.buscar')
            setBusquedaAbierta(true)
          }}
          aria-label="Buscar o ir a un artículo (Ctrl+K)"
          title="Buscar o ir a un artículo"
          className="boton boton-suave max-xl:boton-icono font-normal xl:min-w-[220px]"
        >
          <i className="ti ti-search text-base" />
          <span className="hidden xl:inline flex-1 text-left">Buscar o ir a artículo…</span>
          <kbd
            className={`solo-teclado hidden xl:inline text-[10px] px-1.5 py-0.5 rounded font-mono ${
              modoOscuro ? 'bg-zinc-900 text-zinc-500' : 'bg-white text-zinc-400 border border-zinc-200'
            }`}
          >
            Ctrl+K
          </kbd>
        </button>

        <MenuMas
          modoOscuro={modoOscuro}
          modernizable={necesitaModernizacion(tipoActivo)}
          modernizado={modernizarLenguaje}
          onModernizar={toggleModernizar}
          onImprimirCodigo={() => {
            flushSync(() => setImprimiendoCodigo(true))
            window.print()
          }}
          tamano={tamanoCodigo}
          onTamano={(d) => ajustarTamano({ tamanoCodigo: sumarTamanoCodigo(tamanoCodigo, d) })}
        />
      </div>

      {imprimiendoCodigo && (
        <VistaImprimibleCodigo codigo={codigo} tipo={tipoActivo} transformarTexto={transformarTexto} />
      )}
      {seleccionado && (
        <VistaImprimibleArticulo
          tipo={tipoActivo}
          articulo={seleccionado}
          texto={transformarTexto(seleccionado.t)}
          rutaSeccion={[seleccionado.libro, seleccionado.titulo, seleccionado.capitulo].filter(Boolean).join(' · ')}
        />
      )}

      {/* Ruta dentro del código + posición: una sola franja (el progreso es su borde inferior).
          El nombre del código ya está arriba, no se repite. */}
      <div className={`relative flex-shrink-0 border-b ${modoOscuro ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-200'}`}>
        {seleccionado && (
          <div className={`px-4 sm:px-6 py-2 text-xs flex items-center gap-1.5 overflow-x-auto ${modoOscuro ? 'text-zinc-400' : 'text-zinc-500'}`}>
            {[
              seleccionado.libro && `Libro ${seleccionado.libro}`,
              seleccionado.titulo && `Título ${seleccionado.titulo}`,
              seleccionado.capitulo && `Cap. ${seleccionado.capitulo}`,
              seleccionado.parrafo && `Párrafo ${seleccionado.parrafo}`,
            ]
              .filter((x): x is string => !!x)
              .map((parte) => (
                <span key={parte} className="inline-flex items-center gap-1.5 min-w-0">
                  <span className="truncate max-w-[16rem] max-sm:max-w-[10rem]" title={parte}>{parte}</span>
                  <Sep />
                </span>
              ))}
            <span className="font-semibold whitespace-nowrap" style={{ color: 'var(--accent-texto)' }}>
              {seleccionado.a}
            </span>
          </div>
        )}
        {/* Posición dentro del código (C1): con 2.566 artículos, "12 de 2566" solo no da idea de cuánto falta */}
        <div
          className={`h-[3px] ${modoOscuro ? 'bg-zinc-800' : 'bg-zinc-100'} ${seleccionado ? 'absolute left-0 right-0 bottom-0' : ''}`}
          role="progressbar"
          aria-label="Posición en el código"
          aria-valuemin={1}
          aria-valuemax={arts.length}
          aria-valuenow={indiceActual + 1}
          title={`Artículo ${indiceActual + 1} de ${arts.length}`}
        >
          <div
            className="h-full transition-[width] duration-200 ease-out"
            style={{ width: `${arts.length > 1 ? ((indiceActual + 1) / arts.length) * 100 : 100}%`, background: VERDE }}
          />
        </div>
      </div>

      <PistaGesto id="deslizar-articulo" activa={esTactil} texto="Desliza el artículo hacia los lados para pasar al anterior o al siguiente" />
      {esTactil ? (
        <div
          ref={refArticulo}
          className="flex-1 overflow-y-auto overflow-x-hidden"
          // al llevar el tirador de la selección hasta el borde, el navegador desplaza el contenido hacia el costado
          onScroll={(e) => { if (e.currentTarget.scrollLeft !== 0) e.currentTarget.scrollLeft = 0 }}
        >
          <motion.div
            ref={refPista}
            className="relative flow-root min-h-full"
            style={{ x: desplazamientoX, willChange: arrastrando ? 'transform' : undefined }}
            drag={haySeleccion || pulsacionLarga ? false : 'x'}
            dragDirectionLock
            dragMomentum={false}
            onPointerMove={moverPulsacion}
            onPointerDown={(e) => {
              iniciarPulsacion(e)
            }}
            onDirectionLock={(eje) => {
              // los vecinos ya están montados (en reposo, sin alto): se muestran solo cuando el gesto es de verdad horizontal,
              // no al apoyar el dedo para hacer scroll vertical
              if (eje !== 'x' || cambiandoArticulo.current || haySeleccionRef.current || pulsandoLargo.current) return
              setTopVecinos(refArticulo.current?.scrollTop ?? 0)
              setArrastrando(true)
            }}
            onPointerUp={() => {
              terminarPulsacion()
              if (!cambiandoArticulo.current && Math.abs(desplazamientoX.get()) < 1) setArrastrando(false)
            }}
            onPointerCancel={() => {
              terminarPulsacion()
              if (!cambiandoArticulo.current && Math.abs(desplazamientoX.get()) < 1) setArrastrando(false)
            }}
            onDrag={() => {
              // el arrastre ya había empezado cuando se detectó la pulsación larga: el artículo no se mueve
              if (pulsandoLargo.current || haySeleccionRef.current) return desplazamientoX.set(0)
              // sin vecino en ese lado el artículo solo cede un poco
              const dx = desplazamientoX.get()
              if ((dx > 0 && !anterior) || (dx < 0 && !siguiente)) desplazamientoX.set(dx * 0.3)
            }}
            onDragEnd={(_, info) => {
              if (pulsandoLargo.current || haySeleccionRef.current || Math.abs(desplazamientoX.get()) < 1) {
                desplazamientoX.set(0)
                setArrastrando(false)
                return
              }
              soltarArrastre(info.offset.x, info.velocity.x)
            }}
          >
            {(arrastrando || vecinosListos) && anterior && (
              <div aria-hidden="true" inert className="absolute left-0 w-full" style={{ top: arrastrando ? topVecinos : 0, transform: 'translateX(-100%)', ...(arrastrando ? {} : { height: 0, overflow: 'hidden' }) }}>
                {tarjetaVecina(anterior, indiceActual)}
              </div>
            )}
            {tarjetaActual}
            {(arrastrando || vecinosListos) && siguiente && (
              <div aria-hidden="true" inert className="absolute left-0 w-full" style={{ top: arrastrando ? topVecinos : 0, transform: 'translateX(100%)', ...(arrastrando ? {} : { height: 0, overflow: 'hidden' }) }}>
                {tarjetaVecina(siguiente, indiceActual + 2)}
              </div>
            )}
          </motion.div>
        </div>
      ) : (
        <div ref={refArticulo} className="flex-1 overflow-y-auto">
          {tarjetaActual && <AnimatePresence mode="wait">{tarjetaActual}</AnimatePresence>}
        </div>
      )}

      <div
        className={`border-t px-2 sm:px-4 py-2 sm:py-3 ${
          modoOscuro ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-200'
        }`}
      >
        <div className="max-w-5xl mx-auto flex items-center gap-2">
          <NavBtn
            disabled={!anterior}
            label="Anterior"
            sub={anterior?.a}
            onClick={() => (esTactil ? deslizarA(-1) : anterior && setSeleccionadoId(anterior.a))}
            icono="ti-chevron-left"
            modoOscuro={modoOscuro}
            align="left"
          />

          {/* los artículos vecinos solo en pantallas grandes: en tablet bastan Anterior y Siguiente */}
          <div className="flex sm:hidden xl:flex flex-1 min-w-0">
            <Carrusel
              arts={cercanos}
              actualId={seleccionado?.a}
              onSelect={(a) => setSeleccionadoId(a)}
            />
          </div>
          <div className="hidden sm:block xl:hidden flex-1" aria-hidden="true" />

          <NavBtn
            disabled={!siguiente}
            label="Siguiente"
            sub={siguiente?.a}
            onClick={() => (esTactil ? deslizarA(1) : siguiente && setSeleccionadoId(siguiente.a))}
            icono="ti-chevron-right"
            modoOscuro={modoOscuro}
            align="right"
          />
        </div>
      </div>

      <ModalIndice
        abierto={indiceAbierto}
        onCerrar={() => setIndiceAbierto(false)}
        arts={arts}
        actualId={seleccionado?.a}
        onSelect={(a) => {
          setSeleccionadoId(a)
          setIndiceAbierto(false)
        }}
        modoOscuro={modoOscuro}
        onAbrirEsquema={() => {
          setIndiceAbierto(false)
          setEsquemaAbierto(true)
        }}
      />

      <EsquemaCodigo
        abierto={esquemaAbierto}
        onCerrar={() => setEsquemaAbierto(false)}
        codigo={codigo}
        modoOscuro={modoOscuro}
        onSeleccionarArticulo={(a) => setSeleccionadoId(a)}
        onCrearColeccion={(tituloSugerido, articulosSeccion) => {
          if (!codigo) return
          const id = crearColeccion(tituloSugerido)
          for (const art of articulosSeccion) {
            agregarArticuloAColeccion(id, { codigo: codigo.tipo, articulo: art.a })
          }
          setColeccionActiva(id)
          setVistaActiva('colecciones')
        }}
      />

      <ModalBusqueda
        abierto={busquedaAbierta}
        onCerrar={() => setBusquedaAbierta(false)}
        arts={arts}
        busqueda={busqueda}
        setBusqueda={setBusqueda}
        onSelect={(a) => {
          // buscó texto (no un número): marcar dónde aparece
          const textoBuscado = busqueda
          // La ventana se cierra en el acto; el cambio de artículo (que re-renderiza una
          // tarjeta pesada) espera a que termine de salir, para que no se vea colgada.
          setBusquedaAbierta(false)
          window.setTimeout(() => {
            setResaltado(textoBuscado.trim() && !consultaComoId(textoBuscado) ? { articulo: a, texto: textoBuscado } : null)
            setSeleccionadoId(a)
          }, 80)
          // se limpia después de la salida: si no, durante el fundido se veía "Sin resultados"
          window.setTimeout(() => setBusqueda(''), 300)
        }}
        modoOscuro={modoOscuro}
      />

      <ModoLecturaOverlay
        abierto={modoLecturaAbierto}
        onCerrar={() => setModoLecturaAbierto(false)}
        codigo={codigo}
        tipoActivo={tipoActivo}
        seleccionado={seleccionado}
        anterior={anterior}
        siguiente={siguiente}
        onNavegar={(a) => setSeleccionadoId(a)}
        transformarTexto={transformarTexto}
        posicionActual={indiceActual + 1}
        totalArticulos={arts.length}
      />
    </div>
  )
}

/** «Guardar» junto al artículo: lo agrega o lo quita de una colección, o crea una nueva.
 *  Antes el único camino era al revés (Colecciones → Agregar artículo) y no se descubría. */
/** Acciones de la ficha de un artículo. Un botón «⋯» abre un menú flotante (no empuja ni agranda la ficha).
 *  En pantallas anchas «Guardar» queda a la vista; en móvil y iPad vertical todo va dentro del menú. */
function AccionesArticulo({
  codigo,
  articulo,
  modoOscuro,
  onImprimir,
  onComparar,
  onRecitar,
  onCopiar,
}: {
  codigo: CodigoTipo
  articulo: string
  modoOscuro: boolean
  onImprimir: () => void
  onComparar: () => void
  onRecitar: () => void
  onCopiar: () => void
}) {
  const estrecho = useEsMovil()
  const [abierto, setAbierto] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!abierto) return
    const fuera = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setAbierto(false)
    }
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && setAbierto(false)
    document.addEventListener('pointerdown', fuera)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('pointerdown', fuera)
      document.removeEventListener('keydown', tecla)
    }
  }, [abierto])
  const item = `sin-neu w-full flex items-center gap-3 px-3 min-h-[48px] text-left text-sm font-semibold rounded-xl ${modoOscuro ? 'hover:bg-zinc-800 text-zinc-100' : 'hover:bg-zinc-100 text-zinc-800'}`
  const accion = (fn: () => void) => () => {
    setAbierto(false)
    fn()
  }
  return (
    <div className="flex items-center gap-1">
      {!estrecho && <GuardarEnColeccion codigo={codigo} articulo={articulo} modoOscuro={modoOscuro} />}
      <div className="relative" ref={ref}>
        <button
          onClick={() => setAbierto((v) => !v)}
          aria-label={`Acciones de ${articulo}`}
          aria-expanded={abierto}
          aria-haspopup="menu"
          title="Más acciones: comparar, recitar, copiar, guardar…"
          className="boton boton-fantasma boton-chico boton-icono"
        >
          <i className="ti ti-dots text-lg" aria-hidden />
        </button>
        {abierto && (
          <div
            role="menu"
            className={`absolute right-0 top-full mt-2 w-64 p-1.5 rounded-2xl shadow-flotante border z-30 ${modoOscuro ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-200'}`}
          >
            {estrecho && <GuardarEnColeccion codigo={codigo} articulo={articulo} modoOscuro={modoOscuro} enMenu />}
            <button role="menuitem" className={item} onClick={accion(onComparar)} title="Comparar este artículo con otro, lado a lado y con las diferencias marcadas">
              <i className="ti ti-columns text-lg" aria-hidden />
              <span className="flex-1">Comparar con otro</span>
            </button>
            <button role="menuitem" className={item} onClick={accion(onRecitar)} title="Escribes lo que recuerdas y la app marca lo que faltó">
              <i className="ti ti-brain text-lg" aria-hidden />
              <span className="flex-1">Recitar de memoria</span>
            </button>
            <button role="menuitem" className={item} onClick={accion(onCopiar)} title="Copia el texto con la cita y la fuente">
              <i className="ti ti-copy text-lg" aria-hidden />
              <span className="flex-1">Copiar con cita</span>
            </button>
            <button role="menuitem" className={`${item} max-sm:hidden`} onClick={accion(onImprimir)} title="Imprimir o guardar como PDF solo este artículo">
              <i className="ti ti-printer text-lg" aria-hidden />
              <span className="flex-1">Imprimir / PDF</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function GuardarEnColeccion({ codigo, articulo, modoOscuro, enMenu = false }: { codigo: CodigoTipo; articulo: string; modoOscuro: boolean; enMenu?: boolean }) {
  const colecciones = useStore((s) => s.colecciones)
  const agregar = useStore((s) => s.agregarArticuloAColeccion)
  const quitar = useStore((s) => s.quitarArticuloDeColeccion)
  const crear = useStore((s) => s.crearColeccion)
  const [abierto, setAbierto] = useState(false)
  const [nueva, setNueva] = useState('')
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!abierto) return
    const fuera = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setAbierto(false)
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAbierto(false)
    }
    document.addEventListener('pointerdown', fuera)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('pointerdown', fuera)
      document.removeEventListener('keydown', tecla)
    }
  }, [abierto])

  const estaEn = (c: (typeof colecciones)[number]) => c.articulos.some((a) => a.codigo === codigo && a.articulo === articulo)
  const guardadoEn = colecciones.filter(estaEn).length

  const alternar = (c: (typeof colecciones)[number]) => {
    if (estaEn(c)) {
      quitar(c.id, { codigo, articulo })
      avisar.info(`${articulo} quitado de «${c.titulo}»`)
    } else {
      agregar(c.id, { codigo, articulo })
      registrarUso('explorador.guardar')
      avisar.exito(`${articulo} guardado en «${c.titulo}»`)
    }
  }

  const crearYGuardar = (e: React.FormEvent) => {
    e.preventDefault()
    const titulo = nueva.trim()
    if (!titulo) return
    const id = crear(titulo)
    agregar(id, { codigo, articulo })
    avisar.exito(`${articulo} guardado en «${titulo}»`)
    setNueva('')
    setAbierto(false)
  }

  return (
    <div ref={ref} className={enMenu ? '' : 'relative'}>
      <button
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        aria-haspopup="true"
        title="Guardar este artículo en una colección"
        aria-label={`Guardar ${articulo} en una colección`}
        className={
          enMenu
            ? `sin-neu w-full flex items-center gap-3 px-3 min-h-[48px] text-left text-sm font-semibold rounded-xl ${modoOscuro ? 'hover:bg-zinc-800 text-zinc-100' : 'hover:bg-zinc-100 text-zinc-800'}`
            : 'boton boton-fantasma boton-chico max-sm:boton-icono'
        }
      >
        <i className={`ti ti-bookmark ${enMenu ? 'text-lg' : 'text-sm'}`} style={guardadoEn > 0 ? { color: 'var(--accent-texto)' } : undefined} aria-hidden />
        <span className={enMenu ? 'flex-1' : 'hidden sm:inline'}>{enMenu ? (guardadoEn > 0 ? 'Guardado en colección' : 'Guardar en colección') : guardadoEn > 0 ? 'Guardado' : 'Guardar'}</span>
      </button>
      {abierto && (
        <div
          role="group"
          aria-label="Colecciones"
          className={
            enMenu
              ? 'mt-1 mb-1 p-2'
              : `absolute right-0 top-full mt-1 z-30 w-64 rounded-xl border p-2 shadow-xl ${modoOscuro ? 'bg-zinc-900 border-zinc-700' : 'bg-white border-zinc-200'}`
          }
        >
          {colecciones.length > 0 && (
            <ul className="max-h-48 overflow-y-auto mb-2">
              {colecciones.map((c) => (
                <li key={c.id}>
                  <button
                    onClick={() => alternar(c)}
                    aria-pressed={estaEn(c)}
                    className={`w-full flex items-center gap-2 px-2 min-h-[44px] rounded-lg text-sm text-left ${
                      modoOscuro ? 'hover:bg-zinc-800 text-zinc-100' : 'hover:bg-zinc-100 text-zinc-900'
                    }`}
                  >
                    <i className={`ti ${estaEn(c) ? 'ti-square-check' : 'ti-square'} text-base`} style={estaEn(c) ? { color: 'var(--accent-texto)' } : undefined} aria-hidden />
                    <span className="truncate">{c.titulo}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={crearYGuardar} className="flex gap-1">
            <input
              value={nueva}
              onChange={(e) => setNueva(e.target.value)}
              aria-label="Nombre de la colección nueva"
              placeholder="Nueva colección…"
              maxLength={80}
              className={`flex-1 min-w-0 h-control px-2 rounded-control border text-sm ${
                modoOscuro ? 'bg-zinc-800 border-zinc-700 text-zinc-100' : 'bg-white border-zinc-300 text-zinc-900'
              }`}
            />
            <button type="submit" disabled={!nueva.trim()} className="boton boton-primario boton-chico">
              Crear
            </button>
          </form>
        </div>
      )}
    </div>
  )
}

/** Vista imprimible de un código completo (botón "Exportar a PDF" ->
 * window.print() -> el usuario elige "Guardar como PDF"). Se monta vía
 * createPortal directo en document.body y solo se hace visible bajo
 * @media print (ver .imprimir-codigo en index.css) — mismo patrón que
 * VistaImprimibleColeccion en ColeccionesView.tsx.
 *
 * A diferencia de esa, acá respeta la jerarquía real del código
 * (Libro → Título → Capítulo → Párrafo, ver services/esquema.ts) en vez de
 * una lista plana: es lo que hace que un código con estructura (la
 * Constitución, el Código Civil...) se lea como el índice impreso de
 * verdad, con sus encabezados de sección, no como 400 artículos sueltos
 * uno atrás de otro. Un código SIN esa jerarquía (el Auto Acordado, que es
 * solo una lista de numerales sin Libro/Título/Capítulo) hace que
 * construirEsquema() devuelva un árbol vacío — ahí se cae al listado plano
 * directamente, que es exactamente lo que corresponde en ese caso. */
function VistaImprimibleCodigo({
  codigo,
  tipo,
  transformarTexto,
}: {
  codigo: CodigoData
  tipo: CodigoTipo
  transformarTexto: (t: string) => string
}) {
  const meta = obtenerMetadata(tipo)
  const arbol = useMemo(() => construirEsquema(codigo.articulos), [codigo])
  const hoy = new Date().toLocaleDateString('es-CL', { year: 'numeric', month: 'long', day: 'numeric' })

  return createPortal(
    <div className="imprimir-codigo">
      <style>{`
        @page { margin: 2cm; }
        .imprimir-codigo { color: #111; background: #fff; font-family: Georgia, 'Times New Roman', serif; padding: 24px; }
        .imprimir-codigo h1 { font-size: 20px; margin: 0 0 4px; font-family: inherit; }
        .imprimir-codigo .ic2-meta { font-size: 11px; color: #666; margin-bottom: 4px; }
        .imprimir-codigo .ic2-nota { font-size: 11px; line-height: 1.5; margin: 16px 0 28px; padding: 10px 12px; background: #f5f5f5; border-left: 3px solid #999; }
        .imprimir-codigo .ic2-seccion-1 { font-size: 15px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.04em; border-bottom: 1px solid #333; padding-bottom: 4px; margin-top: 30px; break-after: avoid; }
        .imprimir-codigo .ic2-seccion-2 { font-size: 13px; font-weight: bold; margin-top: 18px; break-after: avoid; }
        .imprimir-codigo .ic2-seccion-3, .imprimir-codigo .ic2-seccion-4 { font-size: 12px; font-weight: bold; font-style: italic; margin-top: 14px; break-after: avoid; }
        .imprimir-codigo .ic2-articulo { break-inside: avoid; margin: 12px 0; }
        .imprimir-codigo .ic2-numero { font-size: 12.5px; font-weight: bold; margin-bottom: 2px; }
        .imprimir-codigo .ic2-texto { font-size: 12px; line-height: 1.55; white-space: pre-wrap; }
      `}</style>
      <h1>{meta?.nombreOficial ?? codigo.codigo}</h1>
      <p className="ic2-meta">
        {meta?.norma ? `${meta.norma} · ` : ''}
        {codigo.articulos.length} artículo{codigo.articulos.length === 1 ? '' : 's'} · impreso el {hoy} · Prima Lex
      </p>
      {meta?.notas && <div className="ic2-nota">{meta.notas}</div>}

      {arbol.length > 0 ? (
        arbol.map((nodo, i) => (
          <NodoImprimible key={i} nodo={nodo} nivel={1} transformarTexto={transformarTexto} />
        ))
      ) : (
        <ArticulosImprimibles articulos={codigo.articulos} transformarTexto={transformarTexto} />
      )}
    </div>,
    document.body
  )
}

function NodoImprimible({
  nodo,
  nivel,
  transformarTexto,
}: {
  nodo: NodoEsquema
  nivel: number
  transformarTexto: (t: string) => string
}) {
  return (
    <div>
      {nodo.clave && <div className={`ic2-seccion-${Math.min(nivel, 4)}`}>{ETIQUETAS_NIVEL[nodo.campo]} {nodo.clave}</div>}
      {nodo.hijos.length > 0 ? (
        nodo.hijos.map((h, i) => (
          <NodoImprimible key={i} nodo={h} nivel={nivel + 1} transformarTexto={transformarTexto} />
        ))
      ) : (
        <ArticulosImprimibles articulos={nodo.articulos} transformarTexto={transformarTexto} />
      )}
    </div>
  )
}

function ArticulosImprimibles({ articulos, transformarTexto }: { articulos: Articulo[]; transformarTexto: (t: string) => string }) {
  return (
    <>
      {articulos.map((a) => (
        <div className="ic2-articulo" key={a.a}>
          <div className="ic2-numero">{a.a}</div>
          <div className="ic2-texto">{transformarTexto(a.t)}</div>
        </div>
      ))}
    </>
  )
}

/** Menú «⋯» de la cabecera: lo que se usa poco (lenguaje moderno, imprimir el código completo). */
function MenuMas({
  modoOscuro, modernizable, modernizado, onModernizar, onImprimirCodigo, tamano, onTamano,
}: {
  modoOscuro: boolean
  modernizable: boolean
  modernizado: boolean
  onModernizar: () => void
  onImprimirCodigo: () => void
  tamano: number
  onTamano: (delta: -1 | 1) => void
}) {
  const [abierto, setAbierto] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!abierto) return
    const fuera = (e: Event) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setAbierto(false)
    }
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && setAbierto(false)
    document.addEventListener('pointerdown', fuera)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('pointerdown', fuera)
      document.removeEventListener('keydown', tecla)
    }
  }, [abierto])
  const destacarPlazos = useAjustes((s) => s.destacarPlazos)
  const item = `sin-neu w-full flex items-center gap-3 px-3 min-h-[48px] text-left text-sm font-semibold rounded-xl ${modoOscuro ? 'hover:bg-zinc-800 text-zinc-100' : 'hover:bg-zinc-100 text-zinc-800'}`
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setAbierto((v) => !v)} aria-label="Más opciones" aria-expanded={abierto} aria-haspopup="menu" className="boton boton-suave boton-icono">
        <i className="ti ti-dots text-lg" aria-hidden="true" />
      </button>
      {abierto && (
        <div role="menu" className={`absolute right-0 top-full mt-2 w-72 p-1.5 rounded-2xl shadow-flotante border z-30 ${modoOscuro ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-200'}`}>
          <div className="flex items-center gap-2 px-3 min-h-[52px]" role="group" aria-label="Tamaño del texto de los artículos">
            <i className="ti ti-typography text-lg" aria-hidden="true" />
            <span className="flex-1 text-sm font-semibold">Tamaño del texto</span>
            <button type="button" onClick={() => onTamano(-1)} disabled={tamano <= TAMANO_CODIGO_MIN} aria-label="Texto más pequeño" className="boton boton-suave boton-icono">
              <span className="text-xs font-bold" aria-hidden="true">A</span>
              <i className="ti ti-minus text-[10px]" aria-hidden="true" />
            </button>
            <span className="w-8 text-center text-xs tabular-nums font-semibold" aria-live="polite">{tamano}</span>
            <button type="button" onClick={() => onTamano(1)} disabled={tamano >= TAMANO_CODIGO_MAX} aria-label="Texto más grande" className="boton boton-suave boton-icono">
              <span className="text-base font-bold" aria-hidden="true">A</span>
              <i className="ti ti-plus text-[10px]" aria-hidden="true" />
            </button>
          </div>
          <div className="h-px mx-2 my-1" style={{ background: 'var(--neu-line)' }} aria-hidden="true" />
          <button role="menuitemcheckbox" aria-checked={destacarPlazos} className={item} onClick={() => { useAjustes.getState().set({ destacarPlazos: !destacarPlazos }); setAbierto(false) }}>
            <i className="ti ti-hourglass-high text-lg" aria-hidden="true" />
            <span className="flex-1">Destacar plazos y penas</span>
            {destacarPlazos && <i className="ti ti-check text-base" style={{ color: 'var(--accent-texto)' }} aria-hidden="true" />}
          </button>
          {modernizable && (
            <button role="menuitemcheckbox" aria-checked={modernizado} className={item} onClick={() => { onModernizar(); setAbierto(false) }}>
              <i className={`ti ${modernizado ? 'ti-language' : 'ti-language-off'} text-lg`} aria-hidden="true" />
              <span className="flex-1">Lenguaje moderno</span>
              {modernizado && <i className="ti ti-check text-base" style={{ color: 'var(--accent-texto)' }} aria-hidden="true" />}
            </button>
          )}
          <button role="menuitem" className={item} onClick={() => { onImprimirCodigo(); setAbierto(false) }}>
            <i className="ti ti-printer text-lg" aria-hidden="true" />
            <span className="flex-1">Imprimir el código completo</span>
          </button>
        </div>
      )}
    </div>
  )
}

function Sep() {
  return <i className="ti ti-chevron-right text-[10px] opacity-50 flex-shrink-0" />
}

function NavBtn({
  disabled,
  label,
  sub,
  onClick,
  icono,
  modoOscuro,
  align,
}: {
  disabled: boolean
  label: string
  sub?: string
  onClick: () => void
  icono: string
  modoOscuro: boolean
  align: 'left' | 'right'
}) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      aria-label={`${label}${sub ? `: ${sub}` : ''}`}
      className={`boton boton-fantasma gap-2 px-2 sm:px-3 min-h-[44px] ${modoOscuro ? 'text-zinc-300' : 'text-zinc-700'}`}
    >
      {align === 'left' && <i className={`ti ${icono} text-lg`} />}
      <div className={align === 'right' ? 'text-right' : 'text-left'}>
        <p className={`text-[10px] uppercase tracking-wider font-semibold ${modoOscuro ? 'text-zinc-500' : 'text-zinc-400'}`}>
          {label}
        </p>
        <p className="tabular-nums text-xs font-semibold">{sub ?? '—'}</p>
      </div>
      {align === 'right' && <i className={`ti ${icono} text-lg`} />}
    </button>
  )
}

function Carrusel({
  arts,
  actualId,
  onSelect,
}: {
  arts: Articulo[]
  actualId?: string
  onSelect: (a: string) => void
}) {
  return (
    <div className="flex-1 flex items-center gap-1 overflow-x-auto justify-center min-w-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {arts.map((a) => {
        const activo = a.a === actualId
        return (
          <button
            key={a.a}
            onClick={() => onSelect(a.a)}
            // en móvil solo el artículo actual: los vecinos ya están en Anterior/Siguiente
            aria-current={activo ? 'true' : undefined}
            className={`boton boton-chico tabular-nums ${activo ? 'boton-primario font-semibold' : 'boton-fantasma max-sm:hidden'}`}
            title={primerasPalabras(a.t, 10)}
          >
            {a.a}
          </button>
        )
      })}
    </div>
  )
}

function ModalIndice({
  abierto,
  onCerrar,
  arts,
  actualId,
  onSelect,
  modoOscuro,
  onAbrirEsquema,
}: {
  abierto: boolean
  onCerrar: () => void
  arts: Articulo[]
  actualId?: string
  onSelect: (a: string) => void
  modoOscuro: boolean
  onAbrirEsquema: () => void
}) {
  const arbol = useMemo(() => construirArbol(arts), [arts])

  return (
    <AnimatePresence>
      {abierto && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/40"
            onClick={onCerrar}
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.25 }}
            className={`fixed right-0 top-0 bottom-0 z-50 w-[360px] max-w-[92vw] flex flex-col shadow-2xl rounded-l-[28px] overflow-hidden ${
              modoOscuro ? 'bg-zinc-900' : 'bg-white'
            }`}
          >
            <div className={`px-5 py-4 border-b flex items-center justify-between ${modoOscuro ? 'border-zinc-800' : 'border-zinc-200'}`}>
              <div>
                <h2 className={`text-base font-semibold ${modoOscuro ? 'text-white' : 'text-zinc-900'}`}>
                  Índice del código
                </h2>
                <p className={`text-xs ${modoOscuro ? 'text-zinc-500' : 'text-zinc-500'}`}>
                  Navega por libros, títulos y capítulos
                </p>
              </div>
              <button
                onClick={onCerrar}
                aria-label="Cerrar índice"
                className="boton boton-fantasma boton-chico boton-icono"
              >
                <i className="ti ti-x text-lg" />
              </button>
            </div>

            <div className={`px-3 pt-3 border-b pb-3 ${modoOscuro ? 'border-zinc-800' : 'border-zinc-200'}`}>
              <button
                onClick={onAbrirEsquema}
                className="boton boton-primario w-full justify-start gap-2.5"
              >
                <i className="ti ti-sitemap text-base" />
                <span className="flex-1 text-left">Ver esquema de estudio</span>
                <i className="ti ti-chevron-right text-sm opacity-70" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              <ArbolIndice
                arbol={arbol}
                actualId={actualId}
                onSelect={onSelect}
                modoOscuro={modoOscuro}
              />
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}

interface NodoArbol {
  libro: string | null
  titulos: Map<string | null, Map<string | null, Articulo[]>>
  total: number
}

function construirArbol(arts: Articulo[]): NodoArbol[] {
  const libros: Map<string | null, NodoArbol> = new Map()
  for (const a of arts) {
    const libroKey = a.libro ?? null
    if (!libros.has(libroKey)) libros.set(libroKey, { libro: libroKey, titulos: new Map(), total: 0 })
    const nodo = libros.get(libroKey)!
    nodo.total++
    const tituloKey = a.titulo ?? null
    if (!nodo.titulos.has(tituloKey)) nodo.titulos.set(tituloKey, new Map())
    const titulos = nodo.titulos.get(tituloKey)!
    const capituloKey = a.capitulo ?? null
    if (!titulos.has(capituloKey)) titulos.set(capituloKey, [])
    titulos.get(capituloKey)!.push(a)
  }
  return [...libros.values()]
}

function ArbolIndice({
  arbol,
  actualId,
  onSelect,
  modoOscuro,
}: {
  arbol: NodoArbol[]
  actualId?: string
  onSelect: (a: string) => void
  modoOscuro: boolean
}) {
  return (
    <div className="space-y-3">
      {arbol.map((libro) => (
        <NodoLibro key={libro.libro ?? '_'} libro={libro} actualId={actualId} onSelect={onSelect} modoOscuro={modoOscuro} />
      ))}
    </div>
  )
}

function NodoLibro({
  libro,
  actualId,
  onSelect,
  modoOscuro,
}: {
  libro: NodoArbol
  actualId?: string
  onSelect: (a: string) => void
  modoOscuro: boolean
}) {
  const contieneActual = useMemo(() => {
    for (const titulos of libro.titulos.values())
      for (const arts of titulos.values())
        if (arts.some((a) => a.a === actualId)) return true
    return false
  }, [libro, actualId])

  const [abierto, setAbierto] = useState(contieneActual)
  useEffect(() => {
    if (contieneActual) setAbierto(true)
  }, [contieneActual])

  return (
    <div>
      <button
        onClick={() => setAbierto(!abierto)}
        className={`w-full text-left px-2.5 py-1.5 rounded flex items-center gap-2 text-sm transition-colors ${
          modoOscuro ? 'hover:bg-zinc-800 text-zinc-200' : 'hover:bg-zinc-100 text-zinc-800'
        }`}
      >
        <i className={`ti ti-chevron-right text-xs transition-transform ${abierto ? 'rotate-90' : ''}`} />
        <i className="ti ti-book text-sm" />
        <span className="flex-1 truncate font-medium">{libro.libro ?? 'General'}</span>
        <span className={`text-[10px] ${modoOscuro ? 'text-zinc-500' : 'text-zinc-400'}`}>{libro.total}</span>
      </button>
      {abierto && (
        <div className="ml-3 mt-0.5 space-y-0.5 border-l pl-2.5" style={{ borderColor: modoOscuro ? '#27272a' : '#e4e4e7' }}>
          {[...libro.titulos.entries()].map(([tituloKey, capitulos]) => (
            <NodoTitulo
              key={tituloKey ?? '_'}
              tituloKey={tituloKey}
              capitulos={capitulos}
              actualId={actualId}
              onSelect={onSelect}
              modoOscuro={modoOscuro}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function NodoTitulo({
  tituloKey,
  capitulos,
  actualId,
  onSelect,
  modoOscuro,
}: {
  tituloKey: string | null
  capitulos: Map<string | null, Articulo[]>
  actualId?: string
  onSelect: (a: string) => void
  modoOscuro: boolean
}) {
  const contieneActual = useMemo(() => {
    for (const arts of capitulos.values()) if (arts.some((a) => a.a === actualId)) return true
    return false
  }, [capitulos, actualId])

  const [abierto, setAbierto] = useState(contieneActual)
  useEffect(() => {
    if (contieneActual) setAbierto(true)
  }, [contieneActual])

  const total = [...capitulos.values()].reduce((s, a) => s + a.length, 0)

  return (
    <div>
      <button
        onClick={() => setAbierto(!abierto)}
        className={`w-full text-left px-2 py-1 rounded flex items-center gap-2 text-xs transition-colors ${
          modoOscuro ? 'hover:bg-zinc-800 text-zinc-300' : 'hover:bg-zinc-100 text-zinc-700'
        }`}
      >
        <i className={`ti ti-chevron-right text-[10px] transition-transform ${abierto ? 'rotate-90' : ''}`} />
        <span className="flex-1 truncate">{tituloKey ?? '(General)'}</span>
        <span className={`text-[10px] ${modoOscuro ? 'text-zinc-500' : 'text-zinc-400'}`}>{total}</span>
      </button>
      {abierto && (
        <div className="ml-3 space-y-0.5">
          {[...capitulos.entries()].map(([capituloKey, arts]) => (
            <NodoCapitulo
              key={capituloKey ?? '_'}
              capituloKey={capituloKey}
              arts={arts}
              actualId={actualId}
              onSelect={onSelect}
              modoOscuro={modoOscuro}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function NodoCapitulo({
  capituloKey,
  arts,
  actualId,
  onSelect,
  modoOscuro,
}: {
  capituloKey: string | null
  arts: Articulo[]
  actualId?: string
  onSelect: (a: string) => void
  modoOscuro: boolean
}) {
  const contieneActual = arts.some((a) => a.a === actualId)
  const [abierto, setAbierto] = useState(contieneActual)
  useEffect(() => {
    if (contieneActual) setAbierto(true)
  }, [contieneActual])

  const titulo = capituloKey ?? null
  const conTitulo = titulo !== null

  return (
    <div>
      {conTitulo && (
        <button
          onClick={() => setAbierto(!abierto)}
          className={`w-full text-left px-2 py-1 rounded flex items-center gap-2 text-[11px] transition-colors ${
            modoOscuro ? 'hover:bg-zinc-800 text-zinc-400' : 'hover:bg-zinc-100 text-zinc-600'
          }`}
        >
          <i className={`ti ti-chevron-right text-[10px] transition-transform ${abierto ? 'rotate-90' : ''}`} />
          <span className="flex-1 truncate">{titulo}</span>
          <span className={`text-[10px] ${modoOscuro ? 'text-zinc-500' : 'text-zinc-400'}`}>{arts.length}</span>
        </button>
      )}
      {(abierto || !conTitulo) && (
        <div className={conTitulo ? 'ml-3' : ''}>
          {arts.map((a) => {
            const activo = a.a === actualId
            return (
              <button
                key={a.a}
                onClick={() => onSelect(a.a)}
                className={`w-full text-left px-2 py-1 rounded text-[11px] tabular-nums transition-colors truncate ${
                  activo
                    ? 'font-semibold text-white'
                    : modoOscuro
                    ? 'text-zinc-400 hover:bg-zinc-800'
                    : 'text-zinc-600 hover:bg-zinc-100'
                }`}
                style={activo ? { background: 'var(--tinta-boton)', color: 'var(--tinta-boton-texto)' } : undefined}
              >
                {a.a}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function ModalBusqueda({
  abierto,
  onCerrar,
  arts,
  busqueda,
  setBusqueda,
  onSelect,
  modoOscuro,
}: {
  abierto: boolean
  onCerrar: () => void
  arts: Articulo[]
  busqueda: string
  setBusqueda: (s: string) => void
  onSelect: (a: string) => void
  modoOscuro: boolean
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [indiceActivo, setIndiceActivo] = useState(0)

  // C7: ids tolerantes ("183a", "183-A", "4 bis") y texto sin tildes
  // el valor diferido deja escribir sin trabarse: la lista se actualiza cuando el teclado da un respiro
  const busquedaDiferida = useDeferredValue(busqueda)
  const resultados = useMemo(() => buscarEnCodigo(arts, busquedaDiferida), [arts, busquedaDiferida])

  useEffect(() => {
    setIndiceActivo(0)
  }, [busqueda, abierto])

  useEffect(() => {
    if (!abierto) return
    const previo = document.activeElement as HTMLElement | null
    const t = window.setTimeout(() => inputRef.current?.focus(), 50)
    // al cerrar, el foco vuelve a donde estaba (o al contenido): antes caía en <body>
    return () => {
      window.clearTimeout(t)
      const vuelve = previo && previo !== document.body && previo.isConnected ? previo : document.getElementById('contenido')
      vuelve?.focus?.()
    }
  }, [abierto])

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setIndiceActivo((i) => Math.min(i + 1, resultados.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setIndiceActivo((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      const r = resultados[indiceActivo]
      if (r) onSelect(r.articulo.a)
    }
  }

  return (
    <AnimatePresence>
      {abierto && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.07 } }}
          className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[15vh]"
          style={{ background: 'rgba(0,0,0,0.5)' }}
          onClick={onCerrar}
        >
          <motion.div
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.98, opacity: 0, transition: { duration: 0.07 } }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Buscar en el código"
            className={`w-full max-w-2xl rounded-panel shadow-flotante overflow-hidden flex flex-col max-h-[70vh] ${
              modoOscuro ? 'bg-zinc-900' : 'bg-white'
            }`}
          >
            <div className={`flex items-center gap-3 px-4 py-3 border-b ${modoOscuro ? 'border-zinc-800' : 'border-zinc-200'}`}>
              <i className={`ti ti-search text-lg ${modoOscuro ? 'text-zinc-500' : 'text-zinc-400'}`} />
              <input
                ref={inputRef}
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                onKeyDown={onKey}
                placeholder='Número ("183-A", "4 bis") o palabras ("prescripción")'
                aria-label="Buscar o ir a un artículo"
                className={`flex-1 bg-transparent outline-none text-base ${
                  modoOscuro ? 'text-white placeholder:text-zinc-500' : 'text-zinc-900 placeholder:text-zinc-400'
                }`}
              />
              <kbd className={`solo-teclado text-[10px] px-1.5 py-0.5 rounded font-mono ${modoOscuro ? 'bg-zinc-800 text-zinc-500' : 'bg-zinc-100 text-zinc-400'}`}>
                ESC
              </kbd>
            </div>

            <div className="flex-1 overflow-y-auto p-2">
              {resultados.length === 0 ? (
                <div className={`text-center py-10 ${modoOscuro ? 'text-zinc-500' : 'text-zinc-400'}`}>
                  <i className="ti ti-search-off text-2xl mb-2 block" />
                  <p className="text-sm">Sin resultados</p>
                </div>
              ) : (
                resultados.map(({ articulo: a, fragmento, exacto }, i) => {
                  const activo = i === indiceActivo
                  return (
                    <button
                      key={`${a.a}::${i}`}
                      onClick={() => onSelect(a.a)}
                      onMouseEnter={() => setIndiceActivo(i)}
                      className={`w-full text-left px-3 py-2.5 rounded-xl transition-colors ${
                        activo
                          ? modoOscuro
                            ? 'bg-zinc-800'
                            : 'bg-zinc-100'
                          : ''
                      }`}
                    >
                      <div className="flex items-baseline gap-2 mb-0.5">
                        <span className="tabular-nums text-xs font-semibold" style={{ color: 'var(--accent-texto)' }}>
                          {a.a}
                        </span>
                        {a.libro && (
                          <span className={`text-[10px] ${modoOscuro ? 'text-zinc-500' : 'text-zinc-500'}`}>
                            · Libro {a.libro.split(' — ')[0]}
                          </span>
                        )}
                        {exacto && i === 0 && (
                          <span className={`solo-teclado ml-auto text-[10px] font-medium ${modoOscuro ? 'text-zinc-400' : 'text-zinc-500'}`}>↵ Ir al artículo</span>
                        )}
                      </div>
                      <p className={`text-xs line-clamp-2 ${modoOscuro ? 'text-zinc-300' : 'text-zinc-700'}`}>
                        {fragmento ? (
                          <>
                            {fragmento.antes}
                            <mark className={`rounded-sm px-0.5 ${modoOscuro ? 'bg-amber-400/30 text-amber-100' : 'bg-amber-200 text-zinc-900'}`}>{fragmento.coincidencia}</mark>
                            {fragmento.despues}
                          </>
                        ) : (
                          primerasPalabras(a.t, 18)
                        )}
                      </p>
                    </button>
                  )
                })
              )}
            </div>

            <div
              className={`px-4 py-2 border-t flex items-center gap-3 text-[10px] ${
                modoOscuro ? 'border-zinc-800 text-zinc-500' : 'border-zinc-200 text-zinc-400'
              }`}
            >
              <span className="solo-teclado"><kbd className="font-mono">↑↓</kbd> navegar</span>
              <span className="solo-teclado"><kbd className="font-mono">↵</kbd> abrir</span>
              <span className="solo-teclado"><kbd className="font-mono">esc</kbd> cerrar</span>
              <span className="ml-auto">{resultados.length} resultado{resultados.length !== 1 ? 's' : ''}</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function FichaCodigo({ tipo, modoOscuro }: { tipo: CodigoTipo; modoOscuro: boolean }) {
  const [abierto, setAbierto] = useState(false)
  const [mostrarHistoria, setMostrarHistoria] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const meta = obtenerMetadata(tipo)
  const setCodigoExplorador = useStore((s) => s.setCodigoExplorador)

  useEffect(() => {
    if (!abierto) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setAbierto(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [abierto])

  if (!meta) return null

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setAbierto((v) => !v)}
        title="Ver fuente, decreto y fecha de indexación"
        aria-label="Ficha del código: fuente, decreto y fecha de indexación"
        aria-expanded={abierto}
        className={`boton boton-fantasma boton-chico boton-icono ${
          abierto ? (modoOscuro ? 'bg-zinc-800 text-[var(--accent-400)]' : 'bg-[var(--accent-50)] text-[var(--accent-700)]') : ''
        }`}
      >
        <i className="ti ti-info-circle text-base" />
      </button>
      <AnimatePresence>
        {abierto && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className={`absolute top-full left-0 mt-2 w-80 rounded-xl shadow-xl z-30 overflow-hidden border ${
              modoOscuro ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-200'
            }`}
          >
            <div className={`px-4 py-3 border-b ${modoOscuro ? 'border-zinc-800' : 'border-zinc-100'}`}>
              <div className={`text-[11px] uppercase tracking-wider font-semibold mb-0.5 ${modoOscuro ? 'text-zinc-500' : 'text-zinc-400'}`}>
                Ficha del código
              </div>
              <div className={`text-sm font-semibold leading-tight ${modoOscuro ? 'text-white' : 'text-zinc-900'}`}>
                {meta.nombreOficial}
              </div>
            </div>
            <div className="px-4 py-3 space-y-2.5 text-xs">
              <FichaFila label="Norma de origen" modoOscuro={modoOscuro}>
                {meta.norma}
              </FichaFila>
              <FichaFila label="Última indexación" modoOscuro={modoOscuro}>
                {formatearFechaIndexacion(meta.fechaIndexacion)}
              </FichaFila>
              <FichaFila label="Fuente" modoOscuro={modoOscuro}>
                <a
                  href={meta.fuenteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1 underline ${
                    modoOscuro ? 'text-[var(--accent-400)] hover:text-[var(--accent-300)]' : 'text-[var(--accent-700)] hover:text-[var(--accent-800)]'
                  }`}
                >
                  Biblioteca del Congreso Nacional
                  <i className="ti ti-external-link text-xs" />
                </a>
              </FichaFila>
              {meta.notas && (
                <div
                  className={`flex items-start gap-2 text-[11px] leading-relaxed px-2.5 py-2 rounded-md ${
                    modoOscuro ? 'bg-amber-950/30 text-amber-300 border border-amber-900/60' : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}
                >
                  <i className="ti ti-alert-triangle text-xs mt-0.5 flex-shrink-0" />
                  <span>{meta.notas}</span>
                </div>
              )}
              {meta.relacionadas && meta.relacionadas.length > 0 && (
                <FichaFila label="Ver también" modoOscuro={modoOscuro}>
                  <div className="flex flex-wrap gap-1.5">
                    {meta.relacionadas.map((relTipo) => (
                      <button
                        key={relTipo}
                        onClick={() => {
                          setCodigoExplorador(relTipo)
                          setAbierto(false)
                        }}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                          modoOscuro
                            ? 'border-zinc-700 bg-zinc-800/50 text-[var(--accent-400)] hover:bg-zinc-800 hover:border-[var(--accent-700)]'
                            : 'border-zinc-200 bg-zinc-50 text-[var(--accent-700)] hover:bg-[var(--accent-50)] hover:border-[var(--accent-300)]'
                        }`}
                        title={`Abrir ${nombreCortoMetadata(relTipo)} en el Explorador`}
                      >
                        <i className="ti ti-link text-[10px]" />
                        {nombreCortoMetadata(relTipo)}
                      </button>
                    ))}
                  </div>
                </FichaFila>
              )}
              {meta.historia && (
                <div className={`-mx-4 border-t ${modoOscuro ? 'border-zinc-800' : 'border-zinc-100'}`}>
                  <button
                    onClick={() => setMostrarHistoria((v) => !v)}
                    className={`w-full flex items-center justify-between gap-2 px-4 py-2 text-left transition-colors ${
                      modoOscuro ? 'hover:bg-zinc-800/60' : 'hover:bg-zinc-50'
                    }`}
                  >
                    <span className={`flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide ${modoOscuro ? 'text-zinc-400' : 'text-zinc-500'}`}>
                      <i className="ti ti-history text-xs" />
                      Historia del código
                    </span>
                    <i className={`ti ti-chevron-down text-xs transition-transform ${mostrarHistoria ? 'rotate-180' : ''} ${modoOscuro ? 'text-zinc-500' : 'text-zinc-400'}`} />
                  </button>
                  {mostrarHistoria && (
                    <p className={`px-4 pb-3 text-[11px] leading-relaxed ${modoOscuro ? 'text-zinc-400' : 'text-zinc-600'}`}>
                      {meta.historia}
                    </p>
                  )}
                </div>
              )}
              <p className={`text-[10px] leading-relaxed pt-1 ${modoOscuro ? 'text-zinc-500' : 'text-zinc-500'}`}>
                La fecha indica cuándo se procesó el PDF oficial. <strong>Puede no incluir reformas legales posteriores</strong>. Verifica siempre contra el texto vigente en la fuente.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function FichaFila({
  label,
  modoOscuro,
  children,
}: {
  label: string
  modoOscuro: boolean
  children: ReactNode
}) {
  return (
    <div className="flex items-start gap-3">
      <div className={`w-28 flex-shrink-0 text-[10px] uppercase tracking-wide ${modoOscuro ? 'text-zinc-500' : 'text-zinc-400'}`}>
        {label}
      </div>
      <div className={`flex-1 ${modoOscuro ? 'text-zinc-200' : 'text-zinc-700'}`}>{children}</div>
    </div>
  )
}

/** Skeleton con la forma real del Explorador (barra, miga, tarjeta del
 *  artículo y navegación): así la pantalla no "salta" cuando aparece el
 *  artículo (C4/C8). Un código grande (Civil, 1,5 MB) tarda en bajar. */
function PantallaCargandoCodigo({ modoOscuro }: { modoOscuro: boolean }) {
  // con una conexión lenta el código más grande (1,4 MB) puede tardar: después de unos segundos se avisa
  const [lento, setLento] = useState(false)
  useEffect(() => {
    const id = window.setTimeout(() => setLento(true), 4000)
    return () => window.clearTimeout(id)
  }, [])
  const bloque = modoOscuro ? 'bg-zinc-800' : 'bg-zinc-200/80'
  return (
    <div className={`h-full flex flex-col relative ${modoOscuro ? 'bg-zinc-900' : 'bg-zinc-50'}`} aria-busy="true" aria-label="Cargando código">
      <div className={`flex items-center gap-3 px-3 sm:px-6 py-3 border-b ${modoOscuro ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-200'}`}>
        <div className={`w-7 h-7 rounded-lg animate-pulse ${bloque}`} />
        <div className="space-y-1.5">
          <div className={`h-3 w-40 rounded animate-pulse ${bloque}`} />
          <div className={`h-2 w-20 rounded animate-pulse ${bloque}`} />
        </div>
        <div className="flex-1" />
        <div className={`h-10 w-10 sm:w-24 rounded-lg animate-pulse ${bloque}`} />
        <div className={`h-10 w-10 sm:w-56 rounded-lg animate-pulse ${bloque}`} />
      </div>
      <div className={`px-4 sm:px-6 py-3 border-b ${modoOscuro ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-200'}`}>
        <div className={`h-2.5 w-64 max-w-full rounded animate-pulse ${bloque}`} />
      </div>
      <div className="h-[3px]" />
      <div className="flex-1 overflow-hidden">
        <div className={`max-w-3xl mx-3 sm:mx-auto my-4 sm:my-8 rounded-panel p-5 sm:p-10 ${modoOscuro ? 'bg-zinc-800/40 border border-zinc-800' : 'bg-white shadow-tarjeta border border-zinc-200/60'}`}>
          <div className={`h-7 w-28 rounded animate-pulse mb-6 ${bloque}`} />
          {[100, 96, 92, 98, 60].map((w, i) => (
            <div key={i} className={`h-3.5 rounded animate-pulse mb-3 ${bloque}`} style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
      <div className={`border-t px-4 py-3 h-[62px] ${modoOscuro ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-200'}`} />
      <p role="status" className={`absolute left-0 right-0 bottom-[78px] text-center text-sm px-6 ${modoOscuro ? 'text-zinc-300' : 'text-zinc-600'}`}>
        {lento ? 'Sigue cargando… con una conexión lenta los códigos grandes pueden tardar un poco más. Se guarda en tu dispositivo para la próxima vez.' : 'Cargando el código…'}
      </p>
    </div>
  )
}

/** Ritmo de lectura asumido para estimar "~N min" -- más lento que el
 *  promedio de prosa general porque el texto es denso y técnico. */
const PALABRAS_POR_MINUTO = 180

/**
 * Pantalla completa sin sidebar/topbar para leer un artículo largo sin
 * distracción: letra ajustable (A-/A+), tema propio claro/oscuro/papel,
 * migas de Libro/Título/Capítulo, posición dentro del código, tiempo
 * estimado de lectura, deslizar para cambiar de artículo, la pantalla no se
 * apaga sola mientras se lee, y lectura en voz alta con la Web Speech API
 * del navegador (nativa, no es IA ni llama a ningún servicio). Reutiliza
 * ArticuloTexto -- mismo resaltado, mismas notas -- solo cambia el
 * contenedor y el tamaño de letra.
 */
function ModoLecturaOverlay({
  abierto,
  onCerrar,
  codigo,
  tipoActivo,
  seleccionado,
  anterior,
  siguiente,
  onNavegar,
  transformarTexto,
  posicionActual,
  totalArticulos,
}: {
  abierto: boolean
  onCerrar: () => void
  codigo: CodigoData | null
  tipoActivo: CodigoTipo
  seleccionado: Articulo | null
  anterior: Articulo | null
  siguiente: Articulo | null
  onNavegar: (a: string) => void
  transformarTexto: (t: string) => string
  /** Posición (1-based) del artículo seleccionado dentro de `arts`. */
  posicionActual: number
  totalArticulos: number
}) {
  // Progreso dentro del artículo (C1): algunos artículos son de varias
  // pantallas (ej. las definiciones de la Ley del Consumidor)
  const refLectura = useRef<HTMLDivElement>(null)
  const { ratio: progresoArticulo, desplazable: articuloLargo } = useProgresoScroll(refLectura, `${abierto}-${seleccionado?.a}`)
  useEffect(() => {
    refLectura.current?.scrollTo({ top: 0 })
  }, [seleccionado?.a])
  const [indiceTamano, setIndiceTamano] = useState(0)
  const temaLectura = useStore((s) => s.modoLecturaTema)
  const setTemaLectura = useStore((s) => s.setModoLecturaTema)
  const tema = TEMAS_LECTURA[temaLectura]
  const textoPlano = seleccionado ? transformarTexto(seleccionado.t) : ''
  const voz = useLecturaVoz(textoPlano)
  const touchInicio = useRef<{ x: number; y: number } | null>(null)

  // Migas de Libro/Título/Capítulo/Párrafo -- reutiliza el mismo formato
  // abreviado (parte antes del " — ") que ya usa la lista de resultados de
  // búsqueda, para no repetir el nombre completo del título en una pantalla
  // pensada para leer sin distracción.
  const migas = seleccionado
    ? [
        seleccionado.libro && `Libro ${seleccionado.libro.split(' — ')[0]}`,
        seleccionado.titulo && `Título ${seleccionado.titulo.split(' — ')[0]}`,
        seleccionado.capitulo && `Cap. ${seleccionado.capitulo.split(' — ')[0]}`,
        seleccionado.parrafo && `Párrafo ${seleccionado.parrafo.split(' — ')[0]}`,
      ]
        .filter(Boolean)
        .join(' · ')
    : ''

  const palabras = textoPlano.trim() ? textoPlano.trim().split(/\s+/).length : 0
  const minutosLectura = palabras > 0 ? Math.max(1, Math.round(palabras / PALABRAS_POR_MINUTO)) : 0

  const metaPartes = [
    migas || null,
    totalArticulos > 0 ? `${posicionActual.toLocaleString('es-CL')} de ${totalArticulos.toLocaleString('es-CL')}` : null,
    minutosLectura > 0 ? `~${minutosLectura} min` : null,
  ].filter((p): p is string => Boolean(p))

  useEffect(() => {
    if (!abierto) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar()
      if (e.key === 'ArrowLeft' && anterior) onNavegar(anterior.a)
      if (e.key === 'ArrowRight' && siguiente) onNavegar(siguiente.a)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [abierto, anterior, siguiente, onNavegar, onCerrar])

  // Al cambiar de artículo o cerrar, cortar cualquier lectura en curso -- no
  // debe seguir sonando de fondo sobre el artículo siguiente.
  useEffect(() => {
    if (!abierto) voz.detener()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto, seleccionado?.a])

  // Mientras se lee, evitar que la pantalla se apague sola (ver
  // useWakeLock, compartido con ModoLecturaApunte).
  useWakeLock(abierto)

  // Deslizar izquierda/derecha para cambiar de artículo. No se llama
  // preventDefault -- el scroll vertical normal sigue intacto -- y se
  // descarta como navegación un arrastre que en realidad dejó una selección
  // de texto activa.
  function alTocar(e: TouchEvent) {
    const t = e.touches[0]
    touchInicio.current = { x: t.clientX, y: t.clientY }
  }
  function alSoltarToque(e: TouchEvent) {
    const inicio = touchInicio.current
    touchInicio.current = null
    if (!inicio) return
    const t = e.changedTouches[0]
    const dx = t.clientX - inicio.x
    const dy = t.clientY - inicio.y
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.5) return
    if ((window.getSelection()?.toString().length ?? 0) > 0) return
    if (dx < 0 && siguiente) onNavegar(siguiente.a)
    else if (dx > 0 && anterior) onNavegar(anterior.a)
  }

  return (
    <AnimatePresence>
      {abierto && codigo && seleccionado && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className={`fixed inset-0 z-[80] flex flex-col ${tema.bg}`}
        >
          <div className={`flex items-center gap-3 px-5 py-3 border-b flex-shrink-0 ${tema.border}`}>
            <button
              onClick={onCerrar}
              aria-label="Cerrar modo lectura"
              className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors flex-shrink-0 ${tema.textSoft} ${tema.hoverSuave}`}
            >
              <i className="ti ti-x text-lg" />
            </button>

            <div className="flex-1 min-w-0">
              <p className={`text-sm font-semibold truncate ${tema.text}`}>
                {codigo.codigo} · <span style={{ color: VERDE }}>{seleccionado.a}</span>
              </p>
              {metaPartes.length > 0 && (
                <p className={`text-[11px] truncate ${tema.textSoft}`}>{metaPartes.join(' · ')}</p>
              )}
            </div>

            {/* Tema de lectura */}
            <button
              onClick={() => setTemaLectura(tema.siguienteTema)}
              title={tema.tituloBoton}
              aria-label={tema.tituloBoton}
              className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors flex-shrink-0 ${tema.textSoft} ${tema.hoverSuave}`}
            >
              <i className={`ti ${tema.icono} text-lg`} />
            </button>

            {/* Tamaño de letra */}
            <div className={`flex items-center gap-0.5 rounded-lg p-1 flex-shrink-0 ${tema.chipBg}`}>
              <button
                onClick={() => setIndiceTamano((i) => Math.max(0, i - 1))}
                disabled={indiceTamano === 0}
                aria-label="Letra más chica"
                className={`w-8 h-8 rounded-md flex items-center justify-center text-xs font-bold transition-colors disabled:opacity-30 ${tema.text} ${tema.chipHover}`}
              >
                A-
              </button>
              <button
                onClick={() => setIndiceTamano((i) => Math.min(TAMANOS_FUENTE.length - 1, i + 1))}
                disabled={indiceTamano === TAMANOS_FUENTE.length - 1}
                aria-label="Letra más grande"
                className={`w-8 h-8 rounded-md flex items-center justify-center text-sm font-bold transition-colors disabled:opacity-30 ${tema.text} ${tema.chipHover}`}
              >
                A+
              </button>
            </div>

            {/* Voz */}
            {voz.soportado && (
              <div className={`flex items-center gap-0.5 rounded-lg p-1 flex-shrink-0 ${tema.chipBg}`}>
                {voz.estado === 'inactivo' && (
                  <button
                    onClick={voz.reproducir}
                    title="Escuchar el artículo"
                    className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${tema.text} ${tema.chipHover}`}
                  >
                    <i className="ti ti-volume text-base" />
                  </button>
                )}
                {voz.estado === 'reproduciendo' && (
                  <button
                    onClick={voz.pausar}
                    title="Pausar"
                    className="w-8 h-8 rounded-md flex items-center justify-center"
                    style={{ color: VERDE }}
                  >
                    <i className="ti ti-player-pause text-base" />
                  </button>
                )}
                {voz.estado === 'pausado' && (
                  <button
                    onClick={voz.reanudar}
                    title="Reanudar"
                    className="w-8 h-8 rounded-md flex items-center justify-center"
                    style={{ color: VERDE }}
                  >
                    <i className="ti ti-player-play text-base" />
                  </button>
                )}
                {voz.estado !== 'inactivo' && (
                  <button
                    onClick={voz.detener}
                    title="Detener"
                    className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${tema.text} ${tema.chipHover}`}
                  >
                    <i className="ti ti-player-stop text-base" />
                  </button>
                )}
              </div>
            )}
          </div>

          <div className={`h-[3px] flex-shrink-0 ${tema.chipBg}`} role="progressbar" aria-label="Progreso de lectura del artículo" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((articuloLargo ? progresoArticulo : 1) * 100)}>
            <div className="h-full transition-[width] duration-150 ease-out" style={{ width: `${(articuloLargo ? progresoArticulo : 1) * 100}%`, background: 'var(--tinta-boton)' }} />
          </div>
          <div ref={refLectura} className="flex-1 overflow-y-auto" onTouchStart={alTocar} onTouchEnd={alSoltarToque}>
            <div className="max-w-2xl mx-auto px-6 py-10">
              <h1 className={`text-3xl font-serif font-bold mb-6 ${tema.text}`}>
                <span style={{ color: VERDE }}>{seleccionado.a}</span>
              </h1>
              <ArticuloTexto
                texto={transformarTexto(seleccionado.t)}
                modoOscuro={temaLectura === 'oscuro'}
                codigo={tipoActivo}
                articulo={seleccionado.a}
                tamanoFuente={TAMANOS_FUENTE[indiceTamano]}
              />
              <CitadoPor codigo={tipoActivo} articulo={seleccionado.a} modoOscuro={temaLectura === 'oscuro'} />
              <VinculosArticulo codigo={tipoActivo} articulo={seleccionado.a} modoOscuro={temaLectura === 'oscuro'} />
            </div>
          </div>

          <div className={`flex items-center justify-between px-5 py-3 border-t flex-shrink-0 ${tema.border}`}>
            <button
              disabled={!anterior}
              onClick={() => anterior && onNavegar(anterior.a)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm transition-colors disabled:opacity-30 ${tema.text} ${tema.hoverSuave}`}
            >
              <i className="ti ti-chevron-left text-base" />
              Anterior
            </button>
            <button
              disabled={!siguiente}
              onClick={() => siguiente && onNavegar(siguiente.a)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm transition-colors disabled:opacity-30 ${tema.text} ${tema.hoverSuave}`}
            >
              Siguiente
              <i className="ti ti-chevron-right text-base" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function primerasPalabras(texto: string, n: number): string {
  const palabras = texto.split(/\s+/).slice(0, n)
  return palabras.join(' ') + (texto.split(/\s+/).length > n ? '…' : '')
}

function separarNotas(texto: string): { principal: string; notas: { etiqueta: string; texto: string }[] } {
  const re = /(?:^|\s)NOTA(?:\s+(\d+))?\s*:?\s*/g
  const matches: { start: number; end: number; num: string | undefined }[] = []
  let m
  while ((m = re.exec(texto)) !== null) {
    matches.push({ start: m.index + (m[0].startsWith(' ') ? 1 : 0), end: m.index + m[0].length, num: m[1] })
  }
  if (matches.length === 0) return { principal: texto.trim(), notas: [] }
  const principal = texto.substring(0, matches[0].start).trim()
  const notas: { etiqueta: string; texto: string }[] = []
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].end
    const end = i + 1 < matches.length ? matches[i + 1].start : texto.length
    notas.push({
      etiqueta: matches[i].num ? `Nota ${matches[i].num}` : 'Nota',
      texto: texto.substring(start, end).trim(),
    })
  }
  return { principal, notas }
}

function ArticuloTexto({
  texto,
  modoOscuro,
  codigo,
  articulo,
  tamanoFuente,
}: {
  texto: string
  modoOscuro: boolean
  codigo: CodigoTipo
  articulo: string
  /** px del cuerpo del artículo. Por defecto 17 (el tamaño de siempre en el
   *  Explorador); Modo Lectura lo sube para leer más cómodo. */
  tamanoFuente?: number
}) {
  const tamanoPropio = useAjustes((s) => s.tamanoCodigo)
  const tamano = tamanoFuente ?? tamanoPropio
  const numerarIncisos = useAjustes((s) => s.numerarIncisos)
  const destacarPlazos = useAjustes((s) => s.destacarPlazos)
  const { principal, notas } = useMemo(() => separarNotas(texto), [texto])
  const parrafos = useMemo(
    () => principal.split(/\n{2,}/).map((p) => p.trim()).filter((p) => p.length > 0),
    [principal]
  )
  const subrayadosStore = useStore((s) => s.subrayados)
  const agregarSubrayado = useStore((s) => s.agregarSubrayado)
  const quitarSubrayado = useStore((s) => s.quitarSubrayado)
  const abrirArticuloEnExplorador = useStore((s) => s.abrirArticuloEnExplorador)
  const claveSubrayado = `${codigo}::${articulo}`
  const frasesResaltadas = subrayadosStore[claveSubrayado] ?? []
  const referenciasPorParrafo = useReferenciasFiltradas(parrafos, codigo, articulo)
  const incisosPropios = useMemo(() => numeralesConIncisos(parrafos), [parrafos])
  return (
    <>
      <ContenedorResaltable
        onAgregar={(frase) => agregarSubrayado(codigo, articulo, frase)}
        onCopiarCita={async (tramos) => {
          const ubic = tramos.map((tr) => ubicacionDeParrafo(parrafos, tr.indice))
          const texto = tramos.length === 1
            ? frasesConCita(codigo, articulo, tramos[0].texto, ubic[0])
            : `${tramos.map((tr) => `"${tr.texto}"`).join('\n')} (${citaDeVarios(codigo, articulo, ubic)})`
          const cita = tramos.length === 1 ? citaPrecisa(codigo, articulo, ubic[0]) : citaDeVarios(codigo, articulo, ubic)
          if (await copiarAlPortapapeles(texto)) avisar.exito(`Copiado con cita: ${cita}`)
          else avisar.error('No se pudo copiar la cita. Inténtalo de nuevo.')
        }}
      >
        <div
          className={`${modoOscuro ? 'text-zinc-200' : 'text-zinc-800'}${numerarIncisos ? ' incisos-numerados' : ''}`}
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          {parrafos.map((p, i) => (
            <ParrafoResaltado
              key={i}
              referencias={referenciasPorParrafo[i]}
              onIrAReferencia={(ref) => abrirArticuloEnExplorador(ref.codigo, ref.articulo)}
              texto={p}
              plazos={destacarPlazos}
              subrayados={frasesResaltadas}
              onQuitar={(frase) => quitarSubrayado(codigo, articulo, frase)}
              className={`leading-[1.8] mb-4 last:mb-0 ${claseInciso(parrafos, i, incisosPropios)}`}
              style={{ fontSize: tamano, ...(i === 0 ? {} : { textIndent: '1.5rem' }) }}
            />
          ))}
        </div>
      </ContenedorResaltable>
      {notas.length > 0 && (
        <div className="mt-6 space-y-2.5">
          {notas.map((n, i) => (
            <div
              key={i}
              className={`rounded-lg px-4 py-3 border ${
                modoOscuro
                  ? 'bg-zinc-900/80 border-zinc-800 text-zinc-400'
                  : 'bg-zinc-100/70 border-zinc-200 text-zinc-600'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1.5">
                <i
                  className={`ti ti-info-circle text-sm ${modoOscuro ? 'text-zinc-500' : 'text-zinc-500'}`}
                />
                <span
                  className={`text-[10px] uppercase tracking-wider font-semibold ${
                    modoOscuro ? 'text-zinc-500' : 'text-zinc-500'
                  }`}
                >
                  {n.etiqueta}
                </span>
              </div>
              <p className="text-sm leading-relaxed">{n.texto}</p>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

/** Título de una sección de la ficha: en móvil y iPad vertical se pliega para no alargar el artículo. */
/** Tamaño de «Citado por» y «Tienes contenido propio»: siempre menor que el texto del artículo, también cuando se achica en Configuración. */
function useTamanoSecundario(): number {
  const tamano = useAjustes((s) => s.tamanoCodigo)
  return Math.max(11, Math.min(13, Math.round(tamano * 0.7)))
}

function CabeceraPlegable({ movil, plegado, onAlternar, modoOscuro, texto }: { movil: boolean; plegado: boolean; onAlternar: () => void; modoOscuro: boolean; texto: string }) {
  const tam = useTamanoSecundario()
  const clase = `font-medium ${modoOscuro ? 'text-zinc-400' : 'text-zinc-500'}`
  if (!movil) return <span className={`block mb-2 ${clase}`} style={{ fontSize: tam }}>{texto}</span>
  return (
    <button type="button" onClick={onAlternar} aria-expanded={!plegado} className={`w-full flex items-center justify-between gap-2 min-h-[44px] text-left rounded-lg ${clase}`} style={{ fontSize: tam }}>
      <span>{texto}</span>
      <i className={`ti ${plegado ? 'ti-chevron-down' : 'ti-chevron-up'} text-base`} aria-hidden />
    </button>
  )
}

/** Artículos de este mismo código que citan al que se está leyendo (ver services/citadoPor.ts). */
function CitadoPor({ codigo, articulo, modoOscuro }: { codigo: CodigoTipo; articulo: string; modoOscuro: boolean }) {
  const abrirArticuloEnExplorador = useStore((s) => s.abrirArticuloEnExplorador)
  const datos = obtenerCodigo(codigo)
  const citas = useMemo(() => (datos ? citadoPor(datos, codigo, articulo) : []), [datos, codigo, articulo])
  const [todas, setTodas] = useState(false)
  const movil = useEsMovil()
  const [plegado, setPlegado] = useState(true)
  const tamChip = useTamanoSecundario()
  if (citas.length === 0) return null
  const MAX = 12
  const visibles = todas ? citas : citas.slice(0, MAX)
  return (
    <div className={`mt-6 pt-4 border-t ${modoOscuro ? 'border-zinc-700' : 'border-zinc-100'}`}>
      <CabeceraPlegable
        movil={movil}
        plegado={plegado}
        onAlternar={() => setPlegado((v) => !v)}
        modoOscuro={modoOscuro}
        texto={`Citado por ${citas.length === 1 ? 'un artículo' : `${citas.length} artículos`} de este código`}
      />
      <div className={`flex flex-wrap gap-2 ${movil && plegado ? 'hidden' : ''}`}>
        {visibles.map((a) => (
          <button
            key={a}
            onClick={() => abrirArticuloEnExplorador(codigo, a)}
            title={`Ir al ${a}`}
            style={{ fontSize: tamChip }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border transition-colors ${
              modoOscuro ? 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700' : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-zinc-100'
            }`}
          >
            <i className="ti ti-arrow-back-up text-sm" aria-hidden="true" />
            {a}
          </button>
        ))}
        {citas.length > MAX && !todas && (
          <button onClick={() => setTodas(true)} className="boton boton-fantasma boton-chico">
            Ver {citas.length - MAX} más
          </button>
        )}
      </div>
    </div>
  )
}

const ICONO_VINCULO: Record<string, string> = { apunte: 'ti-notes', texto: 'ti-books', caso: 'ti-gavel' }
const LABEL_VINCULO: Record<string, string> = { apunte: 'Apunte', texto: 'Texto', caso: 'Caso' }

/** Apuntes, Textos y Casos que el propio usuario vinculó a este artículo
 *  desde Módulos (ver ModuloDetalle.tsx) -- el Explorador no sabe nada de
 *  esto por sí solo, se calcula recorriendo academicoModulos. */
function VinculosArticulo({ codigo, articulo, modoOscuro }: { codigo: CodigoTipo; articulo: string; modoOscuro: boolean }) {
  const academicoModulos = useStore((s) => s.academicoModulos)
  const setModuloActivo = useStore((s) => s.setModuloActivo)
  const setVistaActiva = useStore((s) => s.setVistaActiva)
  const vinculos = buscarVinculosArticulo(academicoModulos, codigo, articulo)
  const movil = useEsMovil()
  const [plegado, setPlegado] = useState(true)
  const tamChip = useTamanoSecundario()

  if (vinculos.length === 0) return null

  const abrirModulo = (moduloId: string) => {
    setModuloActivo(moduloId)
    setVistaActiva('modulos')
  }

  return (
    <div className={`mt-6 pt-4 border-t ${modoOscuro ? 'border-zinc-700' : 'border-zinc-100'}`}>
      <CabeceraPlegable
        movil={movil}
        plegado={plegado}
        onAlternar={() => setPlegado((v) => !v)}
        modoOscuro={modoOscuro}
        texto={`Tienes contenido propio sobre este artículo (${vinculos.length})`}
      />
      <div className={`flex flex-wrap gap-2 ${movil && plegado ? 'hidden' : ''}`}>
        {vinculos.map((v, i) => (
          <button
            key={i}
            onClick={() => abrirModulo(v.moduloId)}
            style={{ fontSize: tamChip }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border transition-colors ${
              modoOscuro ? 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700' : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-zinc-100'
            }`}
          >
            <i className={`ti ${ICONO_VINCULO[v.tipo]} text-sm`} />
            {LABEL_VINCULO[v.tipo]}: {v.titulo}
          </button>
        ))}
      </div>
    </div>
  )
}
