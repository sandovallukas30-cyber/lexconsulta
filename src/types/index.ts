export type PerfilUsuario = 'ciudadano' | 'profesional' | null

/** Secciones de la ventana de Configuración. */
export type PestanaConfig = 'perfil' | 'apariencia' | 'lectura' | 'avisos' | 'datos' | 'guia' | 'acerca' | 'disclaimer' | 'privacidad' | 'terminos' | 'uso'

export type CodigoTipo =
  | 'con'
  | 'tra'
  | 'civ'
  | 'pen'
  | 'lab'
  | 'tri'
  | 'com'
  | 'agu'
  | 'san'
  | 'min'
  | 'pci'
  | 'ppe'
  | 'pad'
  | 'mil'
  | 'cot'
  | 'acc'
  | 'dro'
  | 'kar'
  | 'ins'
  | 'fam'
  | 'trn'
  | 'rpa'
  | 'pdc'
  | 'pde'
  | 'aap'
  // Lote 1 de leyes especiales (sept. 2026, ver docs/INFORME_NUBE_LOTE1.md)
  | 'cns'
  | 'mat'
  | 'ali'
  | 'vif'
  | 'fil'
  | 'soc'
  | 'mvl'
  | 'pvp'
  | 'rpj'
  | 'dec'
  | 'pns'
  | 'dsc'
  | 'mas'
  | 'soa'
  | 'trt'
  | 'amb'
  | 'tam'
  | 'bga'
  | 'est'
  | 'emu'
  | 'mun'
  | 'arr'
  | 'cop'
  | 'pin'
  | 'pid'
  | 'dis'
  | 'fel'
  | 'tde'
  | 'ind'
  | 'cng'

export type CategoriaCodigo =
  | 'fundamentales'
  | 'sustantivos'
  | 'procedimentales'
  | 'especiales'
  | 'tratados'

export type VistaId =
  | 'hoy'
  | 'tareas'
  | 'enfoque'
  | 'calendario'
  | 'modulos'
  | 'explorador'
  | 'colecciones'
  | 'mapasmentales'
  | 'practica'
  | 'herramientas'

/** Tema propio del modo lectura del Explorador -- independiente del claro/
 * oscuro general de la app. "papel" es un tercer tema cálido pensado solo
 * para leer, tipo e-reader. */
export type TemaLectura = 'claro' | 'oscuro' | 'papel'

export type AreaPractica =
  | 'general'
  | 'civil'
  | 'penal'
  | 'laboral'
  | 'procesal'
  | 'constitucional'
  | 'comercial'
  | 'tributario'
  | 'administrativo'
  | 'recursos_naturales'

export type ModoLetra = 'empieza' | 'contiene'
export type EstadoLetra = 'pendiente' | 'acertada' | 'fallada' | 'pasada'

export interface EntradaRosco {
  letra: string // 'A' .. 'Z' incluyendo 'Ñ'
  modo: ModoLetra
  palabra: string // respuesta correcta (sin tildes ni mayúsculas para comparar)
  palabraVisible: string // forma "bonita" para mostrar en el resumen
  definicion: string
  codigoOrigen?: CodigoTipo
  articulo?: string
  estado: EstadoLetra
  respuestaUsuario?: string
}

export interface PartidaPasapalabra {
  id: string
  area: AreaPractica
  rosco: EntradaRosco[]
  letraActualIdx: number // posición en el rosco
  segundosRestantes: number
  pausadaEn: number | null // timestamp en que se pausó (null si corriendo o terminada)
  iniciada: number
  finalizada: number | null
  duracionTotalSeg: number // duración originalmente otorgada (default 300)
  /** Modo estudio: sin cronómetro, no cuenta para récords. */
  modoEstudio?: boolean
  /** Pistas usadas en la partida (máx 3). Cada pista cuesta 15 segundos. */
  pistasUsadas?: number
}

/** Mejor marca registrada por el usuario para un área. */
export interface RecordPasapalabra {
  aciertos: number
  fallos: number
  tiempoUsadoSeg: number
  fecha: number
}

// ============ EL ACUSADO (ahorcado jurídico) ============

export type EstadoAhorcado = 'jugando' | 'ganada' | 'perdida'

