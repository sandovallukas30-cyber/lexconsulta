import type { SupabaseClient } from '@supabase/supabase-js'
import { descargaEnFondo } from './descargaEnFondo'

/** Cliente de Supabase (cuentas y sincronización). Si faltan las variables de
 *  entorno —aún no se configuró el proyecto— vale null y la app funciona como
 *  siempre, sin cuentas: nada de esto aparece en pantalla. La «anon key» es
 *  pública por diseño (la seguridad la dan las reglas RLS de la base).
 *
 *  La biblioteca pesa ~200 KB, así que se descarga aparte y no retrasa la
 *  primera pantalla: se pide con `clienteSupabase()`. */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const clave = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const cuentasDisponibles = !!(url && clave)

let cliente: Promise<SupabaseClient> | null = null

export function clienteSupabase(): Promise<SupabaseClient | null> {
  if (!url || !clave) return Promise.resolve(null)
  cliente ??= descargaEnFondo(() => import('@supabase/supabase-js'))
    .then(({ createClient }) =>
      createClient(url, clave, {
        auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      })
    )
    .catch((e: unknown) => {
      cliente = null // sin conexión: el próximo intento vuelve a pedirla
      throw e
    })
  return cliente
}

/** La dirección trae la respuesta de Google, Microsoft o del enlace por correo. */
export function vuelveDeEntrar(busqueda: string, hash: string): boolean {
  const q = new URLSearchParams(busqueda)
  const h = new URLSearchParams(hash.replace(/^#/, ''))
  return q.has('code') || q.has('error_description') || h.has('access_token') || h.has('error_description')
}

/** Hay una sesión guardada en este dispositivo (Supabase la guarda como `sb-…-auth-token`). */
export function haySesionGuardada(): boolean {
  try {
    return Object.keys(localStorage).some((k) => k.startsWith('sb-') && k.includes('-auth-token') && !k.endsWith('code-verifier'))
  } catch {
    return false
  }
}
