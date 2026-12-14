import { useHerramientas } from '../../store/useHerramientas'
import { useVigilancia } from '../../services/vigilanciaLey'
import { Segmentado } from '../ui/Segmentado'
import { CalculadoraPlazos } from '../herramientas/CalculadoraPlazos'
import { PlantillasEscritos } from '../herramientas/PlantillasEscritos'
import { CambiosLey } from '../herramientas/CambiosLey'

export function HerramientasView() {
  const pestana = useHerramientas((s) => s.pestana)
  const setPestana = useHerramientas((s) => s.setPestana)
  const cambios = useVigilancia((s) => s.cambios.length)

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6">
        <h1 className="titulo-pagina">Herramientas</h1>
        <p className="subtitulo-pagina">Plazos, escritos y los cambios en la ley que te tocan.</p>
        <div className="my-4">
          <Segmentado
            id="herramientas"
            etiqueta="Herramienta"
            llena
            valor={pestana}
            onChange={setPestana}
            opciones={[
              { valor: 'plazos', texto: 'Plazos' },
              { valor: 'escritos', texto: 'Escritos' },
              { valor: 'cambios', texto: cambios ? `Cambios (${cambios})` : 'Cambios' },
            ]}
          />
        </div>
        {pestana === 'plazos' ? <CalculadoraPlazos /> : pestana === 'escritos' ? <PlantillasEscritos /> : <CambiosLey />}
      </div>
    </div>
  )
}
