import { obtenerCodigo, precargar } from './codigos'
import type { TarjetaDeMazo } from './mazoRepaso'
import { refDeTarjeta } from './repasoHoy'

/** Rellena la respuesta de las tarjetas que son artículos guardados, descargando los códigos que falten. Sin conexión
 *  la sesión se abre igual: esas tarjetas avisan que no se pudo cargar su texto. */
export async function conTexto(tarjetas: TarjetaDeMazo[]): Promise<TarjetaDeMazo[]> {
  const codigos = [...new Set(tarjetas.map((t) => refDeTarjeta(t.id)?.codigo).filter((c) => c !== undefined))]
  const faltan = codigos.filter((c) => !obtenerCodigo(c))
  if (faltan.length > 0) await precargar(faltan).catch(() => undefined)
  return tarjetas.map((t) => {
    const ref = refDeTarjeta(t.id)
    return ref ? { ...t, reverso: obtenerCodigo(ref.codigo)?.articulos.find((a) => a.a === ref.articulo)?.t ?? '' } : t
  })
}
