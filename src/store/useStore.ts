import { fusionarOficial } from '../services/compartirColeccion'
import { MAX_NOTA_ARTICULO, type NotaArticulo } from '../services/notasArticulo'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { crearAlmacenamiento } from './almacenamiento'
import { registrarUso } from '../services/uso'
import type { TemaColorId, EstiloColor } from '../theme'

// Devuelve el índice de la próxima letra "pendiente" del rosco, partiendo desde
// la posición actual + 1 y volviendo al principio si es necesario (rosco
// circular). Si no quedan pendientes, devuelve -1.
function siguienteIdx(rosco: { estado: string }[], desde: number): number {
  const n = rosco.length
  for (let i = 1; i <= n; i++) {
    const idx = (desde + i) % n
    if (rosco[idx].estado === 'pendiente' || rosco[idx].estado === 'pasada') return idx
  }
  return -1
}
import type {
  PerfilUsuario,
  VistaId,
  CodigoActivo,
  ConsultaHistorial,
  Favorito,
  Mensaje,
  Canvas,
  TareaPlan,
  PartidaPasapalabra,
  RecordPasapalabra,
  AreaPractica,
  PartidaAhorcado,
  RecordAhorcado,
  Coleccion,
  ArticuloColeccion,
  ColeccionCompartida,
  EstadoRepaso,
  TipoRelacion,
  RefArticuloColeccion,
  FuncionJuridica,
  MapaMental,
  TemaLectura,
  ProgresoModulo,
  DatosAcademicosModulo,
  SesionClase,
  EvaluacionModulo,
  TextoObligatorio,
  ApunteModulo,
  CuadernoApuntes,
  Ramo,
  BriefCaso,
  UnidadRamo,
  RegistroPrueba,
  CodigoTipo,
  EstadoTarjetaRepaso,
  PestanaConfig,
} from '../types'
import { siguienteEstado } from '../services/tarjetasApunte'
import { aplicarNota, notaDe } from '../services/repasoColeccion'
import { aplicarResultados, type ResultadoPrueba } from '../services/registroPrueba'
import type { NotaRepaso } from '../services/fsrs'
import { confirmarSalida } from '../services/guardiaCambios'
import { agregarActividadHoy, fechaLocalISO } from '../services/actividadEstudio'
import { sellarCambios } from '../services/sellarCambios'
import { aplicarResultadoPracticaATodos, aplicarResultadoQuizATodos } from '../services/progresoModulos'

interface AppState {
  perfil: PerfilUsuario
  vistaActiva: VistaId
  codigos: CodigoActivo[]
  historial: ConsultaHistorial[]
  favoritos: Favorito[]
  canvases: Canvas[]
  canvasActivoId: string | null
  mapasMentales: MapaMental[]
  /** No persistido — mismo patrón que canvasActivoId/coleccionActivaId. */
  mapaMentalActivoId: string | null
  colecciones: Coleccion[]
  coleccionActivaId: string | null
  /** Subrayados de texto dentro de un artículo (Explorador y fichas de
   * Colecciones comparten el mismo dato: es el mismo artículo). Clave
   * `${codigo}::${articulo}`, valor = lista de frases exactas resaltadas.
   * Frases (no posiciones de caracteres) a propósito: el texto oficial no
   * cambia, así que buscar la frase literal en el párrafo alcanza y evita
   * tener que recalcular offsets si el render divide el texto en incisos. */
  subrayados: Record<string, string[]>
  modoOscuro: boolean
  /** Tema propio del modo lectura del Explorador (claro/oscuro/papel) --
   * independiente de `modoOscuro`, para no forzar el resto de la app a
   * cambiar solo porque se prefiere leer en papel. */
  modoLecturaTema: TemaLectura
  sidebarColapsado: boolean
  /** Solo en móvil (< 768 px): el sidebar es un panel deslizable. No persistido. */
  menuMovilAbierto: boolean
  setMenuMovilAbierto: (abierto: boolean) => void
  modernizarLenguaje: boolean
  modalPerfilAbierto: boolean
  consultaActivaId: string | null
  codigoExploradorActivo: CodigoActivo['tipo'] | null
  codigoMapaActivo: CodigoActivo['tipo'] | null
  /** Artículo específico a seleccionar la próxima vez que Explorador monte
   * o reciba esto (lo consume y lo vuelve a null de inmediato). Necesario
   * para navegar a una referencia detectada en el texto ("ver artículo
   * 1698") desde CUALQUIER vista, no solo desde dentro del propio
   * Explorador — Colecciones no tiene forma de tocar el estado interno
   * (seleccionadoId es local a ExploradorInterno). */
  articuloExploradorPendiente: string | null

  /** Texto a buscar en el modo "Buscar por norma" de Plazos, dejado por
   * Situación al ofrecer "Calcular este plazo" sobre un plazo crítico del
   * diagnóstico -- incluye el nombre del código relacionado a la
   * situación para que el usuario encuentre rápido la norma exacta, ya
   * que `plazosCriticos` es texto libre sin estructura para autocompletar
   * cantidad/unidad con certeza. Mismo patrón que
   * articuloExploradorPendiente: se consume y se limpia de inmediato. */

  setPerfil: (perfil: PerfilUsuario) => void
  setVistaActiva: (vista: VistaId) => void
  toggleCodigo: (tipo: CodigoActivo['tipo']) => void
  agregarConsulta: (consulta: ConsultaHistorial) => void
  actualizarConsulta: (id: string, mensajes: Mensaje[]) => void
  eliminarConsulta: (id: string) => void
  valorarMensaje: (
    consultaId: string,
    mensajeId: string,
    valoracion: 'util' | 'no_util' | null,
    comentario?: string
  ) => void
  agregarFavorito: (favorito: Favorito) => void
  eliminarFavorito: (id: string) => void
  guardarCanvas: (canvas: Canvas) => void
  actualizarCanvas: (id: string, cambios: Partial<Canvas>) => void
  eliminarCanvas: (id: string) => void
  setCanvasActivo: (id: string | null) => void
  crearMapaMental: (titulo: string) => string
  renombrarMapaMental: (id: string, titulo: string) => void
  actualizarMapaMental: (id: string, cambios: Partial<MapaMental>) => void
  eliminarMapaMental: (id: string) => void
  setMapaMentalActivo: (id: string | null) => void
  crearColeccion: (titulo: string) => string
  renombrarColeccion: (id: string, titulo: string) => void
  eliminarColeccion: (id: string) => void
  setColeccionActiva: (id: string | null) => void
  agregarArticuloAColeccion: (id: string, articulo: ArticuloColeccion) => void
  quitarArticuloDeColeccion: (id: string, articulo: ArticuloColeccion) => void
  moverArticuloColeccion: (id: string, indice: number, direccion: -1 | 1) => void
  agregarSubrayado: (codigo: CodigoActivo['tipo'], articulo: string, frase: string) => void
  quitarSubrayado: (codigo: CodigoActivo['tipo'], articulo: string, frase: string) => void
  marcarEstadoArticulo: (id: string, ref: { codigo: CodigoActivo['tipo']; articulo: string }, estado: EstadoRepaso) => void
  guardarNotaArticulo: (id: string, ref: { codigo: CodigoActivo['tipo']; articulo: string }, nota: string) => void
  /** Repetición espaciada (Leitner de 5 cajas) para un artículo de una
   * colección: "sabia" sube una caja (y empuja proximoRepaso más lejos),
   * "no_sabia" vuelve a la caja 1 (repasar mañana). Independiente de
   * `estado` (esa sigue siendo la autoevaluación manual de siempre). */
  registrarRepaso: (
    id: string,
    ref: { codigo: CodigoActivo['tipo']; articulo: string },
    resultado: 'sabia' | 'no_sabia' | NotaRepaso
  ) => void
  /** Crea una Colección nueva a partir de un link/archivo compartido (ver
   * services/compartirColeccion.ts) — id y fechas propias, para que nunca
   * choque con una colección que el usuario ya tenía. Devuelve el id nuevo. */
  importarColeccion: (compartida: ColeccionCompartida) => string
  /** Colección recibida por link o archivo que espera la confirmación de la persona (la muestra App). No se guarda. */
  coleccionPorImportar: ColeccionCompartida | null
  setColeccionPorImportar: (c: ColeccionCompartida | null) => void
  /** Publica la colección como «del curso»: la primera vez le da un origen; cada vez sube la versión. */
  publicarColeccion: (id: string, datos: { curso: string; autor?: string }) => void
  quitarPublicacionColeccion: (id: string) => void
  /** Pone al día una colección del curso con una versión nueva, conservando tu progreso (ver fusionarOficial). */
  actualizarColeccionOficial: (id: string, compartida: ColeccionCompartida) => void
  /** Vincula (o, con null, desvincula) una Colección con un Mapa mental
   * sobre el mismo tema — ver Coleccion.mapaMentalVinculado. */
  vincularMapaMental: (coleccionId: string, mapaMentalId: string | null) => void
  /** EXPERIMENTAL (rama experimento-visualizacion): no existe en main. */
  moverArticuloPosicionLibre: (id: string, ref: { codigo: CodigoActivo['tipo']; articulo: string }, posicion: { x: number; y: number }) => void
  crearConexionColeccion: (id: string, desde: RefArticuloColeccion, hasta: RefArticuloColeccion, tipo: TipoRelacion) => void
  eliminarConexionColeccion: (id: string, conexionId: string) => void
  asignarFuncionArticulo: (id: string, ref: RefArticuloColeccion, funcion: FuncionJuridica | undefined) => void
  crearGrupoColeccion: (id: string, titulo: string, articulos: RefArticuloColeccion[]) => void
  eliminarGrupoColeccion: (id: string, grupoId: string) => void
  organizarPorConexiones: (id: string, posiciones: { ref: RefArticuloColeccion; posicion: { x: number; y: number } }[]) => void
  toggleModoOscuro: () => void
  setModoLecturaTema: (tema: TemaLectura) => void
  toggleSidebar: () => void
  toggleModernizar: () => void
  setCodigoExplorador: (tipo: CodigoActivo['tipo'] | null) => void
  /** Cambia a la vista Explorador, con el código y artículo indicados ya
   * seleccionados — el "ir a" detrás de una referencia detectada en el
   * texto de otro artículo. */
  abrirArticuloEnExplorador: (codigo: CodigoActivo['tipo'], articulo: string) => void
  limpiarArticuloExploradorPendiente: () => void
  setCodigoMapa: (tipo: CodigoActivo['tipo'] | null) => void
  abrirModalPerfil: () => void
  cerrarModalPerfil: () => void
  acercaAbierto: boolean
  acercaPestana: PestanaConfig
  abrirAcerca: (pestana?: PestanaConfig) => void
  cerrarAcerca: () => void
  partidaPasapalabra: PartidaPasapalabra | null
  iniciarPartidaPasapalabra: (partida: PartidaPasapalabra) => void
  responderLetraActual: (resp: string, correcta: boolean) => void
  pasarLetraActual: () => void
  pausarPartidaPasapalabra: () => void
  retomarPartidaPasapalabra: () => void
  finalizarPartidaPasapalabra: () => void
  abandonarPartidaPasapalabra: () => void
  decrementarTiempoPasapalabra: (segundos: number) => void
  recordsPasapalabra: Partial<Record<AreaPractica, RecordPasapalabra>>
  usarPistaPasapalabra: () => void
  registrarRecordSiCorresponde: () => void
  partidaAhorcado: PartidaAhorcado | null
  statsAhorcado: Partial<Record<AreaPractica, RecordAhorcado>>
  iniciarPartidaAhorcado: (partida: PartidaAhorcado) => void
  intentarLetraAhorcado: (letra: string) => void
  abandonarPartidaAhorcado: () => void
  registrarStatsAhorcadoSiCorresponde: () => void
  /** Quiz Jurídico no guarda su partida en el store (vive en el hook local
   * useDestello) ni tiene stats propios -- solo aporta al dominio de
   * Módulos cuando termina una ronda. */
  registrarProgresoQuiz: (codigo: CodigoTipo, aciertos: number, errores: number) => void
  temaColor: TemaColorId
  setTemaColor: (id: TemaColorId) => void
  estiloColor: EstiloColor
  setEstiloColor: (estilo: EstiloColor) => void
  omnibarAbierto: boolean
  setOmnibarAbierto: (abierto: boolean) => void
  rightSidebarAbierto: boolean
  toggleRightSidebar: () => void
  visitadosRecientes: Array<{ articulo: string; codigo: CodigoActivo['tipo']; timestamp: number }>
  agregarVisitado: (articulo: string, codigo: CodigoActivo['tipo']) => void

