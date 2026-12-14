import { describe, expect, it } from 'vitest'
import { RUTAS, busquedaDeVista, esRutaConfiguracion, rutaConocida, tituloDeVista, vistaDeRuta } from './rutas'

describe('rutas de las secciones', () => {
  it('cada sección tiene su dirección y se reconoce de vuelta', () => {
    for (const [vista, ruta] of Object.entries(RUTAS)) expect(vistaDeRuta(ruta)).toBe(vista)
  })
  it('ignora barra final y mayúsculas', () => {
    expect(vistaDeRuta('/Tareas/')).toBe('tareas')
    expect(vistaDeRuta('/mapas-mentales')).toBe('mapasmentales')
  })
  it('«/» es conocida pero no es una sección; lo demás no existe', () => {
    expect(rutaConocida('/')).toBe(true)
    expect(vistaDeRuta('/')).toBeNull()
    expect(rutaConocida('/ruta-que-no-existe')).toBe(false)
  })
  it('las direcciones antiguas /modulos y /mis-ramos siguen llevando a Mis asignaturas', () => {
    expect(vistaDeRuta('/modulos')).toBe('modulos')
    expect(vistaDeRuta('/mis-ramos')).toBe('modulos')
    expect(rutaConocida('/mis-ramos')).toBe(true)
    expect(RUTAS.modulos).toBe('/mis-asignaturas')
  })
  it('/configuracion existe: abre la ventana de Configuración, sin ser una sección', () => {
    expect(rutaConocida('/configuracion')).toBe(true)
    expect(esRutaConfiguracion('/Configuracion/')).toBe(true)
    expect(vistaDeRuta('/configuracion')).toBeNull()
  })
  it('el título lleva el nombre de la sección', () => {
    expect(tituloDeVista('tareas')).toBe('Tareas · Prima Lex')
  })
  it('Mis asignaturas guarda la asignatura abierta en la dirección', () => {
    expect(busquedaDeVista('modulos', '', 'ramo-123')).toBe('?asignatura=ramo-123')
    expect(busquedaDeVista('modulos', '?asignatura=ramo-123', null)).toBe('')
  })
  it('cada sección deja fuera los datos de las otras y conserva lo demás', () => {
    expect(busquedaDeVista('explorador', '?codigo=civ&art=Art.+1&asignatura=x', 'x')).toBe('?codigo=civ&art=Art.+1')
    expect(busquedaDeVista('tareas', '?codigo=civ&art=Art.+1&consulta=abc', 'x')).toBe('?consulta=abc')
  })
})
