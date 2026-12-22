// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { haySesionGuardada, vuelveDeEntrar } from './supabase'

describe('cuándo se carga la biblioteca de cuentas', () => {
  beforeEach(() => localStorage.clear())

  it('reconoce el regreso desde Google, Microsoft o el correo', () => {
    expect(vuelveDeEntrar('?code=abc', '')).toBe(true)
    expect(vuelveDeEntrar('?error=x&error_description=y', '')).toBe(true)
    expect(vuelveDeEntrar('', '#access_token=abc&type=magiclink')).toBe(true)
  })

  it('no confunde los enlaces propios de la app', () => {
    expect(vuelveDeEntrar('?codigo=civ&art=Art.+1545', '')).toBe(false)
    expect(vuelveDeEntrar('?sala=abc', '#mapa=xyz')).toBe(false)
    expect(vuelveDeEntrar('', '')).toBe(false)
  })

  it('detecta la sesión guardada, también si viene partida en trozos', () => {
    expect(haySesionGuardada()).toBe(false)
    localStorage.setItem('sb-abc-auth-token-code-verifier', 'v')
    expect(haySesionGuardada()).toBe(false)
    localStorage.setItem('sb-abc-auth-token.0', '{}')
    expect(haySesionGuardada()).toBe(true)
  })
})