  // Autenticación
  consultasRestantes: number | null
  fechaConsultas: string | null // YYYY-MM-DD del día en que se guardó el contador
  setConsultasRestantes: (n: number) => void

  /** Progreso del usuario en cada Módulo académico (vista "Módulos"),
   * indexado por Modulo['id']. Ausente = 0% dominio, sin actividad aún. */
  progresoModulos: Record<string, ProgresoModulo>
  registrarProgresoModulo: (moduloId: string, cambios: Partial<Omit<ProgresoModulo, 'moduloId'>>) => void

  /** Módulo cuyo detalle académico está abierto en la vista "Módulos" (null =
   * se muestra el grid de tarjetas). Vive acá, no como estado local del
   * componente, por el mismo motivo que coleccionActivaId/canvasActivoId. */
  moduloActivoId: string | null
  setModuloActivo: (id: string | null) => void

  /** Apunte a abrir en Modo Lectura la próxima vez que se monte su pestaña
   *  (desde el buscador del Omnibar). No persistido; se consume y se limpia.
   *  `resaltar` = texto buscado, para saltar a la primera coincidencia. */
  apuntePendiente: { moduloId: string; apunteId: string; resaltar?: string; editar?: boolean } | null
  abrirApunte: (moduloId: string, apunteId: string, resaltar?: string, editar?: boolean) => void
  limpiarApuntePendiente: () => void

  /** Espacio de estudio personal por Módulo: clases, evaluaciones,
   * bibliografía y apuntes propios del usuario -- vacío por defecto, sin
   * datos de fábrica. Cada setter reemplaza la lista completa; el
   * componente arma el array (agregar/editar/eliminar) y lo pasa entero. */
  academicoModulos: Record<string, DatosAcademicosModulo>
  setClasesModulo: (moduloId: string, clases: SesionClase[]) => void
  setEvaluacionesModulo: (moduloId: string, evaluaciones: EvaluacionModulo[]) => void
  setTextosModulo: (moduloId: string, textos: TextoObligatorio[]) => void
  setApuntesModulo: (moduloId: string, apuntes: ApunteModulo[]) => void
  setCuadernosModulo: (moduloId: string, cuadernos: CuadernoApuntes[]) => void
  setBriefsModulo: (moduloId: string, briefs: BriefCaso[]) => void
  setUnidadesModulo: (moduloId: string, unidades: UnidadRamo[]) => void

  /** Ramos que el usuario cursa (metadata real de curso -- profesor,
   *  horario, semestre), cada uno vinculado a uno o más Módulos. */
  ramos: Ramo[]
  /** Tareas del plan personal (vista Tareas y Hoy). */
  tareasPlan: TareaPlan[]
  /** Otra vista (Hoy) pide que Módulos abra directo el alta de ramo. No se persiste. */
  nuevoRamoPendiente: boolean
  pedirNuevoRamo: () => void
  limpiarNuevoRamo: () => void
  agregarTareaPlan: (t: Pick<TareaPlan, 'titulo' | 'ramoId' | 'fecha' | 'prioridad'> & Partial<Pick<TareaPlan, 'subtareas' | 'origen'>>) => string
  actualizarTareaPlan: (id: string, cambios: Partial<Omit<TareaPlan, 'id'>>) => void
  alternarTareaPlan: (id: string) => void
  eliminarTareaPlan: (id: string) => TareaPlan | null
  restaurarTareaPlan: (t: TareaPlan) => void
  crearRamo: (ramo: Omit<Ramo, 'id'>) => string
  actualizarRamo: (id: string, cambios: Partial<Omit<Ramo, 'id'>>) => void
  /** Elimina el Ramo Y sus datos académicos (clases, apuntes...) --
   *  antes quedaban huérfanos en academicoModulos[ramo.id], sin forma de
   *  llegar a ellos desde la UI. Devuelve lo borrado para poder deshacer. */
  eliminarRamo: (id: string) => { ramo: Ramo; datos?: DatosAcademicosModulo } | null
  /** Deshacer de eliminarRamo: vuelve a insertar el Ramo y sus datos. */
  restaurarRamo: (ramo: Ramo, datos?: DatosAcademicosModulo) => void
  /** Deshacer de eliminarColeccion / eliminarMapaMental: reinsertar tal cual. */
  restaurarColeccion: (coleccion: Coleccion) => void
  restaurarMapaMental: (mapa: MapaMental) => void

  /** Días (YYYY-MM-DD, hora local) en que hubo alguna actividad de estudio
   *  -- repasar una tarjeta, tocar el contenido académico de un módulo, o
   *  terminar una partida de Práctica. Alimenta la racha del Dashboard
   *  "Hoy" (ver services/actividadEstudio.ts); no es un registro fino de
   *  qué se hizo, solo de qué días hubo actividad. */
  diasActividadEstudio: string[]

  /** Progreso del repaso de tarjetas de apuntes (B5), por id de tarjeta. */
  repasoApuntes: Record<string, EstadoTarjetaRepaso>
  registrarRepasoTarjeta: (id: string, nota: NotaRepaso) => void
  /** Errores y aciertos del modo prueba, por id de pregunta. */
  erroresPrueba: Record<string, RegistroPrueba>
  registrarPrueba: (items: ResultadoPrueba[]) => void
  borrarRegistroPrueba: (ids?: string[]) => void

  /** Hasta dónde se leyó cada apunte (0-1 del alto total), para ofrecer
   *  "Retomar donde quedaste" (C1). Antes vivía suelto en localStorage con
   *  una clave por apunte: no iba en el respaldo. */
  posicionLectura: Record<string, { ratio: number; fecha: number }>
  guardarPosicionLectura: (apunteId: string, ratio: number) => void
  /** «Mi nota» sobre un artículo de un código (clave: `codigo:articulo`). Texto vacío la borra. */
  notasArticulo: Record<string, NotaArticulo>
  guardarNotaPropia: (clave: string, texto: string) => void
  /** Último artículo abierto en cada código del Explorador (C7): al volver a
   *  un código se retoma ahí y no en el Art. 1. */
  ultimoArticuloExplorador: Partial<Record<CodigoActivo['tipo'], string>>
  recordarArticuloExplorador: (tipo: CodigoActivo['tipo'], articulo: string) => void
}

const datosAcademicosVacios: DatosAcademicosModulo = { clases: [], evaluaciones: [], textos: [], apuntes: [], cuadernos: [], briefs: [] }