export interface PartidaAhorcado {
  id: string
  area: AreaPractica
  /** Palabra o expresión, normalizada (mayúsculas, sin tildes) para comparar letras. */
  palabra: string
  /** Forma "bonita" original, para mostrar en el resumen. */
  palabraVisible: string
  definicion: string
  codigoOrigen?: CodigoTipo
  articulo?: string
  letrasIntentadas: string[]
  erroresRestantes: number
  estado: EstadoAhorcado
  iniciada: number
  finalizada: number | null
  modoEstudio?: boolean
}

/** Estadísticas acumuladas por área para El Acusado. */
export interface RecordAhorcado {
  partidasJugadas: number
  partidasGanadas: number
  rachaActual: number
  rachaMaxima: number
}

// ============ DESTELLO LEGAL ============

export interface PreguntaDestello {
  id: string
  articulo: string // "Art. 19 CPR"
  pregunta: string
  descripcionBreve?: string
  opciones: string[]
  respuestaCorrecta: number // índice de la opción correcta
  codigo: CodigoTipo
  dificultad: 'facil' | 'normal' | 'dificil'
  explicacion: string // explicación de la respuesta correcta
}

export interface EstadisticasDestello {
  codigoAcumulado: number // puntos totales
  rachaActual: number // aciertos consecutivos actuales
  rachaMaxima: number // racha más alta ever
  ultimaPartida: number | null // timestamp última partida
  dominioPorCodigo: Record<CodigoTipo, number> // % dominio por código (0-100)
  preguntasRespondidas: number
  tasaAcierto: number // porcentaje de aciertos históricos
  nivelActual: number // 1-5 basado en dominio general
}

export type TipoNodoCanvas = 'definicion' | 'articulos' | 'caso' | 'libre' | 'concepto' | 'articulo-completo'

export interface ArticuloRelevante {
  numero: string
  relevancia: string
  codigo?: string
}

export interface NodoCanvas {
  id: string
  tipo: TipoNodoCanvas
  posicion: { x: number; y: number }
  titulo: string
  contenido: string
  articulos?: ArticuloRelevante[]
  color?: string
  ancho?: number
  altura?: number
  colapsado?: boolean
}

export interface ConexionCanvas {
  id: string
  desde: string
  hasta: string
  etiqueta?: string
}

export interface Canvas {
  id: string
  nombre: string
  concepto: string
  nodos: NodoCanvas[]
  conexiones: ConexionCanvas[]
  fechaCreacion: Date
  fechaModificacion: Date
  /** Módulo al que se vinculó este Canvas (ver Modulo['id']), asignado
   *  desde la ficha del Módulo -- ausente = sin vincular. */
  moduloId?: string
}

// ============ MAPAS MENTALES (diagramas libres por tema) ============

/** A diferencia de Canvas (tipo de nodo SEMÁNTICO: definición/caso/concepto),
 * acá el tipo es la FORMA VISUAL en sí — es lo que un mapa mental de estudio
 * necesita: distinguir de un vistazo "esto es una categoría" (rectángulo) de
 * "esto es una subcategoría" (óvalo) o "esto no necesita caja" (sin figura).
 * 'nube' y 'rombo' existieron y se sacaron (no convencían visualmente) — un
 * nodo guardado con alguno de esos dos valores se migra solo a 'ovalo' la
 * primera vez que se abre su mapa (ver nodosIniciales en
 * MapasMentalesView.tsx), así que el tipo ya no necesita incluirlos. */
export type FormaNodoMental = 'rectangulo' | 'ovalo' | 'ninguna'

/** Nivel tipográfico del texto del nodo — el mismo mapa necesita títulos de
 * categoría en grande y texto de detalle más chico, sin que eso dependa de
 * la forma (una nube puede llevar un subtítulo, un rectángulo un texto). */
export type TamanoTextoMental = 'titulo' | 'subtitulo' | 'texto'

export interface NodoMapaMental {
  id: string
  posicion: { x: number; y: number }
  texto: string
  forma: FormaNodoMental
  tamanoTexto: TamanoTextoMental
  color?: string
  ancho?: number
  alto?: number
  /** Nota al margen: una cita, ejemplo o referencia corta pegada a ESTE nodo
   * sin que haga falta crear otro nodo + conexión para algo tan chico (ej.
   * "(ej: art. 494 N°14 CP)" al lado de un concepto, como en un apunte de
   * mano real). Se muestra siempre visible, chica, junto al nodo. */
  nota?: string
  /** Si el nodo es la ficha de un artículo de un código: su cita («Art. 19 · Constitución»).
   * El texto del nodo es una copia fija del artículo; esto solo cambia cómo se dibuja. */
  articulo?: string
}

