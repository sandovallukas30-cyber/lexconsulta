import { AnimatePresence } from 'framer-motion'
import { useCuenta } from '../../store/useCuenta'
import { AvatarUsuario } from './AvatarUsuario'
import { AvatarAnimal } from './AvatarAnimal'
import { ContenidoModalCuenta } from './ventanas'
import { useAjustes } from '../../store/useAjustes'
import { useStore } from '../../store/useStore'

/** Botón de la cuenta (al pie del menú lateral): «Entrar» o la foto de la cuenta. `compacto` = solo ícono. */
export function BotonCuenta({ compacto = false, fila = false }: { compacto?: boolean; fila?: boolean }) {
  const perfil = useCuenta((s) => s.perfil)
  const listo = useCuenta((s) => s.listo)
  const abrir = useCuenta((s) => s.abrirModal)
  const animal = useAjustes((s) => s.avatarAnimal)
  const abrirConfiguracion = useStore((s) => s.abrirAcerca)
  // sin cuenta pero con un animal elegido: el animal es tu foto y lleva a tu perfil (ahí también se puede entrar)
  if (fila && !compacto && (perfil || animal)) {
    return (
      <button onClick={() => (perfil ? abrir() : abrirConfiguracion('perfil'))} aria-label={perfil ? `Tu cuenta: ${perfil.nombre}` : 'Tu perfil'} className="sin-neu sin-tactil w-full flex items-center gap-3 rounded-[20px] px-2 py-1.5 text-left hover:bg-[color-mix(in_srgb,var(--neu-card)_55%,transparent)]">
        {perfil ? <AvatarUsuario nombre={perfil.nombre} url={perfil.avatar} /> : <AvatarAnimal id={animal!} />}
        <span className="min-w-0">
          <span className="block text-[15px] font-semibold truncate" style={{ color: 'var(--neu-ink)' }}>{perfil ? perfil.nombre : 'Tu perfil'}</span>
          <span className="block text-[13px] truncate" style={{ color: 'var(--neu-ink3)' }}>Estudiante de Derecho</span>
        </span>
      </button>
    )
  }
  if (!perfil && animal) {
    return (
      <button onClick={() => abrirConfiguracion('perfil')} aria-label="Tu perfil" title="Tu perfil" className="sin-neu sin-tactil rounded-full p-0.5" style={{ boxShadow: 'var(--neu-chica)' }}>
        <AvatarAnimal id={animal} />
      </button>
    )
  }
  if (!listo) return null
  return perfil ? (
    <button onClick={abrir} aria-label={`Tu cuenta: ${perfil.nombre}`} title={perfil.nombre} className="sin-neu sin-tactil rounded-full p-0.5" style={{ boxShadow: 'var(--neu-chica)' }}>
      <AvatarUsuario nombre={perfil.nombre} url={perfil.avatar} />
    </button>
  ) : (
    <button onClick={abrir} aria-label="Entrar a tu cuenta" title="Entrar a tu cuenta" className={`boton boton-suave ${compacto ? 'boton-icono' : 'boton-chico'}`}>
      <i className="ti ti-user-circle" aria-hidden="true" />
      {!compacto && ' Entrar'}
    </button>
  )
}

/** La salida se anima porque el contenido se desmonta dentro de AnimatePresence. */
export function ModalCuenta() {
  const abierto = useCuenta((s) => s.modalAbierto)
  return <AnimatePresence>{abierto && <ContenidoModalCuenta key="cuenta" alFallar={() => useCuenta.getState().cerrarModal()} />}</AnimatePresence>
}
