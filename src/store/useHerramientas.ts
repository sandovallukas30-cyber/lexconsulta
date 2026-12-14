import { create } from 'zustand'

export type PestanaHerramientas = 'plazos' | 'escritos' | 'cambios'

/** Pestaña abierta en Herramientas (no se guarda): permite entrar directo desde otra pantalla. */
export const useHerramientas = create<{ pestana: PestanaHerramientas; setPestana: (p: PestanaHerramientas) => void }>()((set) => ({
  pestana: 'plazos',
  setPestana: (pestana) => set({ pestana }),
}))