export interface ConexionMapaMental {
  id: string
  desde: string
  hasta: string
  /** De qué lado del nodo ORIGEN sale la línea ('top' | 'right' | 'bottom' |
   * 'left') — sin esto, todas las conexiones salían desde abajo/entraban
   * por arriba sin importar dónde quedara el otro nodo, lo que además hacía
   * que la curva se viera torcida cuando el destino quedaba al costado.
   * Opcional: una conexión vieja sin este campo cae al comportamiento
   * anterior (ver defaults en MapasMentalesView.tsx). */
  desdeHandle?: string
  /** Mismo criterio que desdeHandle, pero para el lado del nodo DESTINO. */
  hastaHandle?: string
  etiqueta?: string
}

export interface MapaMental {
  id: string
  titulo: string
  nodos: NodoMapaMental[]
  conexiones: ConexionMapaMental[]
  fechaCreacion: number
  fechaModificacion: number
  /** Módulo al que se vinculó este Mapa mental (ver Modulo['id']), asignado
   *  desde la ficha del Módulo -- ausente = sin vincular. */
  moduloId?: string
}

// ============ COLECCIONES (fichas de estudio por tema) ============

/** Nivel de repaso que el propio usuario le asigna a un artículo dentro de
 * una colección. Sin relación con IA: es autoevaluación manual. */
export type EstadoRepaso = 'pendiente' | 'repasando' | 'dominado'

/** Referencia a un artículo específico de un código, dentro de una colección. */
export interface ArticuloColeccion {
  codigo: CodigoTipo
  articulo: string // formato "a" del Articulo, ej. "Art. 1545"
  /** Autoevaluación del usuario. Sin valor = 'pendiente'. */
  estado?: EstadoRepaso
  /** Nota propia del usuario sobre este artículo, opcional. */
  nota?: string
  /** EXPERIMENTAL (rama experimento-visualizacion): posición libre en modo
   * pizarra. No existe en la rama main. */
  posicion?: { x: number; y: number }
  /** EXPERIMENTAL: función jurídica asignada libremente por el usuario. */
  funcion?: FuncionJuridica
  /** Repetición espaciada (Leitner, 5 cajas — ver registrarRepaso en
   * useStore.ts): caja actual del artículo. Sin valor = nunca repasado
   * todavía, se trata como caja 1 (repasar cuanto antes). No tiene relación
   * con `estado`, que sigue siendo la autoevaluación manual de siempre —
   * esto es la programación automática de CUÁNDO te toca repasarlo. */
  caja?: number
  /** Fecha (epoch ms) desde la que este artículo vuelve a estar "para hoy"
   * en el repaso. Sin valor = para hoy (nunca se calendarizó). */
  proximoRepaso?: number
  /** Repaso FSRS (services/repasoColeccion.ts). Sin valor = se parte de `caja`. */
  fsrs?: { fase: 'nueva' | 'aprendiendo' | 'repaso'; estabilidad: number; dificultad: number; ultima: number | null; olvidos: number }
}

/** EXPERIMENTAL: modo de visualización de las fichas dentro de una colección. */
export type ModoVistaColeccion = 'mamposteria' | 'horizontal' | 'pizarra' | 'arbol'

/** EXPERIMENTAL: función que cumple un artículo dentro del razonamiento
 * jurídico, elegida libremente por el usuario (no se infiere del código de
 * origen, que ya tiene su propio color). */
export type FuncionJuridica = 'regla_general' | 'excepcion' | 'concepto' | 'procedimiento' | 'sancion' | 'complementaria'

/** EXPERIMENTAL: tipo de relación jurídica entre dos artículos, elegido por
 * el usuario al crear una conexión en la pizarra. */
export type TipoRelacion =
  | 'desarrolla'
  | 'complementa'
  | 'limita'
  | 'excepcion'
  | 'consecuencia'
  | 'remite_a'
  | 'relacionado_con'
  | 'contradice'
  | 'mismo_concepto'

/** EXPERIMENTAL: referencia liviana a un artículo dentro de una colección,
 * usada para apuntar los extremos de una conexión. */