const codigosIniciales: CodigoActivo[] = [
  { tipo: 'con', nombre: 'Constitución Política', nombreCorto: 'Constitución', descripcion: 'Carta fundamental de la República', categoria: 'fundamentales', activo: true, cargado: true },
  { tipo: 'civ', nombre: 'Código Civil', nombreCorto: 'Civil', descripcion: 'Relaciones civiles, contratos, propiedad y familia', categoria: 'sustantivos', activo: true, cargado: true },
  { tipo: 'pen', nombre: 'Código Penal', nombreCorto: 'Penal', descripcion: 'Delitos y penas correspondientes', categoria: 'sustantivos', activo: true, cargado: true },
  { tipo: 'lab', nombre: 'Código del Trabajo', nombreCorto: 'Trabajo', descripcion: 'Legislación laboral y derechos de los trabajadores', categoria: 'sustantivos', activo: true, cargado: true },
  { tipo: 'tri', nombre: 'Código Tributario', nombreCorto: 'Tributario', descripcion: 'Impuestos y obligaciones fiscales', categoria: 'sustantivos', activo: true, cargado: true },
  { tipo: 'com', nombre: 'Código de Comercio', nombreCorto: 'Comercio', descripcion: 'Actividades comerciales y sociedades', categoria: 'sustantivos', activo: true, cargado: true },
  { tipo: 'agu', nombre: 'Código de Aguas', nombreCorto: 'Aguas', descripcion: 'Uso y administración de recursos hídricos', categoria: 'sustantivos', activo: true, cargado: true },
  { tipo: 'san', nombre: 'Código Sanitario', nombreCorto: 'Sanitario', descripcion: 'Salud pública, productos farmacéuticos, ejercicio de profesiones de la salud y servicios sanitarios', categoria: 'sustantivos', activo: true, cargado: true },
  { tipo: 'min', nombre: 'Código de Minería', nombreCorto: 'Minería', descripcion: 'Explotación y regulación de recursos mineros', categoria: 'sustantivos', activo: true, cargado: true },
  { tipo: 'pci', nombre: 'Código de Procedimiento Civil', nombreCorto: 'Proc. Civil', descripcion: 'Normas sobre procesos judiciales civiles', categoria: 'procedimentales', activo: true, cargado: true },
  { tipo: 'ppe', nombre: 'Código Procesal Penal', nombreCorto: 'Proc. Penal', descripcion: 'Reglas de los procesos penales', categoria: 'procedimentales', activo: true, cargado: true },
  { tipo: 'pad', nombre: 'Ley 19.880 - Bases del Procedimiento Administrativo', nombreCorto: 'Proc. Admin.', descripcion: 'Reglas que rigen los actos de los órganos del Estado y su relación con los ciudadanos', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'cot', nombre: 'Código Orgánico de Tribunales', nombreCorto: 'Orgánico Tribunales', descripcion: 'Organización y atribuciones de los tribunales chilenos', categoria: 'procedimentales', activo: true, cargado: true },
  { tipo: 'mil', nombre: 'Código de Justicia Militar', nombreCorto: 'Justicia Militar', descripcion: 'Organización de los tribunales militares, delitos y procedimientos en las Fuerzas Armadas y de Orden', categoria: 'procedimentales', activo: true, cargado: true },
  { tipo: 'acc', nombre: 'Ley 16.744 - Accidentes del Trabajo y Enfermedades Profesionales', nombreCorto: 'Accidentes del Trabajo', descripcion: 'Seguro social obligatorio: mutuales, prestaciones, prevención e indemnizaciones', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'dro', nombre: 'Ley 20.000 - Sanciona el Tráfico Ilícito de Estupefacientes', nombreCorto: 'Ley de Drogas', descripcion: 'Tipifica y sanciona delitos sobre estupefacientes y sustancias sicotrópicas', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'kar', nombre: 'Ley 21.643 - Ley Karin (acoso y violencia laboral)', nombreCorto: 'Ley Karin', descripcion: 'Modifica el Código del Trabajo y estatutos administrativos para prevenir y sancionar acoso laboral, sexual y violencia en el trabajo', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'ins', nombre: 'Ley 20.720 - Reorganización y Liquidación (Insolvencia)', nombreCorto: 'Insolvencia', descripcion: 'Procedimientos concursales de reorganización y liquidación de empresas y personas deudoras', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'fam', nombre: 'Ley 19.968 - Tribunales de Familia', nombreCorto: 'Tribunales de Familia', descripcion: 'Crea los tribunales de familia y regula los procedimientos en materia de familia, alimentos, cuidado personal y VIF', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'trn', nombre: 'Ley 20.285 - Acceso a la Información Pública (Transparencia)', nombreCorto: 'Transparencia', descripcion: 'Principio de transparencia, derecho de acceso a la información de los órganos del Estado, Consejo para la Transparencia', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'rpa', nombre: 'Ley 20.084 - Responsabilidad Penal Adolescente', nombreCorto: 'Resp. Penal Adolescente', descripcion: 'Sistema especial de responsabilidad penal para adolescentes mayores de 14 y menores de 18 años', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'pdc', nombre: 'Pacto Internacional de Derechos Civiles y Políticos', nombreCorto: 'Pacto Civiles y Políticos', descripcion: 'Tratado internacional de DDHH ratificado por Chile; en virtud del Art. 5° inc. 2° de la Constitución integra el bloque de constitucionalidad', categoria: 'tratados', activo: true, cargado: true },
  { tipo: 'pde', nombre: 'Pacto Internacional de Derechos Económicos, Sociales y Culturales', nombreCorto: 'Pacto DESC', descripcion: 'Tratado internacional de DDHH (PIDESC) ratificado por Chile; reconoce derechos al trabajo, salud, educación, alimentación, vivienda y cultura', categoria: 'tratados', activo: true, cargado: true },
  { tipo: 'aap', nombre: 'Auto Acordado sobre Tramitación del Recurso de Protección', nombreCorto: 'Auto Ac. Protección', descripcion: 'Corte competente, plazo, admisibilidad, informe, prueba, fallo y apelación del recurso de protección (Acta 94-2015 de la Corte Suprema)', categoria: 'procedimentales', activo: true, cargado: true },
  { tipo: 'cns', nombre: 'Ley 19.496 - Protección de los Derechos de los Consumidores', nombreCorto: 'Consumidor', descripcion: 'Derechos y deberes de consumidores y proveedores, garantía legal, SERNAC y procedimientos de reclamo', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'mat', nombre: 'Ley 19.947 - Nueva Ley de Matrimonio Civil', nombreCorto: 'Matrimonio Civil', descripcion: 'Requisitos y celebración del matrimonio, separación, nulidad, divorcio y compensación económica', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'ali', nombre: 'Ley 14.908 - Abandono de Familia y Pago de Pensiones Alimenticias', nombreCorto: 'Pensiones de Alimentos', descripcion: 'Juicio de alimentos, apremios, Registro Nacional de Deudores y pago efectivo de pensiones', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'vif', nombre: 'Ley 20.066 - Violencia Intrafamiliar', nombreCorto: 'Violencia Intrafamiliar', descripcion: 'Prevención, sanción y reparación de la violencia intrafamiliar; delito de maltrato habitual', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'fil', nombre: 'Ley 19.585 - Modifica el Código Civil en materia de Filiación', nombreCorto: 'Filiación', descripcion: 'Reforma de 1998 que iguala a todos los hijos y modifica el Código Civil en materia de filiación', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'soc', nombre: 'Ley 18.046 - Sociedades Anónimas', nombreCorto: 'Sociedades Anónimas', descripcion: 'Constitución, administración, juntas de accionistas, fusión y disolución de sociedades anónimas', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'mvl', nombre: 'Ley 18.045 - Mercado de Valores', nombreCorto: 'Mercado de Valores', descripcion: 'Oferta pública de valores, emisores, intermediarios, información privilegiada y fiscalización de la CMF', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'pvp', nombre: 'Ley 19.628 - Protección de la Vida Privada (datos personales)', nombreCorto: 'Vida Privada', descripcion: 'Tratamiento de datos personales, derechos del titular y registros de datos (ley \'Dicom\')', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'rpj', nombre: 'Ley 20.393 - Responsabilidad Penal de las Personas Jurídicas', nombreCorto: 'Resp. Penal P. Jurídicas', descripcion: 'Delitos por los que responden las personas jurídicas, modelos de prevención y penas aplicables', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'dec', nombre: 'Ley 21.595 - Delitos Económicos', nombreCorto: 'Delitos Económicos', descripcion: 'Categorías de delitos económicos, reglas especiales de determinación de penas y delitos ambientales', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'pns', nombre: 'Ley 18.216 - Penas Sustitutivas', nombreCorto: 'Penas Sustitutivas', descripcion: 'Remisión condicional, reclusión parcial, libertad vigilada, prestación de servicios en beneficio de la comunidad y expulsión', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'dsc', nombre: 'Ley 20.609 - Medidas contra la Discriminación', nombreCorto: 'Antidiscriminación', descripcion: 'Acción de no discriminación arbitraria (\'Ley Zamudio\') y agravante penal por discriminación', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'mas', nombre: 'Ley 21.020 - Tenencia Responsable de Mascotas y Animales de Compañía', nombreCorto: 'Tenencia de Mascotas', descripcion: 'Obligaciones de los tenedores de mascotas, registro, microchip, perros potencialmente peligrosos y sanciones', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'soa', nombre: 'Ley 18.490 - Seguro Obligatorio de Accidentes Personales (SOAP)', nombreCorto: 'SOAP', descripcion: 'Seguro obligatorio de accidentes personales por circulación de vehículos motorizados', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'trt', nombre: 'Ley 18.290 - Ley de Tránsito', nombreCorto: 'Tránsito', descripcion: 'Licencias de conducir, normas de circulación, infracciones, responsabilidad y delitos del tránsito', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'amb', nombre: 'Ley 19.300 - Bases Generales del Medio Ambiente', nombreCorto: 'Medio Ambiente', descripcion: 'Evaluación de impacto ambiental, normas de calidad, responsabilidad por daño ambiental y Superintendencia del Medio Ambiente', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'tam', nombre: 'Ley 20.600 - Tribunales Ambientales', nombreCorto: 'Tribunales Ambientales', descripcion: 'Organización, competencia y procedimientos de los tribunales ambientales', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'bga', nombre: 'Ley 18.575 - LOC de Bases Generales de la Administración del Estado', nombreCorto: 'Bases Adm. del Estado', descripcion: 'Principios de la Administración del Estado, carrera funcionaria y probidad administrativa', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'est', nombre: 'Ley 18.834 - Estatuto Administrativo', nombreCorto: 'Estatuto Administrativo', descripcion: 'Ingreso, derechos, deberes, responsabilidad administrativa y cese de funciones de los funcionarios públicos', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'emu', nombre: 'Ley 18.883 - Estatuto Administrativo de Funcionarios Municipales', nombreCorto: 'Estatuto Municipal', descripcion: 'Carrera, derechos, obligaciones y responsabilidad de los funcionarios municipales', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'mun', nombre: 'Ley 18.695 - LOC de Municipalidades', nombreCorto: 'Municipalidades', descripcion: 'Funciones y atribuciones municipales, alcalde, concejo municipal y participación ciudadana', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'arr', nombre: 'Ley 18.101 - Arrendamiento de Predios Urbanos', nombreCorto: 'Arrendamiento Urbano', descripcion: 'Arrendamiento de bienes raíces urbanos: desahucio, restitución, rentas y procedimiento', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'cop', nombre: 'Ley 21.442 - Nueva Ley de Copropiedad Inmobiliaria', nombreCorto: 'Copropiedad', descripcion: 'Condominios, bienes comunes, administración, asambleas y gastos comunes', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'pin', nombre: 'Ley 17.336 - Propiedad Intelectual', nombreCorto: 'Propiedad Intelectual', descripcion: 'Derecho de autor, derechos conexos, excepciones y sanciones', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'pid', nombre: 'Ley 19.039 - Propiedad Industrial', nombreCorto: 'Propiedad Industrial', descripcion: 'Marcas, patentes, modelos de utilidad, diseños industriales e indicaciones geográficas', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'dis', nombre: 'Ley 20.422 - Igualdad de Oportunidades e Inclusión Social de Personas con Discapacidad', nombreCorto: 'Inclusión Discapacidad', descripcion: 'Igualdad de oportunidades, accesibilidad, ajustes necesarios y registro de personas con discapacidad', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'fel', nombre: 'Ley 19.799 - Documentos Electrónicos y Firma Electrónica', nombreCorto: 'Firma Electrónica', descripcion: 'Validez de documentos y firma electrónica, firma avanzada y prestadores de certificación', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'tde', nombre: 'Ley 21.180 - Transformación Digital del Estado', nombreCorto: 'Transformación Digital', descripcion: 'Procedimientos administrativos electrónicos: expediente electrónico, notificaciones y documentos digitales', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'ind', nombre: 'Ley 19.253 - Protección, Fomento y Desarrollo de los Indígenas', nombreCorto: 'Ley Indígena', descripcion: 'Reconocimiento de los pueblos indígenas, tierras y aguas indígenas, CONADI y áreas de desarrollo', categoria: 'especiales', activo: true, cargado: true },
  { tipo: 'cng', nombre: 'Ley 18.918 - LOC del Congreso Nacional', nombreCorto: 'Congreso Nacional', descripcion: 'Organización del Congreso, tramitación de proyectos de ley, probidad y comisiones investigadoras', categoria: 'especiales', activo: true, cargado: true },
]

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      perfil: null,
      vistaActiva: 'hoy',
      codigos: codigosIniciales,
      historial: [],
      favoritos: [],
      canvases: [],
      canvasActivoId: null,
      mapasMentales: [],
      mapaMentalActivoId: null,
      colecciones: [],
      subrayados: {},
      coleccionActivaId: null,
      modoOscuro: false,
      modoLecturaTema: 'claro',
      // en tablet (menos de 1280 px) el menú arranca compacto para dejar sitio al contenido; se puede abrir con el botón
      sidebarColapsado: typeof window !== 'undefined' && window.innerWidth < 1280,
      menuMovilAbierto: false,
      modernizarLenguaje: false,
      modalPerfilAbierto: false,
      acercaAbierto: false,
      acercaPestana: 'perfil',
      partidaPasapalabra: null,
      recordsPasapalabra: {},
      partidaAhorcado: null,
      statsAhorcado: {},
      temaColor: 'lex' as TemaColorId,
      estiloColor: 'degradado' as EstiloColor,
      consultaActivaId: null,
      codigoExploradorActivo: null,
      articuloExploradorPendiente: null,
      codigoMapaActivo: null,
      omnibarAbierto: false,
      rightSidebarAbierto: false,
      visitadosRecientes: [],
      consultasRestantes: null,
      fechaConsultas: null,
      progresoModulos: {},
      moduloActivoId: null,
      apuntePendiente: null,
      academicoModulos: {},
      ramos: [],
      tareasPlan: [],
      nuevoRamoPendiente: false,
      pedirNuevoRamo: () => set({ nuevoRamoPendiente: true, vistaActiva: 'modulos', moduloActivoId: null }),
      limpiarNuevoRamo: () => set({ nuevoRamoPendiente: false }),
      agregarTareaPlan: (t) => {
        registrarUso('tarea.crear')
        const id = crypto.randomUUID()
        const ahora = Date.now()
        set((s) => ({
          tareasPlan: [{ subtareas: [], ...t, id, hecha: false, hechaEn: null, creada: ahora, actualizada: ahora }, ...s.tareasPlan],
        }))
        return id
      },
      actualizarTareaPlan: (id, cambios) =>
        set((s) => ({
          tareasPlan: s.tareasPlan.map((t) => (t.id === id ? { ...t, ...cambios, actualizada: Date.now() } : t)),
        })),
      alternarTareaPlan: (id) =>
        set((s) => {
          const t = s.tareasPlan.find((x) => x.id === id)
          if (!t) return {}
          const hecha = !t.hecha
          return {
            tareasPlan: s.tareasPlan.map((x) =>
              x.id === id ? { ...x, hecha, hechaEn: hecha ? fechaLocalISO(new Date()) : null, actualizada: Date.now() } : x
            ),
            // terminar una tarea cuenta como día de estudio (racha)
            ...(hecha ? { diasActividadEstudio: agregarActividadHoy(s.diasActividadEstudio) } : {}),
          }
        }),
      eliminarTareaPlan: (id) => {
        const t = get().tareasPlan.find((x) => x.id === id) ?? null
        if (t) set((s) => ({ tareasPlan: s.tareasPlan.filter((x) => x.id !== id) }))
        return t
      },
      restaurarTareaPlan: (t) =>
        set((s) => ({ tareasPlan: s.tareasPlan.some((x) => x.id === t.id) ? s.tareasPlan : [t, ...s.tareasPlan] })),
      diasActividadEstudio: [],
      repasoApuntes: {},
      erroresPrueba: {},
      posicionLectura: {},
      notasArticulo: {},
      coleccionPorImportar: null,
      ultimoArticuloExplorador: {},

      setPerfil: (perfil) => set({ perfil, modalPerfilAbierto: false }),
      setVistaActiva: (vistaActiva) => {
        // formulario con cambios sin guardar: preguntar antes de salir
        if (get().vistaActiva !== vistaActiva && !confirmarSalida(() => get().setVistaActiva(vistaActiva))) return
        set((s) => {
          // Si hay una partida de Pasapalabra en curso y el usuario sale de
          // Práctica, pausarla automáticamente para preservar el tiempo restante.
          const p = s.partidaPasapalabra
          const debePausar =
            vistaActiva !== 'practica' && p && !p.pausadaEn && !p.finalizada
          // Al salir del Explorador, la próxima vez que se entre se ve el catálogo de códigos y no el que quedó abierto
          // (el último artículo de cada código se recuerda aparte: al abrir el código vuelve a donde iba).
          const cierraCodigo = s.vistaActiva === 'explorador' && vistaActiva !== 'explorador' ? { codigoExploradorActivo: null } : {}
          return debePausar
            ? { vistaActiva, ...cierraCodigo, partidaPasapalabra: { ...p!, pausadaEn: Date.now() } }
            : { vistaActiva, ...cierraCodigo }
        })
      },
      toggleCodigo: (tipo) =>
        set((s) => ({
          codigos: s.codigos.map((c) =>
            c.tipo === tipo && !c.bloqueado ? { ...c, activo: !c.activo } : c
          ),
        })),
      agregarConsulta: (consulta) =>
        set((s) => ({
          historial: [consulta, ...s.historial].slice(0, 200),
          consultaActivaId: consulta.id,
        })),
      actualizarConsulta: (id, mensajes) =>
        set((s) => ({
          historial: s.historial.map((h) => (h.id === id ? { ...h, mensajes } : h)),
        })),
      eliminarConsulta: (id) =>
        set((s) => ({
          historial: s.historial.filter((h) => h.id !== id),
          consultaActivaId: s.consultaActivaId === id ? null : s.consultaActivaId,
        })),
      valorarMensaje: (consultaId, mensajeId, valoracion, comentario) =>
        set((s) => ({
          historial: s.historial.map((h) => {
            if (h.id !== consultaId) return h
            return {
              ...h,
              mensajes: h.mensajes.map((m) => {
                if (m.id !== mensajeId) return m
                if (valoracion === null) {
                  // Quitar valoración previa
                  // eslint-disable-next-line @typescript-eslint/no-unused-vars
                  const { valoracion: _v, comentarioValoracion: _c, ...resto } = m
                  return resto
                }
                return {
                  ...m,
                  valoracion,
                  comentarioValoracion: valoracion === 'no_util' ? comentario : undefined,
                }
              }),
            }
          }),
        })),
      agregarFavorito: (favorito) =>
        set((s) => ({ favoritos: [favorito, ...s.favoritos] })),
      eliminarFavorito: (id) =>
        set((s) => ({ favoritos: s.favoritos.filter((f) => f.id !== id) })),
      guardarCanvas: (canvas) =>
        set((s) => ({
          canvases: [canvas, ...s.canvases.filter((c) => c.id !== canvas.id)].slice(0, 50),
          canvasActivoId: canvas.id,
        })),
      actualizarCanvas: (id, cambios) =>
        set((s) => ({
          canvases: s.canvases.map((c) =>
            c.id === id ? { ...c, ...cambios, fechaModificacion: new Date() } : c
          ),
        })),
      eliminarCanvas: (id) =>
        set((s) => ({
          canvases: s.canvases.filter((c) => c.id !== id),
          canvasActivoId: s.canvasActivoId === id ? null : s.canvasActivoId,
        })),
      setCanvasActivo: (id) => set({ canvasActivoId: id }),
      crearMapaMental: (titulo) => {
        registrarUso('mapa.crear')
        const id = crypto.randomUUID()
        const ahora = Date.now()
        // La fecha va PEGADA al título (no solo en fechaCreacion) porque la
        // lista de mapas se identifica por título a simple vista — "Nuevo
        // mapa mental" repetido, o la misma plantilla usada varias veces,
        // se volvía indistinguible sin abrir cada uno.
        const fecha = new Date(ahora).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' })
        const tituloConFecha = `${titulo} — ${fecha}`
        set((s) => ({
          mapasMentales: [
            { id, titulo: tituloConFecha, nodos: [], conexiones: [], fechaCreacion: ahora, fechaModificacion: ahora },
            ...s.mapasMentales,
          ],
        }))
        return id
      },
      renombrarMapaMental: (id, titulo) =>
        set((s) => ({
          mapasMentales: s.mapasMentales.map((m) =>
            m.id === id ? { ...m, titulo, fechaModificacion: Date.now() } : m
          ),
        })),
      actualizarMapaMental: (id, cambios) =>
        set((s) => ({
          mapasMentales: s.mapasMentales.map((m) =>
            m.id === id ? { ...m, ...cambios, fechaModificacion: Date.now() } : m
          ),
        })),
      eliminarMapaMental: (id) =>
        set((s) => ({
          mapasMentales: s.mapasMentales.filter((m) => m.id !== id),
          mapaMentalActivoId: s.mapaMentalActivoId === id ? null : s.mapaMentalActivoId,
        })),
      setMapaMentalActivo: (id) => set({ mapaMentalActivoId: id }),
      crearColeccion: (titulo) => {
        registrarUso('coleccion.crear')
        const id = crypto.randomUUID()
        const ahora = Date.now()
        set((s) => ({
          colecciones: [
            { id, titulo, articulos: [], fechaCreacion: ahora, fechaModificacion: ahora },
            ...s.colecciones,
          ],
        }))
        return id
      },
      renombrarColeccion: (id, titulo) =>
        set((s) => ({
          colecciones: s.colecciones.map((c) =>
            c.id === id ? { ...c, titulo, fechaModificacion: Date.now() } : c
          ),
        })),
      eliminarColeccion: (id) =>
        set((s) => ({
          colecciones: s.colecciones.filter((c) => c.id !== id),
          coleccionActivaId: s.coleccionActivaId === id ? null : s.coleccionActivaId,
        })),
      setColeccionActiva: (id) => set({ coleccionActivaId: id }),
      agregarArticuloAColeccion: (id, articulo) =>
        set((s) => ({
          colecciones: s.colecciones.map((c) => {
            if (c.id !== id) return c
            const yaExiste = c.articulos.some(
              (a) => a.codigo === articulo.codigo && a.articulo === articulo.articulo
            )
            if (yaExiste) return c
            return { ...c, articulos: [...c.articulos, articulo], fechaModificacion: Date.now() }
          }),
        })),
      quitarArticuloDeColeccion: (id, articulo) =>
        set((s) => ({
          colecciones: s.colecciones.map((c) => {
            if (c.id !== id) return c
            const esElQuitado = (ref: { codigo: CodigoActivo['tipo']; articulo: string }) =>
              ref.codigo === articulo.codigo && ref.articulo === articulo.articulo
            return {
              ...c,
              articulos: c.articulos.filter((a) => !esElQuitado(a)),
              // Sin esto, una conexión o grupo que involucre al artículo
              // quitado sobrevive con una referencia colgante: en la pizarra
              // la línea queda apuntando a una posición fantasma (la que le
              // toque por defecto a ese índice) en vez de desaparecer junto
              // con la ficha.
              conexiones: (c.conexiones ?? []).filter(
                (cx) => !esElQuitado(cx.desde) && !esElQuitado(cx.hasta)
              ),
              grupos: (c.grupos ?? [])
                .map((g) => ({ ...g, articulos: g.articulos.filter((a) => !esElQuitado(a)) }))
                .filter((g) => g.articulos.length > 0),
              fechaModificacion: Date.now(),
            }
          }),
        })),
      moverArticuloColeccion: (id, indice, direccion) =>
        set((s) => ({
          colecciones: s.colecciones.map((c) => {
            if (c.id !== id) return c
            const destino = indice + direccion
            if (destino < 0 || destino >= c.articulos.length) return c
            const articulos = [...c.articulos]
            const [item] = articulos.splice(indice, 1)
            articulos.splice(destino, 0, item)
            return { ...c, articulos, fechaModificacion: Date.now() }
          }),
        })),
      agregarSubrayado: (codigo, articulo, frase) =>
        set((s) => {
          const clave = `${codigo}::${articulo}`
          const actuales = s.subrayados[clave] ?? []
          if (actuales.includes(frase)) return s
          return { subrayados: { ...s.subrayados, [clave]: [...actuales, frase] } }
        }),
      quitarSubrayado: (codigo, articulo, frase) =>
        set((s) => {
          const clave = `${codigo}::${articulo}`
          const actuales = s.subrayados[clave]
          if (!actuales) return s
          const restantes = actuales.filter((f) => f !== frase)
          const subrayados = { ...s.subrayados }
          if (restantes.length === 0) delete subrayados[clave]
          else subrayados[clave] = restantes
          return { subrayados }
        }),
      marcarEstadoArticulo: (id, ref, estado) =>
        set((s) => ({
          colecciones: s.colecciones.map((c) =>
            c.id === id
              ? {
                  ...c,
                  articulos: c.articulos.map((a) =>
                    a.codigo === ref.codigo && a.articulo === ref.articulo ? { ...a, estado } : a
                  ),
                }
              : c
          ),
        })),
      guardarNotaArticulo: (id, ref, nota) =>
        set((s) => ({
          colecciones: s.colecciones.map((c) =>
            c.id === id
              ? {
                  ...c,
                  articulos: c.articulos.map((a) =>
                    a.codigo === ref.codigo && a.articulo === ref.articulo
                      ? { ...a, nota: nota.trim() ? nota : undefined }
                      : a
                  ),
                }
              : c
          ),
        })),
      registrarRepaso: (id, ref, resultado) =>
        set((s) => ({
          colecciones: s.colecciones.map((c) =>
            c.id === id
              ? {
                  ...c,
                  articulos: c.articulos.map((a) => {
                    if (a.codigo !== ref.codigo || a.articulo !== ref.articulo) return a
                    // FSRS (como las tarjetas de los apuntes); los que tenían caja siguen desde su intervalo
                    return aplicarNota(a, notaDe(resultado))
                  }),
                }
              : c
          ),
          diasActividadEstudio: agregarActividadHoy(s.diasActividadEstudio),
        })),
      importarColeccion: (compartida) => {
        const id = crypto.randomUUID()
        const ahora = Date.now()
        set((s) => ({
          colecciones: [
            {
              id,
              titulo: compartida.titulo,
              articulos: compartida.articulos,
              conexiones: compartida.conexiones,
              grupos: compartida.grupos,
              ...(compartida.oficial ? { oficial: compartida.oficial } : {}),
              fechaCreacion: ahora,
              fechaModificacion: ahora,
            },
            ...s.colecciones,
          ],
        }))
        return id
      },
      setColeccionPorImportar: (c) => set({ coleccionPorImportar: c }),
      publicarColeccion: (id, datos) =>
        set((s) => ({
          colecciones: s.colecciones.map((c) =>
            c.id !== id
              ? c
              : {
                  ...c,
                  oficial: {
                    origenId: c.oficial?.origenId ?? crypto.randomUUID(),
                    curso: datos.curso.trim().slice(0, 80),
                    ...(datos.autor?.trim() ? { autor: datos.autor.trim().slice(0, 60) } : {}),
                    version: (c.oficial?.version ?? 0) + 1,
                  },
                  fechaModificacion: Date.now(),
                }
          ),
        })),
      quitarPublicacionColeccion: (id) =>
        set((s) => ({
          colecciones: s.colecciones.map((c) => {
            if (c.id !== id || !c.oficial) return c
            const { oficial: _quitada, ...resto } = c
            void _quitada
            return { ...resto, fechaModificacion: Date.now() }
          }),
        })),
      actualizarColeccionOficial: (id, compartida) =>
        set((s) => ({ colecciones: s.colecciones.map((c) => (c.id === id ? fusionarOficial(c, compartida) : c)) })),
      vincularMapaMental: (coleccionId, mapaMentalId) =>
        set((s) => ({
          colecciones: s.colecciones.map((c) =>
            c.id === coleccionId
              ? { ...c, mapaMentalVinculado: mapaMentalId ?? undefined, fechaModificacion: Date.now() }
              : c
          ),
        })),
      moverArticuloPosicionLibre: (id, ref, posicion) =>
        set((s) => ({
          colecciones: s.colecciones.map((c) =>
            c.id === id
              ? {
                  ...c,
                  articulos: c.articulos.map((a) =>
                    a.codigo === ref.codigo && a.articulo === ref.articulo ? { ...a, posicion } : a
                  ),
                }
              : c
          ),
        })),
      crearConexionColeccion: (id, desde, hasta, tipo) =>
        set((s) => ({
          colecciones: s.colecciones.map((c) => {
            if (c.id !== id) return c
            const yaExiste = c.articulos.length > 0 && (c.conexiones ?? []).some(
              (cx) =>
                cx.desde.codigo === desde.codigo &&
                cx.desde.articulo === desde.articulo &&
                cx.hasta.codigo === hasta.codigo &&
                cx.hasta.articulo === hasta.articulo &&
                cx.tipo === tipo
            )
            if (yaExiste) return c
            const nueva = { id: crypto.randomUUID(), desde, hasta, tipo }
            return { ...c, conexiones: [...(c.conexiones ?? []), nueva] }
          }),
        })),
      eliminarConexionColeccion: (id, conexionId) =>
        set((s) => ({
          colecciones: s.colecciones.map((c) =>
            c.id === id ? { ...c, conexiones: (c.conexiones ?? []).filter((cx) => cx.id !== conexionId) } : c
          ),
        })),
      asignarFuncionArticulo: (id, ref, funcion) =>
        set((s) => ({
          colecciones: s.colecciones.map((c) =>
            c.id === id
              ? {
                  ...c,
                  articulos: c.articulos.map((a) =>
                    a.codigo === ref.codigo && a.articulo === ref.articulo ? { ...a, funcion } : a
                  ),
                }
              : c
          ),
        })),
      crearGrupoColeccion: (id, titulo, articulos) =>
        set((s) => ({
          colecciones: s.colecciones.map((c) =>
            c.id === id
              ? { ...c, grupos: [...(c.grupos ?? []), { id: crypto.randomUUID(), titulo, articulos }] }
              : c
          ),
        })),
      eliminarGrupoColeccion: (id, grupoId) =>
        set((s) => ({
          colecciones: s.colecciones.map((c) =>
            c.id === id ? { ...c, grupos: (c.grupos ?? []).filter((g) => g.id !== grupoId) } : c
          ),
        })),
      organizarPorConexiones: (id, posiciones) =>
        set((s) => ({
          colecciones: s.colecciones.map((c) => {
            if (c.id !== id) return c
            const articulos = c.articulos.map((a) => {
              const encontrado = posiciones.find((p) => p.ref.codigo === a.codigo && p.ref.articulo === a.articulo)
              return encontrado ? { ...a, posicion: encontrado.posicion } : a
            })
            return { ...c, articulos }
          }),
        })),
      toggleModoOscuro: () => set((s) => ({ modoOscuro: !s.modoOscuro })),
      setModoLecturaTema: (tema) => set({ modoLecturaTema: tema }),
      toggleSidebar: () => set((s) => ({ sidebarColapsado: !s.sidebarColapsado })),
      setMenuMovilAbierto: (abierto) => set({ menuMovilAbierto: abierto }),
      toggleModernizar: () => set((s) => ({ modernizarLenguaje: !s.modernizarLenguaje })),
      setCodigoExplorador: (tipo) => set({ codigoExploradorActivo: tipo }),
      abrirArticuloEnExplorador: (codigo, articulo) =>
        set({ vistaActiva: 'explorador', codigoExploradorActivo: codigo, articuloExploradorPendiente: articulo }),
      limpiarArticuloExploradorPendiente: () => set({ articuloExploradorPendiente: null }),
      setCodigoMapa: (tipo) => set({ codigoMapaActivo: tipo }),
      abrirModalPerfil: () => set({ modalPerfilAbierto: true }),
      cerrarModalPerfil: () => set({ modalPerfilAbierto: false }),
      abrirAcerca: (pestana = 'perfil') => set({ acercaAbierto: true, acercaPestana: pestana }),
      cerrarAcerca: () => set({ acercaAbierto: false }),

      iniciarPartidaPasapalabra: (partida) => set({ partidaPasapalabra: partida }),
      responderLetraActual: (resp, correcta) =>
        set((s) => {
          const p = s.partidaPasapalabra
          if (!p) return {}
          const rosco = p.rosco.map((r, i) =>
            i === p.letraActualIdx
              ? { ...r, estado: (correcta ? 'acertada' : 'fallada') as 'acertada' | 'fallada', respuestaUsuario: resp }
              : r
          )
          return { partidaPasapalabra: { ...p, rosco, letraActualIdx: siguienteIdx(rosco, p.letraActualIdx) } }
        }),
      pasarLetraActual: () =>
        set((s) => {
          const p = s.partidaPasapalabra
          if (!p) return {}
          const rosco = p.rosco.map((r, i) =>
            i === p.letraActualIdx && r.estado === 'pendiente' ? { ...r, estado: 'pasada' as const } : r
          )
          return { partidaPasapalabra: { ...p, rosco, letraActualIdx: siguienteIdx(rosco, p.letraActualIdx) } }
        }),
      pausarPartidaPasapalabra: () =>
        set((s) => {
          if (!s.partidaPasapalabra || s.partidaPasapalabra.pausadaEn || s.partidaPasapalabra.finalizada) return {}
          return { partidaPasapalabra: { ...s.partidaPasapalabra, pausadaEn: Date.now() } }
        }),
      retomarPartidaPasapalabra: () =>
        set((s) => {
          if (!s.partidaPasapalabra) return {}
          return { partidaPasapalabra: { ...s.partidaPasapalabra, pausadaEn: null } }
        }),
      finalizarPartidaPasapalabra: () =>
        set((s) => {
          if (!s.partidaPasapalabra) return {}
          return { partidaPasapalabra: { ...s.partidaPasapalabra, finalizada: Date.now(), pausadaEn: null } }
        }),
      abandonarPartidaPasapalabra: () => set({ partidaPasapalabra: null }),
      setTemaColor: (id) => set({ temaColor: id }),
      setEstiloColor: (estilo) => set({ estiloColor: estilo }),
      decrementarTiempoPasapalabra: (segundos) =>
        set((s) => {
          const p = s.partidaPasapalabra
          if (!p || p.pausadaEn || p.finalizada) return {}
          // En modo estudio no decrementa: el tiempo no corre.
          if (p.modoEstudio) return {}
          const nuevo = Math.max(0, p.segundosRestantes - segundos)
          return {
            partidaPasapalabra: {
              ...p,
              segundosRestantes: nuevo,
              finalizada: nuevo === 0 ? Date.now() : null,
            },
          }
        }),
      usarPistaPasapalabra: () =>
        set((s) => {
          const p = s.partidaPasapalabra
          if (!p || p.pausadaEn || p.finalizada) return {}
          const yaUsadas = p.pistasUsadas ?? 0
          if (yaUsadas >= 3) return {}
          // Cada pista resta 15 segundos (excepto en modo estudio donde no hay tiempo).
          const nuevoTiempo = p.modoEstudio
            ? p.segundosRestantes
            : Math.max(0, p.segundosRestantes - 15)
          return {
            partidaPasapalabra: {
              ...p,
              pistasUsadas: yaUsadas + 1,
              segundosRestantes: nuevoTiempo,
              finalizada: nuevoTiempo === 0 && !p.modoEstudio ? Date.now() : null,
            },
          }
        }),
      registrarRecordSiCorresponde: () =>
        set((s) => {
          const p = s.partidaPasapalabra
          if (!p || !p.finalizada) return {}
          const diasActividadEstudio = agregarActividadHoy(s.diasActividadEstudio)
          const aciertos = p.rosco.filter((r) => r.estado === 'acertada').length
          const fallos = p.rosco.filter((r) => r.estado === 'fallada').length
          // El dominio de Módulos se actualiza con cualquier resultado (incluido
          // modo estudio: responder bien sigue siendo evidencia de saber la
          // materia, aunque no cuente para récords).
          const progresoModulos = aplicarResultadoPracticaATodos(s.progresoModulos, p.area, aciertos + fallos, aciertos)
          // Modo estudio no cuenta para récords, pero sí para la racha y el dominio.
          if (p.modoEstudio) return { diasActividadEstudio, progresoModulos }
          const tiempoUsado = p.duracionTotalSeg - p.segundosRestantes
          const previo = s.recordsPasapalabra[p.area]
          // Es récord si: más aciertos, o igual aciertos con menos tiempo.
          const esRecord =
            !previo ||
            aciertos > previo.aciertos ||
            (aciertos === previo.aciertos && tiempoUsado < previo.tiempoUsadoSeg)
          if (!esRecord) return { diasActividadEstudio, progresoModulos }
          return {
            diasActividadEstudio,
            progresoModulos,
            recordsPasapalabra: {
              ...s.recordsPasapalabra,
              [p.area]: { aciertos, fallos, tiempoUsadoSeg: tiempoUsado, fecha: Date.now() },
            },
          }
        }),
      registrarProgresoQuiz: (codigo, aciertos, errores) =>
        set((s) => ({
          diasActividadEstudio: agregarActividadHoy(s.diasActividadEstudio),
          progresoModulos: aplicarResultadoQuizATodos(s.progresoModulos, codigo, aciertos + errores, aciertos),
        })),
      iniciarPartidaAhorcado: (partida) => set({ partidaAhorcado: partida }),
      intentarLetraAhorcado: (letra) =>
        set((s) => {
          const p = s.partidaAhorcado
          if (!p || p.estado !== 'jugando') return {}
          const L = letra.toUpperCase()
          if (p.letrasIntentadas.includes(L)) return {}
          const letrasIntentadas = [...p.letrasIntentadas, L]
          const acierto = p.palabra.includes(L)
          const erroresRestantes = acierto ? p.erroresRestantes : p.erroresRestantes - 1
          const letrasNecesarias = Array.from(new Set(p.palabra.replace(/[^A-ZÑ]/g, '').split('')))
          const gano = letrasNecesarias.every((l) => letrasIntentadas.includes(l))
          const estado = gano ? 'ganada' : erroresRestantes <= 0 ? 'perdida' : 'jugando'
          return {
            partidaAhorcado: {
              ...p,
              letrasIntentadas,
              erroresRestantes,
              estado,
              finalizada: estado !== 'jugando' ? Date.now() : null,
            },
          }
        }),
      abandonarPartidaAhorcado: () => set({ partidaAhorcado: null }),
      registrarStatsAhorcadoSiCorresponde: () =>
        set((s) => {
          const p = s.partidaAhorcado
          if (!p || p.estado === 'jugando') return {}
          const diasActividadEstudio = agregarActividadHoy(s.diasActividadEstudio)
          const gano = p.estado === 'ganada'
          // El dominio de Módulos se actualiza con cualquier resultado, igual
          // que en Pasapalabra (ver ahí el porqué de incluir modo estudio).
          const progresoModulos = aplicarResultadoPracticaATodos(s.progresoModulos, p.area, 1, gano ? 1 : 0)
          // Modo estudio no cuenta para stats, pero sí para la racha y el dominio.
          if (p.modoEstudio) return { diasActividadEstudio, progresoModulos }
          const previo = s.statsAhorcado[p.area] ?? {
            partidasJugadas: 0,
            partidasGanadas: 0,
            rachaActual: 0,
            rachaMaxima: 0,
          }
          const rachaActual = gano ? previo.rachaActual + 1 : 0
          return {
            diasActividadEstudio,
            progresoModulos,
            statsAhorcado: {
              ...s.statsAhorcado,
              [p.area]: {
                partidasJugadas: previo.partidasJugadas + 1,
                partidasGanadas: previo.partidasGanadas + (gano ? 1 : 0),
                rachaActual,
                rachaMaxima: Math.max(previo.rachaMaxima, rachaActual),
              },
            },
          }
        }),
      setOmnibarAbierto: (abierto) => set({ omnibarAbierto: abierto }),
      toggleRightSidebar: () => set((s) => ({ rightSidebarAbierto: !s.rightSidebarAbierto })),
      agregarVisitado: (articulo, codigo) =>
        set((s) => {
          // Agregar el artículo al inicio, máx 10 items
          const visitado = { articulo, codigo, timestamp: Date.now() }
          const existente = s.visitadosRecientes.findIndex(
            (v) => v.articulo === articulo && v.codigo === codigo
          )
          const nuevos =
            existente >= 0
              ? [visitado, ...s.visitadosRecientes.filter((_, i) => i !== existente)]
              : [visitado, ...s.visitadosRecientes]
          return { visitadosRecientes: nuevos.slice(0, 10) }
        }),
      setConsultasRestantes: (n) =>
        set({
          consultasRestantes: n,
          fechaConsultas: new Date().toISOString().slice(0, 10),
        }),
      registrarProgresoModulo: (moduloId, cambios) =>
        set((s) => {
          const actual = s.progresoModulos[moduloId] ?? {
            moduloId,
            porcentajeDominio: 0,
            temasCompletados: 0,
            ultimaActividad: null,
            ejerciciosResueltos: 0,
            tasaAcierto: 0,
          }
          return {
            progresoModulos: {
              ...s.progresoModulos,
              [moduloId]: { ...actual, ...cambios, ultimaActividad: Date.now() },
            },
          }
        }),
      setModuloActivo: (id) => {
        if (get().moduloActivoId !== id && !confirmarSalida(() => get().setModuloActivo(id))) return
        set({ moduloActivoId: id })
      },
      abrirApunte: (moduloId, apunteId, resaltar, editar) =>
        set({ vistaActiva: 'modulos', moduloActivoId: moduloId, apuntePendiente: { moduloId, apunteId, resaltar, ...(editar ? { editar: true } : {}) } }),
      limpiarApuntePendiente: () => set({ apuntePendiente: null }),
      setClasesModulo: (moduloId, clases) =>
        set((s) => ({
          academicoModulos: {
            ...s.academicoModulos,
            [moduloId]: { ...(s.academicoModulos[moduloId] ?? datosAcademicosVacios), clases: sellarCambios(s.academicoModulos[moduloId]?.clases, clases) },
          },
          diasActividadEstudio: agregarActividadHoy(s.diasActividadEstudio),
        })),
      setEvaluacionesModulo: (moduloId, evaluaciones) =>
        set((s) => ({
          academicoModulos: {
            ...s.academicoModulos,
            [moduloId]: { ...(s.academicoModulos[moduloId] ?? datosAcademicosVacios), evaluaciones: sellarCambios(s.academicoModulos[moduloId]?.evaluaciones, evaluaciones) },
          },
          diasActividadEstudio: agregarActividadHoy(s.diasActividadEstudio),
        })),
      setTextosModulo: (moduloId, textos) =>
        set((s) => ({
          academicoModulos: {
            ...s.academicoModulos,
            [moduloId]: { ...(s.academicoModulos[moduloId] ?? datosAcademicosVacios), textos: sellarCambios(s.academicoModulos[moduloId]?.textos, textos) },
          },
          diasActividadEstudio: agregarActividadHoy(s.diasActividadEstudio),
        })),
      setApuntesModulo: (moduloId, apuntes) =>
        set((s) => ({
          academicoModulos: {
            ...s.academicoModulos,
            [moduloId]: { ...(s.academicoModulos[moduloId] ?? datosAcademicosVacios), apuntes },
          },
          diasActividadEstudio: agregarActividadHoy(s.diasActividadEstudio),
        })),
      setCuadernosModulo: (moduloId, cuadernos) =>
        set((s) => ({
          academicoModulos: {
            ...s.academicoModulos,
            [moduloId]: { ...(s.academicoModulos[moduloId] ?? datosAcademicosVacios), cuadernos },
          },
        })),
      setUnidadesModulo: (moduloId, unidades) =>
        set((s) => ({
          academicoModulos: {
            ...s.academicoModulos,
            [moduloId]: { ...(s.academicoModulos[moduloId] ?? datosAcademicosVacios), unidades },
          },
        })),
      setBriefsModulo: (moduloId, briefs) =>
        set((s) => ({
          academicoModulos: {
            ...s.academicoModulos,
            [moduloId]: { ...(s.academicoModulos[moduloId] ?? datosAcademicosVacios), briefs },
          },
          diasActividadEstudio: agregarActividadHoy(s.diasActividadEstudio),
        })),
      crearRamo: (ramo) => {
        registrarUso('ramo.crear')
        const id = crypto.randomUUID()
        set((s) => ({ ramos: [...s.ramos, { ...ramo, id }] }))
        return id
      },
      actualizarRamo: (id, cambios) =>
        set((s) => ({ ramos: s.ramos.map((r) => (r.id === id ? { ...r, ...cambios } : r)) })),
      eliminarRamo: (id) => {
        const s = get()
        const ramo = s.ramos.find((r) => r.id === id)
        if (!ramo) return null
        const datos = s.academicoModulos[id]
        const academicoModulos = { ...s.academicoModulos }
        delete academicoModulos[id]
        set({
          ramos: s.ramos.filter((r) => r.id !== id),
          academicoModulos,
          moduloActivoId: s.moduloActivoId === id ? null : s.moduloActivoId,
        })
        return { ramo, datos }
      },
      restaurarRamo: (ramo, datos) =>
        set((s) => ({
          ramos: s.ramos.some((r) => r.id === ramo.id) ? s.ramos : [...s.ramos, ramo],
          academicoModulos: datos ? { ...s.academicoModulos, [ramo.id]: datos } : s.academicoModulos,
        })),
      registrarRepasoTarjeta: (id, nota) =>
        set((s) => ({
          repasoApuntes: { ...s.repasoApuntes, [id]: siguienteEstado(s.repasoApuntes[id], nota) },
          diasActividadEstudio: agregarActividadHoy(s.diasActividadEstudio),
        })),
      registrarPrueba: (items) =>
        set((s) => ({
          erroresPrueba: aplicarResultados(s.erroresPrueba, items, Date.now()),
          diasActividadEstudio: agregarActividadHoy(s.diasActividadEstudio),
        })),
      borrarRegistroPrueba: (ids) =>
        set((s) => {
          if (!ids) return { erroresPrueba: {} }
          const resto = { ...s.erroresPrueba }
          for (const id of ids) delete resto[id]
          return { erroresPrueba: resto }
        }),
      recordarArticuloExplorador: (tipo, articulo) =>
        set((s) =>
          s.ultimoArticuloExplorador[tipo] === articulo ? s : { ultimoArticuloExplorador: { ...s.ultimoArticuloExplorador, [tipo]: articulo } }
        ),
      guardarPosicionLectura: (apunteId, ratio) =>
        set((s) => {
          const posicionLectura = { ...s.posicionLectura }
          // al llegar al final (o volver al inicio) no hay nada que retomar
          if (ratio <= 0.02 || ratio >= 0.985) delete posicionLectura[apunteId]
          else posicionLectura[apunteId] = { ratio, fecha: Date.now() }
          return { posicionLectura }
        }),
      guardarNotaPropia: (clave, texto) =>
        set((s) => {
          const notasArticulo = { ...s.notasArticulo }
          if (!texto.trim()) delete notasArticulo[clave]
          else notasArticulo[clave] = { texto: texto.slice(0, MAX_NOTA_ARTICULO), fecha: Date.now() }
          return { notasArticulo }
        }),
      restaurarColeccion: (coleccion) =>
        set((s) => ({
          colecciones: s.colecciones.some((c) => c.id === coleccion.id) ? s.colecciones : [coleccion, ...s.colecciones],
        })),
      restaurarMapaMental: (mapa) =>
        set((s) => ({
          mapasMentales: s.mapasMentales.some((m) => m.id === mapa.id) ? s.mapasMentales : [mapa, ...s.mapasMentales],
        })),
    }),
    {
      name: 'prima-lex-storage-v3',
      storage: crearAlmacenamiento(),
      version: 39,
      partialize: (s) => ({
        perfil: s.perfil,
        codigos: s.codigos,
        historial: s.historial,
        favoritos: s.favoritos,
        canvases: s.canvases,
        mapasMentales: s.mapasMentales,
        colecciones: s.colecciones,
        subrayados: s.subrayados,
        modoOscuro: s.modoOscuro,
        modoLecturaTema: s.modoLecturaTema,
        sidebarColapsado: s.sidebarColapsado,
        modernizarLenguaje: s.modernizarLenguaje,
        partidaPasapalabra: s.partidaPasapalabra,
        recordsPasapalabra: s.recordsPasapalabra,
        partidaAhorcado: s.partidaAhorcado,
        statsAhorcado: s.statsAhorcado,
        temaColor: s.temaColor,
        estiloColor: s.estiloColor,
        rightSidebarAbierto: s.rightSidebarAbierto,
        visitadosRecientes: s.visitadosRecientes,
        consultasRestantes: s.consultasRestantes,
        fechaConsultas: s.fechaConsultas,
        progresoModulos: s.progresoModulos,
        academicoModulos: s.academicoModulos,
        ramos: s.ramos,
        tareasPlan: s.tareasPlan,
        diasActividadEstudio: s.diasActividadEstudio,
        repasoApuntes: s.repasoApuntes,
        erroresPrueba: s.erroresPrueba,
        posicionLectura: s.posicionLectura,
        notasArticulo: s.notasArticulo,
        // C7: al recargar se vuelve a la última vista (y módulo/código)
        vistaActiva: s.vistaActiva,
        moduloActivoId: s.moduloActivoId,
        codigoExploradorActivo: s.codigoExploradorActivo,
        ultimoArticuloExplorador: s.ultimoArticuloExplorador,
      }),
      migrate: (persisted: unknown, version: number) => {
        // Las migraciones se ENCADENAN: cada bloque transforma `state` y el
        // siguiente parte de ese resultado. Antes cada `if` hacía `return`,
        // así que un usuario que venía de una versión vieja recibía solo la
        // primera migración aplicable y se saltaba las demás (p. ej. desde
        // v25 se aplicaba v26 y nunca la resincronización de `codigos`).
        // Para agregar una: sumar un bloque `if (version < N)` al final que
        // reasigne `state`, y subir `version` arriba.
        let state = (persisted ?? {}) as Record<string, unknown>

        /** Reconstruye `codigos` desde codigosIniciales conservando el
         *  activo/inactivo que el usuario había elegido en cada código. */
        const resincronizarCodigos = () => {
          const prefs = new Map<string, boolean>()
          const previos = state.codigos
          if (Array.isArray(previos)) {
            for (const c of previos as CodigoActivo[]) prefs.set(c.tipo, c.activo)
          }
          state = {
            ...state,
            codigos: codigosIniciales.map((c) => ({
              ...c,
              activo: c.bloqueado ? true : prefs.get(c.tipo) ?? c.activo,
            })),
          }
        }

        if (version < 3) {
          state = { ...state, codigos: codigosIniciales }
        }
        if (version < 23) {
          // v11-22: refrescar metadatos. v23: incorporar PIDESC (pde) como
          // tratado internacional cargado.
          resincronizarCodigos()
        }
        if (version < 24) {
          // v24: incorporaba el lote inicial de jurisprudencia (retirado en v38).
        }
        if (version < 26) {
          // v25: DatosAcademicosModulo incorpora `cuadernos`. v26: incorpora
          // `briefs`. Un mismo bloque para las dos -- las entradas guardadas
          // antes de v25 tampoco tienen `briefs`, así que no alcanza con
          // migrar solo el campo de la versión inmediatamente anterior.
          type DatosParciales = Omit<DatosAcademicosModulo, 'cuadernos' | 'briefs'> & {
            cuadernos?: CuadernoApuntes[]
            briefs?: BriefCaso[]
          }
          const academicos = state.academicoModulos as Record<string, DatosParciales> | undefined
          if (academicos) {
            const migrados: Record<string, DatosAcademicosModulo> = {}
            for (const [id, datos] of Object.entries(academicos)) {
              migrados[id] = { ...datos, cuadernos: datos.cuadernos ?? [], briefs: datos.briefs ?? [] }
            }
            state = { ...state, academicoModulos: migrados }
          }
        }
        if (version < 27) {
          // v27: incorpora Historia Legal Chilena (ensayos constitucionales
          // c23/c26/c28/c33 de 1823-1833) como nueva categoría del Explorador.
          resincronizarCodigos()
        }
        if (version < 28) {
          // v28: revierte Historia Legal Chilena del Explorador (c23/c26/c28/c33
          // se llevan a Apuntes en su lugar). Resincroniza 'codigos' contra
          // codigosIniciales, que ya no los incluye.
          resincronizarCodigos()
        }
        if (version < 29) {
          // v29: lote 1 de leyes especiales (30 leyes: Consumidor, Matrimonio
          // Civil, Pensiones de Alimentos, VIF, ... ver scripts/leyes_lote1.mjs).
          // Sin esto, un usuario existente no las ve: su `codigos` persistido
          // no las trae y el merge de persist no agrega elementos a un array.
          resincronizarCodigos()
        }
        if (version < 30) {
          // v30: repaso de tarjetas generadas desde los apuntes (B5).
          const previo = state.repasoApuntes
          state = { ...state, repasoApuntes: previo && typeof previo === 'object' && !Array.isArray(previo) ? previo : {} }
        }
        if (version < 31) {
          // v31: la posición de lectura de cada apunte pasa al store. Se
          // traen las que había en localStorage ("prima-lex-apunte-scroll:<id>").
          const posicionLectura: Record<string, { ratio: number; fecha: number }> = {}
          try {
            const PREFIJO = 'prima-lex-apunte-scroll:'
            const viejas: string[] = []
            for (let i = 0; i < localStorage.length; i++) {
              const clave = localStorage.key(i)
              if (clave?.startsWith(PREFIJO)) viejas.push(clave)
            }
            for (const clave of viejas) {
              const ratio = Number(localStorage.getItem(clave))
              if (Number.isFinite(ratio) && ratio > 0.02 && ratio < 0.985) posicionLectura[clave.slice(PREFIJO.length)] = { ratio, fecha: Date.now() }
              localStorage.removeItem(clave)
            }
          } catch {
            // sin localStorage: se parte de cero
          }
          state = { ...state, posicionLectura }
        }
        if (version < 32) {
          // v32: se empiezan a guardar la última vista, el módulo y el código
          // abiertos y el último artículo por código. No hay nada que
          // transformar: en un estado anterior faltan y quedan los valores
          // iniciales (sin módulo ni código).
        }
        if (version < 33) {
          // v33: se retiran Consultar, Situación, Plazos, Mapa e Historial
          // (la app se centra en estudiantes). Quien tenía guardada una de
          // esas vistas como última abierta vuelve a Módulos; los datos
          // viejos (historial, favoritos) quedan guardados sin usarse.
          const validas = ['modulos', 'canvas', 'explorador', 'colecciones', 'mapasmentales', 'admin', 'practica']
          if (!validas.includes(String(state.vistaActiva))) state = { ...state, vistaActiva: 'modulos' }
        }
        if (version < 34) {
          // v34: se retira Canvas (queda Mapas mentales). Quien lo tenía como
          // última vista vuelve a Módulos; los canvas guardados quedan sin uso.
          if (state.vistaActiva === 'canvas') state = { ...state, vistaActiva: 'modulos' }
        }
        if (version < 35) {
          // v35: aparece el plan personal (Tareas y Hoy).
          if (!Array.isArray(state.tareasPlan)) state = { ...state, tareasPlan: [] }
        }
        if (version < 36) {
          // v36: rediseño fresco con acento azul por defecto. Quien tenía el
          // verde de antes (el valor por defecto) pasa al azul; las demás
          // elecciones de color se respetan.
          if (state.temaColor === 'esmeralda') state = { ...state, temaColor: 'azul' }
        }
        if (version < 37) {
          // v37: estilo neumórfico con el índigo de Prima Lex por defecto. Quien
          // tenía el azul de antes (el valor por defecto) pasa al nuevo.
          if (state.temaColor === 'azul') state = { ...state, temaColor: 'lex' }
        }
        if (version < 38) {
          // v38: se retira el panel de Administración y la jurisprudencia cargada a mano. Quien tenía
          // Administración como última sección vuelve a Mis ramos; las entradas guardadas se descartan.
          const { jurisprudencia: _descartada, ...resto } = state as Record<string, unknown>
          void _descartada
          state = resto
          if (state.vistaActiva === 'admin') state = { ...state, vistaActiva: 'modulos' }
        }
        if (version < 39) {
          // v39: registro de errores del modo prueba.
          const previo = state.erroresPrueba
          state = { ...state, erroresPrueba: previo && typeof previo === 'object' && !Array.isArray(previo) ? previo : {} }
        }
        return state as never
      },
    }
  )
)
