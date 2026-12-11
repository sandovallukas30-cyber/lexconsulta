import { motion } from 'framer-motion'

/** Control segmentado con la píldora que se desliza (estilo Orbis). */
export function Segmentado<T extends string>({
  id, opciones, valor, onChange, deshabilitado, etiqueta, grande, llena,
}: {
  /** Único por pantalla: la animación comparte la píldora entre opciones del mismo id. */
  id: string
  opciones: { valor: T; texto: string }[]
  valor: T
  onChange: (v: T) => void
  deshabilitado?: boolean
  etiqueta: string
  /** Versión más alta y legible, para controles importantes (p. ej. la técnica de estudio). */
  grande?: boolean
  /** Ocupa todo el ancho disponible y reparte las opciones por igual (para muchas opciones en pantallas angostas). */
  llena?: boolean
}) {
  return (
    <div role="group" aria-label={etiqueta} className={`sin-neu bg-[var(--neu-bg3)] p-1.5 gap-1 max-w-full ${llena ? 'flex flex-wrap w-full !rounded-2xl' : 'inline-flex !rounded-full'}`}>
      {opciones.map((o) => {
        const activo = o.valor === valor
        return (
          <button
            key={o.valor}
            type="button"
            aria-pressed={activo}
            disabled={deshabilitado && !activo}
            onClick={() => onChange(o.valor)}
            className={`sin-tactil relative ${grande ? 'h-11 px-6 text-[15px]' : llena ? 'h-10 pointer-coarse:h-11 flex-auto min-w-[30%] sm:min-w-0 px-3 text-[13px] whitespace-nowrap' : 'h-9 pointer-coarse:h-11 px-4 text-[13px]'} rounded-full font-bold transition-colors disabled:opacity-40 ${
              activo ? 'text-[var(--tinta-boton-texto)] font-semibold' : 'text-[var(--neu-ink2)] hover:text-[var(--neu-ink)]'
            }`}
          >
            {activo && (
              <motion.span
                layoutId={`pildora-${id}`}
                className="absolute inset-0 rounded-full"
                style={{ background: 'var(--tinta-boton)' }}
                transition={{ type: 'spring', stiffness: 500, damping: 38 }}
              />
            )}
            <span className="relative">{o.texto}</span>
          </button>
        )
      })}
    </div>
  )
}
