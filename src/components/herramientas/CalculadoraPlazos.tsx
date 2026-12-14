import { useMemo, useState } from 'react'
import { useStore } from '../../store/useStore'
import { avisar } from '../../store/useAvisos'
import { calcularPlazo, PLAZOS_FRECUENTES, REGLAS, type Regla, type Unidad } from '../../services/calculoPlazos'
import { isoLocal, PRIMER_ANIO, ULTIMO_ANIO } from '../../services/feriados'
import { CitaArticulo } from './comunes'
import { claseCampo, estiloCampo, estiloTarjeta } from './estilos'

const NOMBRE_UNIDAD: Record<Unidad, string> = { dias: 'días', meses: 'meses', anios: 'años' }

function fechaLarga(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(a, m - 1, d).toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

function fechaCorta(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(a, m - 1, d).toLocaleDateString('es-CL', { weekday: 'short', day: 'numeric', month: 'short' })
}

function cuantoFalta(iso: string): string {
  const dias = Math.round((Date.parse(iso) - Date.parse(isoLocal(new Date()))) / 86_400_000)
  if (dias === 0) return 'Vence hoy'
  if (dias < 0) return `Venció hace ${-dias} ${dias === -1 ? 'día' : 'días'}`
  return `Faltan ${dias} ${dias === 1 ? 'día' : 'días'} corridos`
}

export function CalculadoraPlazos() {
  const [frecuente, setFrecuente] = useState('')
  const [desde, setDesde] = useState(() => isoLocal(new Date()))
  const [cantidad, setCantidad] = useState('5')
  const [unidad, setUnidad] = useState<Unidad>('dias')
  const [regla, setRegla] = useState<Regla>('civil')
  const [extras, setExtras] = useState<string[]>([])
  const agregarTarea = useStore((s) => s.agregarTareaPlan)

  const elegido = PLAZOS_FRECUENTES.find((p) => p.id === frecuente)
  const info = REGLAS[regla]
  const r = useMemo(() => calcularPlazo({ desde, cantidad: Number(cantidad), unidad, regla, extras }), [desde, cantidad, unidad, regla, extras])
  const fueraDeRango = [desde, r?.vence].some((f) => f && (Number(f.slice(0, 4)) < PRIMER_ANIO || Number(f.slice(0, 4)) > ULTIMO_ANIO))

  const elegirFrecuente = (id: string) => {
    setFrecuente(id)
    const p = PLAZOS_FRECUENTES.find((x) => x.id === id)
    if (!p) return
    setCantidad(String(p.cantidad))
    setUnidad(p.unidad)
    setRegla(p.regla)
  }

  const cambiarRegla = (nueva: Regla) => {
    setRegla(nueva)
    setFrecuente('')
    if (!REGLAS[nueva].unidades.includes(unidad)) setUnidad('dias')
  }

  const guardar = () => {
    if (!r) return
    agregarTarea({ titulo: `Vence: ${elegido?.nombre ?? `plazo de ${cantidad} ${NOMBRE_UNIDAD[unidad]}`}`, ramoId: null, fecha: r.vence, prioridad: 'alta' })
    avisar.exito('Agregado a tus tareas')
  }

  const etiqueta = 'block text-[13px] font-bold mb-1'
  const tinta = { color: 'var(--neu-ink)' }
  const suave = { color: 'var(--neu-ink2)' }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl p-4 grid gap-3 sm:grid-cols-2" style={estiloTarjeta}>
        <label className="sm:col-span-2 min-w-0">
          <span className={etiqueta} style={tinta}>Plazo frecuente</span>
          <select value={frecuente} onChange={(e) => elegirFrecuente(e.target.value)} className={claseCampo} style={estiloCampo}>
            <option value="">Otro (lo defino yo)</option>
            {PLAZOS_FRECUENTES.map((p) => (
              <option key={p.id} value={p.id}>{p.nombre}</option>
            ))}
          </select>
        </label>
        <label className="min-w-0">
          <span className={etiqueta} style={tinta}>Notificación o hecho desde el que corre</span>
          <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className={claseCampo} style={estiloCampo} />
        </label>
        <div className="grid grid-cols-2 gap-2 min-w-0">
          <label className="min-w-0">
            <span className={etiqueta} style={tinta}>Cantidad</span>
            <input type="number" inputMode="numeric" min={1} value={cantidad} onChange={(e) => { setCantidad(e.target.value); setFrecuente('') }} className={claseCampo} style={estiloCampo} />
          </label>
          <label className="min-w-0">
            <span className={etiqueta} style={tinta}>Unidad</span>
            <select value={unidad} onChange={(e) => { setUnidad(e.target.value as Unidad); setFrecuente('') }} className={claseCampo} style={estiloCampo}>
              {info.unidades.map((u) => (
                <option key={u} value={u}>{NOMBRE_UNIDAD[u]}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="sm:col-span-2 min-w-0">
          <span className={etiqueta} style={tinta}>Cómo se cuenta</span>
          <select value={regla} onChange={(e) => cambiarRegla(e.target.value as Regla)} className={claseCampo} style={estiloCampo}>
            {(Object.keys(REGLAS) as Regla[]).map((k) => (
              <option key={k} value={k}>{REGLAS[k].nombre}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="rounded-2xl p-5" style={{ background: 'var(--pastel-cielo)' }} aria-live="polite">
        {r ? (
          <>
            <p className="text-[13px] font-bold" style={tinta}>El plazo vence el</p>
            <p className="text-[26px] sm:text-[30px] font-bold leading-tight first-letter:uppercase" style={tinta}>{fechaLarga(r.vence)}</p>
            <p className="text-[14px] mt-1" style={tinta}>{cuantoFalta(r.vence)}</p>
            {r.corridoDesde && (
              <p className="text-[14px] mt-2" style={tinta}>
                Caía el {fechaCorta(r.corridoDesde.fecha)} ({r.corridoDesde.motivo}), así que pasó al día siguiente que corresponde.
              </p>
            )}
            {r.avisoInhabil && <p className="text-[14px] mt-2" style={tinta}>Ojo: ese día es {r.avisoInhabil} y esta forma de contar no lo corre.</p>}
            <button onClick={guardar} className="boton boton-primario mt-3 min-h-11">
              <i className="ti ti-plus" aria-hidden="true" />
              Agregar a mis tareas
            </button>
          </>
        ) : (
          <p className="text-[15px]" style={tinta}>Completa la fecha y la cantidad para ver el vencimiento.</p>
        )}
      </div>

      <div className="rounded-2xl p-4 space-y-3" style={estiloTarjeta}>
        <p className="text-[14px]" style={tinta}>{info.explicacion}</p>
        {elegido?.aviso && <p className="text-[14px]" style={tinta}>{elegido.aviso}</p>}
        <div className="flex flex-wrap gap-2">
          {(elegido ? [elegido.ref, ...info.refs] : info.refs).map((ref) => (
            <CitaArticulo key={`${ref.codigo}${ref.articulo}`} {...ref} />
          ))}
        </div>

        {r && r.saltados.length > 0 && (
          <details>
            <summary className="cursor-pointer text-[14px] font-bold py-2" style={tinta}>Días que no se contaron ({r.saltados.length})</summary>
            <ul className="text-[13px] grid sm:grid-cols-2 gap-x-4" style={suave}>
              {r.saltados.slice(0, 120).map((s) => (
                <li key={s.fecha}>{fechaCorta(s.fecha)} — {s.motivo}</li>
              ))}
            </ul>
          </details>
        )}

        <details>
          <summary className="cursor-pointer text-[14px] font-bold py-2" style={tinta}>Agregar feriados extra (elecciones, regionales)</summary>
          <input
            type="date"
            aria-label="Feriado extra"
            className={`${claseCampo} sm:max-w-[220px]`}
            style={estiloCampo}
            value=""
            onChange={(e) => e.target.value && setExtras((x) => [...new Set([...x, e.target.value])].sort())}
          />
          <div className="flex flex-wrap gap-2 mt-2">
            {extras.map((f) => (
              <button key={f} onClick={() => setExtras((x) => x.filter((y) => y !== f))} className="boton boton-chico boton-suave min-h-10" aria-label={`Quitar ${f}`}>
                {fechaCorta(f)} <i className="ti ti-x" aria-hidden="true" />
              </button>
            ))}
          </div>
        </details>
      </div>

      {fueraDeRango && (
        <p className="text-[13px] px-1" style={tinta}>Para antes de {PRIMER_ANIO} o después de {ULTIMO_ANIO} faltan feriados: revisa el calendario.</p>
      )}
      <p className="text-[13px] px-1" style={suave}>
        Es una ayuda para estudiar. No considera suspensiones del procedimiento, ampliaciones ni feriado judicial: comprueba siempre el caso concreto.
      </p>
    </div>
  )
}
