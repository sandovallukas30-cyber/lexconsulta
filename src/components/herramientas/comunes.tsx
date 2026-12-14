import { useStore } from '../../store/useStore'
import { nombreCortoMetadata } from '../../data/codigosMetadata'
import type { CodigoTipo } from '../../types'

/** Botón que abre el artículo citado en el Explorador. */
export function CitaArticulo({ codigo, articulo }: { codigo: CodigoTipo; articulo: string }) {
  const abrir = useStore((s) => s.abrirArticuloEnExplorador)
  return (
    <button type="button" onClick={() => abrir(codigo, articulo)} className="boton boton-chico boton-suave !h-auto min-h-10">
      <i className="ti ti-book-2" aria-hidden="true" />
      {articulo} · {nombreCortoMetadata(codigo)}
    </button>
  )
}
