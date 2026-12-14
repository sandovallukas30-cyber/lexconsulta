import { useEffect, useState } from 'react'
import { useDialogo } from '../../hooks/useDialogo'
import { avisar } from '../../store/useAvisos'
import { generarArchivoMapa, generarLinkMapa, LARGO_LINK_SEGURO } from '../../services/compartirMapa'
import type { MapaMental } from '../../types'

function Caja({ titulo, onCerrar, children }: { titulo: string; onCerrar: () => void; children: React.ReactNode }) {
  const ref = useDialogo<HTMLDivElement>(true, onCerrar)
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.5)' }} onClick={onCerrar}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl shadow-2xl p-5 space-y-3 max-h-[90vh] overflow-y-auto"
        style={{ background: 'var(--neu-card)', color: 'var(--neu-ink)' }}
      >
        <h2 className="text-[17px] font-bold break-words">{titulo}</h2>
        {children}
      </div>
    </div>
  )
}

export function ModalCompartirMapa({ mapa, onCerrar }: { mapa: MapaMental; onCerrar: () => void }) {
  const [link, setLink] = useState<string | null>(null)
  useEffect(() => {
    let vivo = true
    generarLinkMapa(mapa)
      .then((l) => vivo && setLink(l))
      .catch(() => vivo && setLink(''))
    return () => {
      vivo = false
    }
  }, [mapa])

  const copiar = async () => {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link)
      avisar.exito('Enlace copiado')
    } catch {
      prompt('Copia el enlace:', link)
    }
  }

  const descargar = () => {
    const { nombre, contenido } = generarArchivoMapa(mapa)
    const url = URL.createObjectURL(new Blob([contenido], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = nombre
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Caja titulo={`Compartir «${mapa.titulo}»`} onCerrar={onCerrar}>
      <p className="text-[14px]" style={{ color: 'var(--neu-ink2)' }}>
        Quien lo abra recibe su propia copia; los cambios que hagan no tocan la tuya. El mapa va dentro del enlace, no se sube a ningún servidor.
      </p>
      <button onClick={copiar} disabled={!link} className="boton boton-primario w-full min-h-11">
        <i className="ti ti-link" aria-hidden="true" /> {link === null ? 'Preparando…' : 'Copiar enlace'}
      </button>
      {link !== null && link.length > LARGO_LINK_SEGURO && (
        <p className="text-[13px]">El mapa es grande y algunas apps cortan enlaces largos: es más seguro mandar el archivo.</p>
      )}
      <button onClick={descargar} className="boton boton-suave w-full min-h-11">
        <i className="ti ti-file-download" aria-hidden="true" /> Descargar archivo
      </button>
      <button onClick={onCerrar} className="boton boton-fantasma w-full min-h-11">Cerrar</button>
    </Caja>
  )
}

export function ModalImportarMapa({ mapa, onCancelar, onConfirmar }: { mapa: MapaMental; onCancelar: () => void; onConfirmar: () => void }) {
  return (
    <Caja titulo="Agregar mapa compartido" onCerrar={onCancelar}>
      <p className="text-[15px] font-bold break-words">{mapa.titulo}</p>
      <p className="text-[14px]" style={{ color: 'var(--neu-ink2)' }}>
        {mapa.nodos.length} {mapa.nodos.length === 1 ? 'nodo' : 'nodos'}. Se agrega como un mapa nuevo, sin tocar los tuyos.
      </p>
      <button onClick={onConfirmar} className="boton boton-primario w-full min-h-11">Agregar a mis mapas</button>
      <button onClick={onCancelar} className="boton boton-fantasma w-full min-h-11">Cancelar</button>
    </Caja>
  )
}