export interface RefArticuloColeccion {
  codigo: CodigoTipo
  articulo: string
}

/** EXPERIMENTAL: conexión dirigida entre dos artículos de la misma colección,
 * creada a mano por el usuario en modo pizarra. No existe en main. */
export interface ConexionColeccion {
  id: string
  desde: RefArticuloColeccion
  hasta: RefArticuloColeccion
  tipo: TipoRelacion
}

/** EXPERIMENTAL: agrupación visual de varios artículos en la pizarra, con
 * nombre propio (ej. "Modos de extinción"). El recuadro se calcula en vivo
 * a partir de la posición actual de sus miembros, no se guarda una posición
 * ni tamaño fijo del grupo. */
export interface GrupoColeccion {
  id: string
  titulo: string
  articulos: RefArticuloColeccion[]
}

/** Agrupación libre de artículos (potencialmente de distintos códigos) bajo
 * un tema elegido por el usuario, ej. "Extinción de los contratos". A
 * diferencia de Canvas (que representa relaciones), acá se muestran los
 * artículos completos, literalmente, uno tras otro. */
export interface Coleccion {
  id: string
  titulo: string
  articulos: ArticuloColeccion[]
  fechaCreacion: number
  fechaModificacion: number
  /** EXPERIMENTAL (rama experimento-visualizacion): conexiones tipadas entre
   * artículos, creadas en modo pizarra. No existe en main. */
  conexiones?: ConexionColeccion[]
  /** EXPERIMENTAL (rama experimento-visualizacion): agrupaciones visuales
   * creadas en modo pizarra. No existe en main. */
  grupos?: GrupoColeccion[]
  /** Id de un Mapa mental sobre el mismo tema, para poder saltar de uno a
   * otro sin tener que buscarlo — ej. la Colección "Recurso de protección"
   * junto con el Mapa mental "Recurso de Protección — Cómo redactarlo". Un
   * solo lado guarda el vínculo (acá); Mapas mentales solo lo consulta,
   * para no tener que mantener sincronizados dos punteros. */
  mapaMentalVinculado?: string
  /** Si es una «colección del curso»: publicada por quien la armó (o recibida de él) con una versión, para que
   *  al llegar una versión nueva se actualice esta en vez de duplicarla. Ver services/compartirColeccion.ts. */
  oficial?: PublicacionColeccion
}

/** Datos de una colección publicada para un curso. Prima Lex no verifica quién la publicó. */
export interface PublicacionColeccion {
  /** Identifica la colección entre versiones: lo crea quien la publica por primera vez. */
  origenId: string
  /** Curso o asignatura a la que va dirigida, p. ej. «Derecho Civil I, sección 2». */
  curso: string
  autor?: string
  version: number
}

/** Lo mínimo que hace falta para reconstruir una Colección al importarla
 * desde un link o archivo compartido — SIN el texto de cada artículo (eso
 * ya lo tiene el propio código indexado localmente en quien la recibe, no
 * hace falta duplicarlo) y sin id/fechas propias (se generan de nuevo al
 * importar, ver importarColeccion en useStore.ts). Ver services/compartirColeccion.ts. */
export interface ColeccionCompartida {
  titulo: string
  articulos: ArticuloColeccion[]
  conexiones?: ConexionColeccion[]
  grupos?: GrupoColeccion[]
  oficial?: PublicacionColeccion
}

export interface ConsultaHistorial {
  id: string
  titulo: string
  modulo: VistaId
  fecha: Date
  mensajes: Mensaje[]
}

export interface Favorito {
  id: string
  tipo: 'articulo' | 'consulta'
  titulo: string
  contenido: string
  fecha: Date
}

export interface Articulo {
  a: string
  t: string
  libro?: string | null
  titulo?: string | null
  capitulo?: string | null
  parrafo?: string | null
}

export interface CodigoData {
  codigo: string
  tipo: CodigoTipo
  fuente: string
  total_articulos: number
  total_transitorios?: number
  articulos: Articulo[]
}

export interface Cita {
  articulo: string
  titulo: string
  texto_original: string
  relevancia: string
  tipo?: CodigoTipo
}

export interface Jurisprudencia {
  organo: string
  referencia: string
  resumen: string
}

