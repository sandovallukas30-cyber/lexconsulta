import { useEffect, useState } from 'react'

/** SOLO RAMA `laboratorio`: probador de degradados del menú lateral. No va a main. */
const OPCIONES = [
  { id: 'actual', nombre: 'Actual (celeste)' },
  { id: 'lila-rosa', nombre: 'Lila → rosa' },
  { id: 'menta-celeste', nombre: 'Menta → celeste' },
  { id: 'durazno-rosa', nombre: 'Durazno → rosa' },
  { id: 'lila-celeste', nombre: 'Lila → celeste' },
] as const

const CLAVE = 'prima-lex-lab-lateral'

export function LaboratorioLateral() {
  const [id, setId] = useState<string>(() => localStorage.getItem(CLAVE) ?? 'lila-rosa')
  useEffect(() => {
    document.documentElement.dataset.lateral = id
    localStorage.setItem(CLAVE, id)
  }, [id])
  return (
    <div className="fixed bottom-20 escritorio:bottom-3 right-3 z-[200] flex items-center gap-2 rounded-full px-3 py-1.5 text-xs shadow-lg" style={{ background: 'var(--tinta-boton)', color: 'var(--tinta-boton-texto)' }}>
      <b>LAB</b>
      <label className="flex items-center gap-1">
        Menú lateral
        <select value={id} onChange={(e) => setId(e.target.value)} className="rounded bg-transparent font-semibold" aria-label="Degradado del menú lateral">
          {OPCIONES.map((o) => <option key={o.id} value={o.id} style={{ color: '#111' }}>{o.nombre}</option>)}
        </select>
      </label>
    </div>
  )
}
