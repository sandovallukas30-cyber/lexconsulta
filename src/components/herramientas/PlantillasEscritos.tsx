import { useState } from 'react'
import { avisar } from '../../store/useAvisos'
import { PLANTILLAS_ESCRITOS, textoEscrito, type PlantillaEscrito } from '../../data/plantillasEscritos'
import { CitaArticulo } from './comunes'
import { estiloTarjeta } from './estilos'

const tinta = { color: 'var(--neu-ink)' }
const suave = { color: 'var(--neu-ink2)' }

async function copiar(texto: string) {
  try {
    await navigator.clipboard.writeText(texto)
    avisar.exito('Escrito copiado')
  } catch {
    avisar.error('No se pudo copiar. Selecciona el texto y cópialo a mano.')
  }
}

function Detalle({ p, onVolver }: { p: PlantillaEscrito; onVolver: () => void }) {
  const [comentarios, setComentarios] = useState(true)
  return (
    <div className="space-y-3">
      <button onClick={onVolver} className="boton boton-chico boton-suave min-h-10">
        <i className="ti ti-chevron-left" aria-hidden="true" /> Todos los escritos
      </button>
      <div>
        <h2 className="text-[22px] font-bold" style={tinta}>{p.nombre}</h2>
        <p className="text-[14px]" style={suave}>{p.resumen}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => void copiar(textoEscrito(p, false))} className="boton boton-primario min-h-11">
          <i className="ti ti-copy" aria-hidden="true" /> Copiar escrito
        </button>
        <button onClick={() => setComentarios((v) => !v)} className="boton boton-suave min-h-11">
          {comentarios ? 'Ocultar explicaciones' : 'Ver explicaciones'}
        </button>
      </div>
      {p.partes.map((x) => (
        <section key={x.titulo} className="rounded-2xl p-4 space-y-2" style={estiloTarjeta}>
          <h3 className="text-[13px] font-bold uppercase tracking-wide" style={suave}>{x.titulo}</h3>
          <p className="text-[15px] whitespace-pre-wrap break-words select-text" style={tinta}>{x.texto}</p>
          {comentarios && (
            <div className="rounded-xl p-3 space-y-2" style={{ background: 'var(--pastel-cielo)' }}>
              <p className="text-[13px]" style={tinta}>{x.comentario}</p>
              {x.ref && <CitaArticulo {...x.ref} />}
            </div>
          )}
        </section>
      ))}
      <p className="text-[13px] px-1" style={suave}>Modelo para estudiar la estructura. Antes de usarlo en una causa real, revísalo con tu docente o abogado.</p>
    </div>
  )
}

export function PlantillasEscritos() {
  const [abierto, setAbierto] = useState<string | null>(null)
  const elegido = PLANTILLAS_ESCRITOS.find((p) => p.id === abierto)
  if (elegido) return <Detalle p={elegido} onVolver={() => setAbierto(null)} />
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {PLANTILLAS_ESCRITOS.map((p) => (
        <button key={p.id} onClick={() => setAbierto(p.id)} className="sin-neu text-left rounded-2xl p-4 flex flex-col gap-1" style={estiloTarjeta}>
          <span className="self-start text-[11px] font-bold rounded-full px-2 py-0.5" style={{ background: 'var(--pastel-cielo)', color: 'var(--neu-ink)' }}>{p.materia}</span>
          <span className="text-[16px] font-bold" style={tinta}>{p.nombre}</span>
          <span className="text-[13px]" style={suave}>{p.resumen}</span>
        </button>
      ))}
    </div>
  )
}