export interface Mensaje {
  id: string
  rol: 'user' | 'assistant'
  contenido: string
  citas?: Cita[]
  /** Etiquetas "Art. N" mencionadas pero no presentes en el contexto: la UI las marca. */
  citasNoVerificadas?: string[]
  jurisprudencia?: Jurisprudencia[]
  /** Valoración del usuario sobre esta respuesta (solo aplica a rol 'assistant'). */
  valoracion?: 'util' | 'no_util'
  /** Comentario opcional cuando la valoración es negativa. */
  comentarioValoracion?: string
  timestamp: Date
}

export interface CodigoActivo {
  tipo: CodigoTipo
  nombre: string
  nombreCorto: string
  descripcion: string
  categoria: CategoriaCodigo
  activo: boolean
  cargado: boolean
  bloqueado?: boolean
}

export interface PasoSituacion {
  id: string
  pregunta: string
  preguntaSimple: string
  tipo: 'opciones' | 'texto' | 'numero'
  opciones?: string[]
  respuesta?: string
}

export type TipoPregunta = 'opciones' | 'texto' | 'numero' | 'fecha'

export interface PreguntaSituacion {
  id: string
  pregunta: string
  preguntaSimple: string
  tipo: TipoPregunta
  opciones?: string[]
  placeholder?: string
  obligatoria?: boolean
}

export interface AreaSituacion {
  id: string
  titulo: string
  icono: string
  descripcion: string
  codigo: CodigoTipo
  preguntas: PreguntaSituacion[]
}

export interface RespuestaSituacion {
  preguntaId: string
  valor: string
}

export interface PasoAccion {
  titulo: string
  detalle: string
  plazo?: string
  urgente?: boolean
}

export interface ResultadoSituacion {
  diagnostico: string
  marcoLegal: Cita[]
  pasos: PasoAccion[]
  plazosCriticos: string[]
  dondeAcudir: string[]
  modeloUsado: string
}

export interface RelacionNorma {
  desde: string
  hasta: string
  tipo: 'complementa' | 'modifica' | 'deroga' | 'remite'
}

export interface Modulo {
  id: string
  nombre: string
  descripcion: string
  icono: string
  color: string
  orden: number
  temasIncluidos: number
  /** Código del Explorador al que navega la tarjeta ("Explorar" abre este
   *  código directamente) -- null cuando el módulo no corresponde a un solo
   *  código (ej. agrupa varias leyes especiales). */
  codigoRelacionado: CodigoTipo | null
}

export interface ProgresoModulo {
  moduloId: string
  porcentajeDominio: number
  temasCompletados: number
  ultimaActividad: number | null
  ejerciciosResueltos: number
  tasaAcierto: number
}

/** Espacio de estudio personal por Módulo -- a diferencia del contenido
 *  legal (códigos, jurisprudencia), estos son datos propios del usuario
 *  sobre su propio ramo (clases, evaluaciones, bibliografía, apuntes).
 *  Todo arranca vacío: no hay contenido "de fábrica" que cargar. */
export interface SesionClase {
  id: string
  fecha: string // YYYY-MM-DD
  /** Hora de inicio HH:MM (viene del horario del ramo al generar las clases). */
  hora?: string
  /** Asistencia: true = fui, false = falté, sin valor = sin registrar. */
  asistio?: boolean
  /** Sala o lugar de la clase (viene del bloque del horario). */
  sala?: string
  tema: string
  notas?: string
  completada: boolean
  /** Cuándo se tocó por última vez (la pone el store): al sincronizar entre dispositivos gana la copia más reciente. */
  actualizada?: number
}

export type TipoEvaluacion = 'escrita' | 'oral' | 'control' | 'trabajo'

export interface EvaluacionModulo {
  id: string
  nombre: string
  fecha: string // YYYY-MM-DD
  ponderacion: number // 0-100, % que vale sobre la nota final del ramo
  notaMaxima: number // ej. 7 (escala chilena) o 100
  nota: number | null // null = aún no rendida o sin calificar
  /** Cómo se rinde: con el tiempo se ve el patrón («en las orales me va peor»). */
  tipo?: TipoEvaluacion
  /** Qué falló o qué funcionó, en una línea, anotado al ver la nota. */
  revision?: string
  /** Unidades del temario que entran en esta evaluación (sin valor = no se marcó). */
  unidadIds?: string[]
  /** Cuándo se tocó por última vez (la pone el store): al sincronizar entre dispositivos gana la copia más reciente. */
  actualizada?: number
}

