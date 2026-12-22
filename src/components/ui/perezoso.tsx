import { useEffect, useState, type ComponentType } from 'react'
import { descargaEnFondo } from '../../services/descargaEnFondo'

/** Ventana que se descarga aparte de la primera pantalla. Se monta al abrirla; mientras llega no se dibuja nada (se
 *  precarga con la app en reposo, así que normalmente ya está). Si no se puede bajar, sale el aviso general (main.tsx) y llama a `alFallar` para que
 *  quien la abrió la dé por cerrada: así el siguiente toque lo intenta de nuevo. */
export function perezoso<P extends object>(bajar: () => Promise<ComponentType<P>>) {
  let lista: ComponentType<P> | null = null
  const cargar = async () => {
    lista ??= (await bajar()) ?? null
    // tras un aviso de `vite:preloadError`, la descarga fallida llega vacía en vez de como error
    if (!lista) throw new Error('ventana no descargada')
    return lista
  }
  function Perezoso({ alFallar, ...props }: P & { alFallar: () => void }) {
    const [Ventana, setVentana] = useState<ComponentType<P> | null>(() => lista)
    useEffect(() => {
      if (Ventana) return
      let vigente = true
      cargar().then(
        (v) => vigente && setVentana(() => v),
        () => vigente && alFallar()
      )
      return () => {
        vigente = false
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
    return Ventana ? <Ventana {...(props as unknown as P)} /> : null
  }
  return Object.assign(Perezoso, { precargar: () => void descargaEnFondo(cargar).catch(() => {}) })
}

/** Pasa a true la primera vez que se abre y se queda así: la ventana sigue montada y puede animar su salida. */
export function useAbiertaAlgunaVez(abierta: boolean): boolean {
  const [ya, setYa] = useState(abierta)
  if (abierta && !ya) setYa(true)
  return ya || abierta
}
