import { useEffect } from 'react'
import { diferencias, useVigilancia } from '../../services/vigilanciaLey'
import { CitaArticulo } from './comunes'
import { estiloTarjeta } from './estilos'

const tinta = { color: 'var(--neu-ink)' }
const suave = { color: 'var(--neu-ink2)' }

export function CambiosLey() {
  const { cambios, textos, revisando, revisado, revisar, marcarVisto, marcarTodos } = useVigilancia()
  useEffect(() => {
    void revisar()
  }, [revisar])
  const total = Object.keys(textos).length

  return (
    <div className="space-y-3">
      <div className="rounded-2xl p-4 flex flex-wrap items-center gap-3" style={estiloTarjeta}>
        <div className="flex-1 min-w-[200px]" aria-live="polite">
          <p className="text-[15px] font-bold" style={tinta}>
            {revisando ? 'Revisando…' : total === 0 ? 'Aún no hay artículos que vigilar' : `Vigilando ${total} ${total === 1 ? 'artículo' : 'artículos'}`}
          </p>
          <p className="text-[13px]" style={suave}>
            {total === 0
              ? 'Guarda artículos en una colección, ponles una nota o destaca una frase.'
              : `Los que guardaste, anotaste o destacaste. ${revisado ? `Última revisión: ${new Date(revisado).toLocaleDateString('es-CL')}.` : ''}`}
          </p>
        </div>
        {cambios.length > 1 && (
          <button onClick={marcarTodos} className="boton boton-suave min-h-11">Marcar todo como visto</button>
        )}
      </div>

      {cambios.length === 0 && total > 0 && !revisando && (
        <p className="text-[14px] rounded-2xl p-4 text-center" style={{ background: 'var(--pastel-cielo)', color: 'var(--neu-ink)' }}>
          Ningún cambio en tus artículos.
        </p>
      )}

      {cambios.map((c) => (
        <article key={`${c.codigo}${c.articulo}`} className="rounded-2xl p-4 space-y-3" style={estiloTarjeta}>
          <div className="flex flex-wrap items-center gap-2">
            <CitaArticulo codigo={c.codigo} articulo={c.articulo} />
            <span className="text-[13px]" style={suave}>detectado el {new Date(c.detectado).toLocaleDateString('es-CL')}</span>
          </div>
          <p className="text-[15px] leading-relaxed whitespace-normal break-words" style={tinta}>
            {diferencias(c.antes, c.ahora).map((t, i) =>
              t.tipo === 'igual' ? (
                <span key={i}>{t.texto} </span>
              ) : t.tipo === 'quitado' ? (
                <del key={i} className="rounded px-0.5 opacity-60">{t.texto} </del>
              ) : (
                <ins key={i} className="no-underline rounded px-0.5" style={{ background: 'var(--tinte)' }}>{t.texto} </ins>
              ),
            )}
          </p>
          <details>
            <summary className="cursor-pointer text-[13px] font-bold py-2" style={tinta}>Ver versión anterior completa</summary>
            <p className="text-[14px] whitespace-pre-wrap" style={suave}>{c.antes}</p>
          </details>
          <button onClick={() => marcarVisto(c.codigo, c.articulo)} className="boton boton-suave min-h-11">
            <i className="ti ti-check" aria-hidden="true" /> Visto
          </button>
        </article>
      ))}

      <p className="text-[13px] px-1" style={suave}>
        Tachado es lo que salió y destacado lo que entró. El aviso aparece cuando Prima Lex actualiza sus textos, así que puede ser una reforma o una
        corrección de la copia. La copia vive en este dispositivo y compara desde la primera vez que viste esta pantalla o abriste la app con el artículo guardado.
      </p>
    </div>
  )
}