/** Archivo que la persona adjuntó a un texto. El archivo en sí vive solo en el dispositivo (ver services/almacenArchivos.ts);
 *  aquí van sus datos, que sí viajan con el respaldo. */
export interface ArchivoTexto {
  id: string
  nombre: string
  tamano: number
  tipo: string
}

export interface TextoObligatorio {
  id: string
  titulo: string
  autor?: string
  leido: boolean
  enlace?: string
  /** PDF u otro archivo adjunto desde este dispositivo. */
  archivo?: ArchivoTexto
  /** Artículo del código del propio Módulo al que se refiere este texto (ej.
   *  "Art. 1545") -- el código en sí es el `codigoRelacionado` del Módulo
   *  contenedor, no hace falta repetirlo acá. */
  articuloRelacionado?: string
  /** Sesión de clase (SesionClase['id']) para la que es lectura asignada. */
  claseId?: string
  /** Cuándo se tocó por última vez (la pone el store): al sincronizar entre dispositivos gana la copia más reciente. */
  actualizada?: number
}

export interface ApunteModulo {
  id: string
  titulo: string
  contenido: string
  fechaCreacion: number
  fechaModificacion: number
  /** Sesión de clase (SesionClase['id']) de la que son estos apuntes. */
  claseId?: string
  /** Cuaderno (CuadernoApuntes['id']) que agrupa este apunte -- ausente =
   *  apunte suelto, sin cuaderno asignado. */
  cuadernoId?: string
  /** Artículo del código del Módulo sobre el que es este apunte (ver la
   *  misma nota en TextoObligatorio.articuloRelacionado). */
  articuloRelacionado?: string
  /** Unidad del temario del ramo (UnidadRamo['id']) a la que pertenece. */
  unidadId?: string
}

/** Tipo de pregunta del modo prueba (alternativas por tipo, o desarrollo). */
export type TipoPrueba = 'definicion' | 'termino' | 'hueco' | 'numero' | 'desarrollo'

/** Registro de una pregunta del modo prueba: cuántas veces se acertó y se falló y cómo salió la última. Se guarda por id
 *  de pregunta (ver services/registroPrueba.ts). */
export interface RegistroPrueba {
  tipo: TipoPrueba
  etiqueta: string
  /** Id de la tarjeta (alternativas) o del tema (desarrollo). */
  origen: string
  ramoId?: string
  unidadId?: string
  aciertos: number
  fallos: number
  /** epoch ms del último intento. */
  ultimo: number
  /** Resultado del último intento. */
  ok: boolean
  /** Desarrollo: puntos que faltaron en la última respuesta fallada. */
  faltaron?: string[]
}

/** Unidad del temario de un ramo (el programa del curso): agrupa apuntes y
 *  permite marcar qué entra en cada evaluación. */
export interface UnidadRamo {
  id: string
  nombre: string
}

/** Agrupador de Apuntes dentro de un Módulo (ej. "Cuaderno de audiencias"),
 *  para no dejar todos los apuntes como una lista plana sin organizar. */
export interface CuadernoApuntes {
  id: string
  nombre: string
}

/** Brief de un fallo/sentencia, con la estructura IRAC/FIRAC que se enseña
 *  para analizar jurisprudencia (Hechos, Cuestión jurídica, Norma aplicable,
 *  Análisis, Conclusión) -- llenado a mano por el usuario, no generado. */
export interface BriefCaso {
  id: string
  caratula: string
  tribunal?: string
  fecha?: string
  hechos: string
  cuestionJuridica: string
  normaAplicable: string
  analisis: string
  conclusion: string
  claseId?: string
  /** Artículo del código del Módulo del que trata este caso (ver la misma
   *  nota en TextoObligatorio.articuloRelacionado). */
  articuloRelacionado?: string
  fechaCreacion: number
  fechaModificacion: number
}

/** Estado de repaso (Leitner) de una tarjeta generada por reglas desde un
 *  apunte (ver services/tarjetasApunte.ts). Se guarda por id de tarjeta,
 *  aparte del apunte, para que editar el texto no toque el progreso. */
