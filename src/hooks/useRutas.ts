import { useEffect, useRef, useState } from 'react'
import { useStore } from '../store/useStore'
import { PARAM_ASIGNATURA, RUTAS, TITULO_APP, busquedaDeVista, esRutaConfiguracion, tituloDeVista, vistaDeRuta } from '../services/rutas'
import { MODULOS } from '../data/modulos'
import { useEnfoque } from '../store/useEnfoque'
import { obtenerMetadata } from '../data/codigosMetadata'
import type { CodigoTipo } from '../types'

// La dirección con la que se abrió la página, leída una sola vez (los efectos de React corren dos veces en
// desarrollo y el segundo pasaría ya con la dirección reescrita por el primero).
const RUTA_INICIAL = typeof window === 'undefined' ? '/' : window.location.pathname
const BUSQUEDA_INICIAL = typeof window === 'undefined' ? '' : window.location.search

/** ¿Existe la asignatura (o área del catálogo) que pide la dirección? */
function asignaturaExiste(id: string): boolean {
  return MODULOS.some((m) => m.id === id) || useStore.getState().ramos.some((r) => r.id === id)
}

/** Sincroniza la sección activa con la dirección del navegador (cada sección tiene su URL, el botón Atrás
 *  funciona) y con el título de la pestaña. Se monta una vez en App. */
export function useRutas() {
  const vista = useStore((s) => s.vistaActiva)
  const setVista = useStore((s) => s.setVistaActiva)
  const asignaturaAbierta = useStore((s) => s.moduloActivoId)
  const primera = useRef(true)
  const [listo, setListo] = useState(false)

  // al abrir una dirección de sección (/tareas…), se entra a esa sección; «/» deja la última usada
  useEffect(() => {
    const pedida = vistaDeRuta(RUTA_INICIAL)
    if (pedida && pedida !== useStore.getState().vistaActiva) setVista(pedida)
    if (pedida === 'modulos') {
      // /mis-asignaturas?asignatura=<id> abre esa asignatura; sin el parámetro, la lista
      const id = new URLSearchParams(BUSQUEDA_INICIAL).get(PARAM_ASIGNATURA)
      useStore.getState().setModuloActivo(id && asignaturaExiste(id) ? id : null)
    }
    if (pedida === 'explorador') {
      // enlace a un artículo: /explorador?codigo=codigoCivil&art=Art.%201545
      const p = new URLSearchParams(BUSQUEDA_INICIAL)
      const codigo = p.get('codigo')
      const art = p.get('art')
      if (codigo && obtenerMetadata(codigo as CodigoTipo)?.nombreOficial) {
        if (art) useStore.getState().abrirArticuloEnExplorador(codigo as CodigoTipo, art)
        else useStore.getState().setCodigoExplorador(codigo as CodigoTipo)
      }
    }
    if (esRutaConfiguracion(RUTA_INICIAL)) useStore.getState().abrirAcerca('perfil')
    setListo(true)
  }, [setVista])

  // Atrás / Adelante del navegador
  useEffect(() => {
    const alNavegar = () => {
      const destino = vistaDeRuta(window.location.pathname) ?? 'hoy'
      setVista(destino)
      if (destino === 'modulos') {
        const id = new URLSearchParams(window.location.search).get(PARAM_ASIGNATURA)
        const abierta = id && asignaturaExiste(id) ? id : null
        if (useStore.getState().moduloActivoId !== abierta) useStore.getState().setModuloActivo(abierta)
      }
    }
    window.addEventListener('popstate', alNavegar)
    return () => window.removeEventListener('popstate', alNavegar)
  }, [setVista])

  // sección → dirección y título
  useEffect(() => {
    if (!listo) return
    const ruta = RUTAS[vista]
    // conserva ?consulta y #ancla (enlaces compartidos); en Mis asignaturas suma la asignatura abierta
    const busqueda = busquedaDeVista(vista, window.location.search, asignaturaAbierta)
    if (window.location.pathname !== ruta || window.location.search !== busqueda) {
      const destino = ruta + busqueda + window.location.hash
      // la primera vez se reemplaza (no ensucia el historial)
      if (primera.current) window.history.replaceState(null, '', destino)
      else window.history.pushState(null, '', destino)
    }
    primera.current = false
    const titulo = vista === 'hoy' ? TITULO_APP : tituloDeVista(vista)
    document.documentElement.dataset.tituloBase = titulo
    // si hay un temporizador en marcha o en pausa, el título lo muestra el motor de Enfoque
    if (useEnfoque.getState().estado === 'detenido') document.title = titulo
  }, [vista, listo, asignaturaAbierta])
}
