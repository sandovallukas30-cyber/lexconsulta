/** Interruptores del producto: lo que se muestra o no, sin tocar el resto del código. */

/** ¿Algún juego usa IA? No desde 2026-12-22: Pasapalabra, El Acusado y el Quiz se arman con el texto de la ley
 *  (services/bancoJuegos.ts). Hoy solo decide qué dicen los textos de privacidad; `api/anthropic.ts` sigue cerrado. */
export const JUEGOS_IA_ACTIVOS = false

/** Enlace de donación (Mercado Pago, Flow, Cafecito, etc.). Se define en Vercel como VITE_DONACION_URL.
 *  Sin valor, no se muestra ningún botón ni texto de donación. Solo se acepta https. */
const crudo = (import.meta.env.VITE_DONACION_URL as string | undefined)?.trim() ?? ''
export const DONACION_URL: string | null = /^https:\/\/[^\s]+$/i.test(crudo) ? crudo : null

/** Correo público de contacto: aparece en la política de privacidad y en los términos. */
export const CORREO_CONTACTO = 'primalex.contacto@gmail.com'