export interface EstadoTarjetaRepaso {
  /** Caja 1-5 aproximada al intervalo actual (venía del repaso Leitner; se
   *  mantiene para ordenar y para los datos guardados antes de FSRS). */
  caja: number
  /** epoch ms desde el que vuelve a estar "para hoy" */
  proximo: number
  aciertos: number
  fallos: number
  ultimo: number
  /** Repaso FSRS (services/fsrs.ts). Ausentes en tarjetas guardadas con el
   *  repaso anterior: se parte de la caja que tenían. */
  fase?: 'nueva' | 'aprendiendo' | 'repaso'
  estabilidad?: number
  dificultad?: number
  olvidos?: number
}

export interface DatosAcademicosModulo {
  clases: SesionClase[]
  evaluaciones: EvaluacionModulo[]
  textos: TextoObligatorio[]
  apuntes: ApunteModulo[]
  cuadernos: CuadernoApuntes[]
  briefs: BriefCaso[]
  /** Temario del ramo (llegó después: puede faltar). */
  unidades?: UnidadRamo[]
}

/** Ramo concreto que el usuario cursa (con su propio profesor, horario,
 *  código y semestre) -- a diferencia de Modulo, que es un área del derecho
 *  fija y permanente del catálogo. Un Ramo se vincula a uno o más Módulos
 *  (ej. "Historia del Derecho Chileno" podría tocar Civil y Constitucional). */
/** Un bloque semanal de clase de un ramo. */
export interface BloqueHorario {
  /** 0 = lunes … 6 = domingo */
  dia: number
  /** HH:MM */
  inicio: string
  fin?: string
  /** Sala o lugar de este bloque (puede cambiar de un día a otro). */
  sala?: string
}

/** Diseño decorativo de la franja de color de un ramo (sin valor = uno por defecto según el ramo). */
export type DisenoRamo = 'olas' | 'facetas' | 'arcos' | 'rayas'

export interface Ramo {
  id: string
  nombre: string
  /** Horario estructurado: permite generar las clases del semestre. */
  bloques?: BloqueHorario[]
  /** % mínimo de asistencia que exige el ramo (por defecto 75). */
  asistenciaMin?: number
  semestre?: string
  codigoCurso?: string
  /** Primer profesor (se mantiene por compatibilidad con copias y respaldos antiguos). */
  profesor?: string
  /** Todos los profesores del ramo: algunos ramos tienen varios. Manda sobre `profesor`. */
  profesores?: string[]
  email?: string
  horario?: string
  sala?: string
  syllabusUrl?: string
  /** Diseño de la franja de color de su ficha. */
  diseno?: DisenoRamo
  modulosVinculados: string[]
  /** Icono propio (clase tabler, ej. "ti-school") -- independiente de los
   *  Módulos vinculados: un Ramo sin ningún Módulo afín (ej. "Principios
   *  Fundamentales del Derecho Privado") igual necesita su propia identidad
   *  visual. Sin valor = icono por defecto (ver DEFAULT_ICONO_RAMO). */
  icono?: string
  /** Color propio, mismo criterio que icono. Sin valor = verde de acento
   *  de la app (var(--accent-base)). */
  color?: string
  /** Asignatura de ejemplo para probar la app (primer uso): se borran todas juntas desde Hoy. */
  ejemplo?: boolean
}

/** Tarea del plan personal del estudiante (vista Tareas / Hoy). Distinta de
 *  las clases, evaluaciones y textos de cada módulo, que viven en
 *  `academicoModulos`. Lleva `actualizada` desde el inicio para poder
 *  sincronizar entre dispositivos por elemento más adelante. */
export type PrioridadTarea = 'alta' | 'media' | 'baja'

export interface SubtareaPlan {
  id: string
  titulo: string
  hecha: boolean
}

export interface TareaPlan {
  id: string
  titulo: string
  /** id de un Ramo propio o de un Módulo del catálogo; null = sin ramo. */
  ramoId: string | null
  /** YYYY-MM-DD; null = sin fecha. */
  fecha: string | null
  prioridad: PrioridadTarea
  hecha: boolean
  /** YYYY-MM-DD en que se marcó como hecha. */
  hechaEn: string | null
  subtareas: SubtareaPlan[]
  /** Minutos de enfoque (Pomodoro) dedicados a esta tarea. */
  minutosEnfocados?: number
  /** Si la creó un plan de estudio: `eval:<id de la evaluación>`. */
  origen?: string
  creada: number
  actualizada: number
}
