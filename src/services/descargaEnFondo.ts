let enCurso = 0

/** Descarga de código que nadie pidió con un toque (precargas, cuentas): si falla, no se le avisa a la persona. */
export async function descargaEnFondo<T>(bajar: () => Promise<T>): Promise<T> {
  enCurso++
  try {
    return await bajar()
  } finally {
    enCurso--
  }
}

export const hayDescargaEnFondo = () => enCurso > 0
