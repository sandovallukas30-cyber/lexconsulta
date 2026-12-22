import { perezoso } from './perezoso'

/** Ventanas de toda la app que no hacen falta para la primera pantalla. */
export const ModalConfiguracion = perezoso(() => import('./ModalConfiguracion').then((m) => m.ModalConfiguracion))
export const ModalCodigos = perezoso(() => import('./ModalCodigos').then((m) => m.ModalCodigos))
export const ContenidoModalCuenta = perezoso(() => import('./ContenidoModalCuenta').then((m) => m.ContenidoModalCuenta))
export const Omnibar = perezoso(() => import('./Omnibar').then((m) => m.Omnibar))
export const ModalImportarMapa = perezoso(() => import('./CompartirMapa').then((m) => m.ModalImportarMapa))

/** Con la app ya dibujada y en reposo se bajan las de uso común: abren al instante y quedan guardadas para sin conexión. */
export function precargarVentanas() {
  for (const v of [Omnibar, ModalConfiguracion, ModalCodigos, ContenidoModalCuenta]) v.precargar()
}
