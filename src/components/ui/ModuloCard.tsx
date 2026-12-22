import { motion } from 'framer-motion'
import type { Modulo } from '../../types'

interface ModuloCardProps {
  modulo: Modulo
  modoOscuro: boolean
  onClick: () => void
}

export function ModuloCard({ modulo, modoOscuro, onClick }: ModuloCardProps) {
  return (
    <motion.button
      whileHover={{ translateY: -2 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`group w-full rounded-lg p-4 sm:p-6 text-left transition-all overflow-hidden relative ${
        modoOscuro ? 'bg-zinc-800 hover:bg-zinc-700' : 'bg-white hover:bg-zinc-50'
      } border ${modoOscuro ? 'border-zinc-700' : 'border-zinc-200'} shadow-sm hover:shadow-md`}
    >
      <div className="relative z-10">
        {/* Encabezado: Icono + Nombre */}
        <div className="flex items-start gap-3 mb-3">
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ background: modulo.color + '20' }}
          >
            <i className={`ti ${modulo.icono} text-lg`} style={{ color: modulo.color }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] mb-0.5" style={{ color: 'var(--neu-ink3)' }}>Área</p>
            <h3 className={`font-semibold text-sm leading-tight ${modoOscuro ? 'text-white' : 'text-zinc-900'}`}>
              {modulo.nombre}
            </h3>
          </div>
        </div>

        {/* Descripción */}
        <p
          className={`text-xs leading-relaxed mb-4 line-clamp-2 ${modoOscuro ? 'text-zinc-400' : 'text-zinc-600'}`}
        >
          {modulo.descripcion}
        </p>

        {/* Pie */}
        <div className="flex items-center justify-between">
          <span className={`text-xs ${modoOscuro ? 'text-zinc-400' : 'text-zinc-600'}`}>Área de consulta</span>
          <div
            className={`w-5 h-5 rounded-full flex items-center justify-center transition-transform group-hover:translate-x-1 ${
              modoOscuro ? 'bg-zinc-700' : 'bg-zinc-100'
            }`}
            style={{ borderColor: modulo.color }}
          >
            <i className="ti ti-arrow-right text-[10px]" style={{ color: modulo.color }} />
          </div>
        </div>
      </div>
    </motion.button>
  )
}
