import type { PreguntaDestello } from '../types'

// Banco del quiz. Cada pregunta sale del texto de un artículo que está en
// src/data (fuente BCN) y la explicación cita ese texto entre « ». El test
// destelloPreguntas.test.ts comprueba que cada cita exista en el artículo
// indicado: si agregas una pregunta, cita textual y con el código correcto.
export const PREGUNTAS_DESTELLO: PreguntaDestello[] = [
  // ============ CONSTITUCIÓN POLÍTICA (con) ============
  {
    id: 'con-art1-libres-iguales',
    articulo: 'Art. 1 CPR',
    pregunta: 'Según el inciso primero del artículo 1 de la Constitución, ¿cómo nacen las personas?',
    descripcionBreve: 'Bases de la institucionalidad',
    opciones: [
      'Libres e iguales en dignidad y derechos',
      'Iguales ante la ley, pero no en dignidad',
      'Con los derechos que les reconozca la ley',
      'Libres, pero sujetas a la soberanía del Estado',
    ],
    respuestaCorrecta: 0,
    codigo: 'con',
    dificultad: 'facil',
    explicacion: 'El artículo 1 parte así: «Las personas nacen libres e iguales en dignidad y derechos.»',
  },
  {
    id: 'con-art20-proteccion',
    articulo: 'Art. 20 CPR',
    pregunta: '¿Ante qué tribunal se presenta la acción (recurso) de protección del artículo 20?',
    descripcionBreve: 'Acción de protección',
    opciones: [
      'La Corte Suprema',
      'El Tribunal Constitucional',
      'La Corte de Apelaciones respectiva',
      'El juzgado de letras del domicilio del afectado',
    ],
    respuestaCorrecta: 2,
    codigo: 'con',
    dificultad: 'normal',
    explicacion:
      'El afectado «podrá ocurrir por sí o por cualquiera a su nombre, a la Corte de Apelaciones respectiva». La protección no ampara todos los derechos del artículo 19, sino los números que el artículo 20 enumera.',
  },
  {
    id: 'con-art21-amparo',
    articulo: 'Art. 21 CPR',
    pregunta: '¿Qué situación protege la acción de amparo del artículo 21?',
    descripcionBreve: 'Acción de amparo',
    opciones: [
      'La privación de la propiedad sin indemnización',
      'La de quien está arrestado, detenido o preso con infracción de la Constitución o las leyes',
      'Cualquier acto arbitrario de la administración',
      'La negativa a entregar información pública',
    ],
    respuestaCorrecta: 1,
    codigo: 'con',
    dificultad: 'normal',
    explicacion:
      'Procede para «Todo individuo que se hallare arrestado, detenido o preso con infracción de lo dispuesto en la Constitución o en las leyes». No se confunde con la protección del artículo 20.',
  },

  // ============ CÓDIGO CIVIL (civ) ============
  {
    id: 'civ-art8-ignorancia',
    articulo: 'Art. 8 CC',
    pregunta: '¿Desde cuándo nadie puede alegar ignorancia de la ley, según el artículo 8 del Código Civil?',
    descripcionBreve: 'Presunción de conocimiento de la ley',
    opciones: [
      'Desde que se aprueba en el Congreso',
      'Desde que se promulga',
      'Desde que ha entrado en vigencia',
      'Seis meses después de publicada',
    ],
    respuestaCorrecta: 2,
    codigo: 'civ',
    dificultad: 'facil',
    explicacion: '«Nadie podrá alegar ignorancia de la ley después que ésta haya entrado en vigencia.»',
  },
  {
    id: 'civ-art74-existencia',
    articulo: 'Art. 74 CC',
    pregunta: '¿Cuándo principia la existencia legal de toda persona?',
    descripcionBreve: 'Existencia legal',
    opciones: [
      'En la concepción',
      'Al nacer, esto es, al separarse completamente de su madre',
      'Al inscribirse en el Registro Civil',
      'Veinticuatro horas después del parto',
    ],
    respuestaCorrecta: 1,
    codigo: 'civ',
    dificultad: 'facil',
    explicacion:
      '«La existencia legal de toda persona principia al nacer, esto es, al separarse completamente de su madre.»',
  },
  {
    id: 'civ-art1445-requisitos',
    articulo: 'Art. 1445 CC',
    pregunta: '¿Cuál de estos NO es uno de los requisitos que exige el artículo 1445 para que una persona se obligue?',
    descripcionBreve: 'Requisitos del acto jurídico',
    opciones: [
      'Que sea legalmente capaz',
      'Que recaiga sobre un objeto lícito',
      'Que tenga una causa lícita',
      'Que conste por escrito',
    ],
    respuestaCorrecta: 3,
    codigo: 'civ',
    dificultad: 'normal',
    explicacion:
      'El artículo 1445 exige capacidad, consentimiento sin vicio, objeto lícito y causa lícita. Sobre la capacidad agrega: «La capacidad legal de una persona consiste en poderse obligar por sí misma, y sin el ministerio o la autorización de otra.»',
  },
  {
    id: 'civ-art2515-prescripcion',
    articulo: 'Art. 2515 CC',
    pregunta: '¿En qué plazo prescriben en general las acciones ordinarias?',
    descripcionBreve: 'Prescripción extintiva',
    opciones: ['Tres años', 'Cinco años', 'Diez años', 'Quince años'],
    respuestaCorrecta: 1,
    codigo: 'civ',
    dificultad: 'normal',
    explicacion:
      '«Este tiempo es en general de tres años para las acciones ejecutivas y de cinco para las ordinarias.»',
  },

  // ============ CÓDIGO PENAL (pen) ============
  {
    id: 'pen-art1-delito',
    articulo: 'Art. 1 CP',
    pregunta: '¿Cómo define el Código Penal el delito?',
    descripcionBreve: 'Concepto de delito',
    opciones: [
      'Todo hecho que cause daño a otra persona',
      'Toda acción u omisión voluntaria penada por la ley',
      'Toda conducta contraria a la moral pública',
      'Toda infracción que conozca un tribunal penal',
    ],
    respuestaCorrecta: 1,
    codigo: 'pen',
    dificultad: 'facil',
    explicacion:
      '«Es delito toda acción u omisión voluntaria penada por la ley.» Además, esas acciones u omisiones «se reputan siempre voluntarias, a no ser que conste lo contrario.»',
  },
  {
    id: 'pen-art3-clasificacion',
    articulo: 'Art. 3 CP',
    pregunta: 'Atendida su gravedad, ¿cómo se dividen los delitos?',
    descripcionBreve: 'Clasificación de los delitos',
    opciones: [
      'Dolosos y culposos',
      'De acción y de omisión',
      'Crímenes, simples delitos y faltas',
      'Graves, menos graves y leves',
    ],
    respuestaCorrecta: 2,
    codigo: 'pen',
    dificultad: 'facil',
    explicacion:
      '«Los delitos, atendida su gravedad, se dividen en crímenes, simples delitos y faltas», según la pena que les asigna la escala general del artículo 21.',
  },
  {
    id: 'pen-art10-menor',
    articulo: 'Art. 10 CP',
    pregunta: 'Según el artículo 10 n° 2 del Código Penal, ¿quién está exento de responsabilidad criminal?',
    descripcionBreve: 'Eximentes: minoría de edad',
    opciones: [
      'El menor de catorce años, sin excepción',
      'El menor de dieciséis años',
      'El menor de dieciocho años',
      'El menor de veintiún años',
    ],
    respuestaCorrecta: 2,
    codigo: 'pen',
    dificultad: 'normal',
    explicacion:
      'Está exento «El menor de dieciocho años.» Y agrega: «La responsabilidad de los menores de dieciocho años y mayores de catorce se regulará por lo dispuesto en la ley de responsabilidad penal juvenil.»',
  },

  // ============ CÓDIGO DEL TRABAJO (lab) ============
  {
    id: 'lab-art7-contrato',
    articulo: 'Art. 7 CT',
    pregunta: 'En el contrato individual de trabajo, ¿en qué condiciones presta servicios el trabajador?',
    descripcionBreve: 'Concepto de contrato de trabajo',
    opciones: [
      'Con total autonomía',
      'Bajo dependencia y subordinación del empleador',
      'Solo por un plazo fijo',
      'A cambio de una participación en las utilidades',
    ],
    respuestaCorrecta: 1,
    codigo: 'lab',
    dificultad: 'facil',
    explicacion:
      'El trabajador se obliga «a prestar servicios personales bajo dependencia y subordinación del primero», y el empleador «a pagar por estos servicios una remuneración determinada.»',
  },
  {
    id: 'lab-art5-irrenunciables',
    articulo: 'Art. 5 CT',
    pregunta: '¿Hasta cuándo son irrenunciables los derechos establecidos por las leyes laborales?',
    descripcionBreve: 'Irrenunciabilidad de derechos',
    opciones: [
      'Mientras subsista el contrato de trabajo',
      'Solo durante el período de prueba',
      'Hasta que el trabajador cumpla un año en la empresa',
      'Nunca: pueden renunciarse por escrito',
    ],
    respuestaCorrecta: 0,
    codigo: 'lab',
    dificultad: 'normal',
    explicacion:
      '«Los derechos establecidos por las leyes laborales son irrenunciables, mientras subsista el contrato de trabajo.»',
  },
  {
    id: 'lab-art160-sin-indemnizacion',
    articulo: 'Art. 160 CT',
    pregunta: 'El artículo 160 regula el término del contrato…',
    descripcionBreve: 'Despido por causales disciplinarias',
    opciones: [
      'Por mutuo acuerdo de las partes',
      'Sin derecho a indemnización alguna, por las causales que enumera',
      'Por necesidades de la empresa',
      'Por muerte del trabajador',
    ],
    respuestaCorrecta: 1,
    codigo: 'lab',
    dificultad: 'normal',
    explicacion:
      '«El contrato de trabajo termina sin derecho a indemnización alguna cuando el empleador le ponga término invocando una o más de las siguientes causales», como la falta de probidad o el acoso sexual o laboral.',
  },

  // ============ CÓDIGO TRIBUTARIO (tri) ============
  {
    id: 'tri-art1-ambito',
    articulo: 'Art. 1 CTrib',
    pregunta: '¿A qué materias se aplica el Código Tributario?',
    descripcionBreve: 'Ámbito de aplicación',
    opciones: [
      'A todos los tributos, incluidos los municipales',
      'Solo a los impuestos al comercio exterior',
      'Exclusivamente a la tributación fiscal interna de competencia del SII',
      'A las contribuciones de bienes raíces únicamente',
    ],
    respuestaCorrecta: 2,
    codigo: 'tri',
    dificultad: 'normal',
    explicacion:
      'Sus disposiciones se aplican «exclusivamente a las materias de tributación fiscal interna que sean, según la ley, de la competencia del Servicio de Impuestos Internos.»',
  },
  {
    id: 'tri-art2-supletorio',
    articulo: 'Art. 2 CTrib',
    pregunta: '¿Qué normas se aplican en lo no previsto por el Código Tributario y las leyes tributarias?',
    descripcionBreve: 'Derecho supletorio',
    opciones: [
      'Las circulares del SII',
      'Las normas de derecho común contenidas en leyes generales o especiales',
      'La costumbre tributaria',
      'Ninguna: el juez debe abstenerse',
    ],
    respuestaCorrecta: 1,
    codigo: 'tri',
    dificultad: 'normal',
    explicacion:
      '«En lo no previsto por este Código y demás leyes tributarias, se aplicarán las normas de derecho común contenidas en leyes generales o especiales.»',
  },
  {
    id: 'tri-art200-plazo',
    articulo: 'Art. 200 CTrib',
    pregunta: 'Por regla general, ¿en qué plazo puede el Servicio liquidar, revisar y girar un impuesto?',
    descripcionBreve: 'Plazo de fiscalización del SII',
    opciones: ['Un año', 'Tres años', 'Cinco años', 'Diez años'],
    respuestaCorrecta: 1,
    codigo: 'tri',
    dificultad: 'dificil',
    explicacion:
      'Puede hacerlo «dentro del término de tres años contado desde la expiración del plazo legal en que debió efectuarse el pago». El plazo sube a seis años si la declaración no se presentó o fue maliciosamente falsa.',
  },

  // ============ CÓDIGO DE PROCEDIMIENTO CIVIL (pci) ============
  {
    id: 'pci-art1-ambito',
    articulo: 'Art. 1 CPC',
    pregunta: '¿Qué rigen las disposiciones del Código de Procedimiento Civil, según su artículo 1?',
    descripcionBreve: 'Ámbito del Código de Procedimiento Civil',
    opciones: [
      'Solo los juicios ejecutivos',
      'El procedimiento de las contiendas civiles entre partes y de los actos de jurisdicción no contenciosa',
      'La organización de los tribunales',
      'Los procedimientos penales y civiles por igual',
    ],
    respuestaCorrecta: 1,
    codigo: 'pci',
    dificultad: 'facil',
    explicacion:
      '«Las disposiciones de este Código rigen el procedimiento de las contiendas civiles entre partes y de los actos de jurisdicción no contenciosa, cuyo conocimiento corresponda a los Tribunales de Justicia.» La organización de los tribunales está en el Código Orgánico de Tribunales.',
  },
  {
    id: 'pci-art254-demanda',
    articulo: 'Art. 254 CPC',
    pregunta: '¿Cuál de estos elementos debe contener la demanda según el artículo 254?',
    descripcionBreve: 'Requisitos de la demanda',
    opciones: [
      'La lista de testigos',
      'El monto de las costas',
      'La designación del tribunal ante quien se entabla',
      'La firma de un receptor judicial',
    ],
    respuestaCorrecta: 2,
    codigo: 'pci',
    dificultad: 'normal',
    explicacion:
      'El primer requisito es «La designación del tribunal ante quien se entabla». También exige, entre otros, «La exposición clara de los hechos y fundamentos de derecho en que se apoya».',
  },
  {
    id: 'pci-art258-emplazamiento',
    articulo: 'Art. 258 CPC',
    pregunta: 'Si el demandado es notificado en el territorio jurisdiccional del tribunal, ¿cuál es el término de emplazamiento para contestar la demanda?',
    descripcionBreve: 'Término de emplazamiento',
    opciones: ['Diez días', 'Quince días', 'Dieciocho días', 'Treinta días'],
    respuestaCorrecta: 2,
    codigo: 'pci',
    dificultad: 'normal',
    explicacion:
      '«El término de emplazamiento para contestar la demanda será de dieciocho días si el demandado es notificado en el territorio jurisdiccional del tribunal en que se haya presentado la demanda.»',
  },

  // ============ CÓDIGO PROCESAL PENAL (ppe) ============
  {
    id: 'ppe-art1-juicio-previo',
    articulo: 'Art. 1 CPP',
    pregunta: '¿Qué garantía consagra el artículo 1 del Código Procesal Penal?',
    descripcionBreve: 'Juicio previo y única persecución',
    opciones: [
      'Juicio previo y única persecución',
      'Derecho a guardar silencio',
      'Publicidad de la investigación',
      'Doble instancia obligatoria',
    ],
    respuestaCorrecta: 0,
    codigo: 'ppe',
    dificultad: 'facil',
    explicacion:
      'Su epígrafe es «Juicio previo y única persecución». Dispone que «Toda persona tiene derecho a un juicio previo, oral y público» y que quien fue condenado, absuelto o sobreseído definitivamente no puede ser procesado de nuevo por el mismo hecho.',
  },
  {
    id: 'ppe-art3-ministerio-publico',
    articulo: 'Art. 3 CPP',
    pregunta: '¿Quién dirige en forma exclusiva la investigación penal?',
    descripcionBreve: 'Exclusividad de la investigación',
    opciones: [
      'El juez de garantía',
      'La policía',
      'El ministerio público',
      'El tribunal de juicio oral en lo penal',
    ],
    respuestaCorrecta: 2,
    codigo: 'ppe',
    dificultad: 'facil',
    explicacion:
      '«El ministerio público dirigirá en forma exclusiva la investigación de los hechos constitutivos de delito», incluidos los que acreditaren la inocencia del imputado.',
  },
  {
    id: 'ppe-art4-inocencia',
    articulo: 'Art. 4 CPP',
    pregunta: 'Según la presunción de inocencia, ¿hasta cuándo una persona no puede ser considerada culpable?',
    descripcionBreve: 'Presunción de inocencia',
    opciones: [
      'Hasta que sea formalizada',
      'Hasta que se dicte acusación',
      'Mientras no sea condenada por una sentencia firme',
      'Hasta que el fiscal cierre la investigación',
    ],
    respuestaCorrecta: 2,
    codigo: 'ppe',
    dificultad: 'normal',
    explicacion:
      '«Ninguna persona será considerada culpable ni tratada como tal en tanto no fuere condenada por una sentencia firme.»',
  },

  // ============ LEY DE MATRIMONIO CIVIL (mat) ============
  {
    id: 'mat-art5-edad',
    articulo: 'Art. 5 Ley 19.947',
    pregunta: 'Según el artículo 5 de la Ley de Matrimonio Civil, ¿quiénes no pueden contraer matrimonio por su edad?',
    descripcionBreve: 'Impedimentos dirimentes',
    opciones: [
      'Los menores de dieciséis años',
      'Los menores de dieciocho años',
      'Los menores de veintiún años',
      'Los menores de dieciocho años sin autorización de sus padres',
    ],
    respuestaCorrecta: 1,
    codigo: 'mat',
    dificultad: 'normal',
    explicacion:
      'Entre los impedimentos está «Los menores de dieciocho años». El texto anterior permitía casarse desde los dieciséis con el asentimiento de ciertas personas; hoy ya no.',
  },
  {
    id: 'mat-art54-culpa',
    articulo: 'Art. 54 Ley 19.947',
    pregunta: '¿Cuándo puede demandarse el divorcio por culpa según el artículo 54?',
    descripcionBreve: 'Divorcio por culpa',
    opciones: [
      'Cuando los cónyuges lo pidan de común acuerdo',
      'Por falta imputable al otro cónyuge que constituya una violación grave de los deberes del matrimonio y torne intolerable la vida en común',
      'Después de un año de matrimonio, sin más requisitos',
      'Solo por infidelidad comprobada',
    ],
    respuestaCorrecta: 1,
    codigo: 'mat',
    dificultad: 'normal',
    explicacion:
      'Puede pedirlo un cónyuge «por falta imputable al otro, siempre que constituya una violación grave de los deberes y obligaciones que les impone el matrimonio, o de los deberes y obligaciones para con los hijos, que torne intolerable la vida en común.»',
  },
  {
    id: 'mat-art55-comun-acuerdo',
    articulo: 'Art. 55 Ley 19.947',
    pregunta: 'Para el divorcio de común acuerdo, ¿por cuánto tiempo debe haber cesado la convivencia?',
    descripcionBreve: 'Divorcio por cese de convivencia',
    opciones: [
      'Más de seis meses',
      'Más de un año',
      'Al menos tres años',
      'Al menos cinco años',
    ],
    respuestaCorrecta: 1,
    codigo: 'mat',
    dificultad: 'normal',
    explicacion:
      'Procede si ambos cónyuges lo piden y acreditan «que ha cesado su convivencia durante un lapso mayor de un año.» El divorcio unilateral por cese de convivencia exige «a lo menos, tres años».',
  },
]

/**
 * Obtiene preguntas filtradas por código
 */
export function obtenerPreguntasPorCodigo(codigo: string): PreguntaDestello[] {
  return PREGUNTAS_DESTELLO.filter((p) => p.codigo === codigo)
}

/**
 * Obtiene una pregunta aleatoria (para spaced repetition)
 */
export function obtenerPreguntaAleatoria(codigo?: string): PreguntaDestello {
  const preguntas = codigo
    ? obtenerPreguntasPorCodigo(codigo)
    : PREGUNTAS_DESTELLO
  const random = Math.floor(Math.random() * preguntas.length)
  return preguntas[random]
}

/**
 * Obtiene N preguntas aleatorias
 */
export function obtenerVariasPreguntasAleatorias(
  cantidad: number,
  codigo?: string
): PreguntaDestello[] {
  const preguntas = codigo
    ? obtenerPreguntasPorCodigo(codigo)
    : PREGUNTAS_DESTELLO
  const resultado: PreguntaDestello[] = []
  const ids = new Set<string>()

  while (resultado.length < Math.min(cantidad, preguntas.length)) {
    const random = Math.floor(Math.random() * preguntas.length)
    const pregunta = preguntas[random]
    if (!ids.has(pregunta.id)) {
      resultado.push(pregunta)
      ids.add(pregunta.id)
    }
  }

  return resultado
}

/**
 * Obtiene los códigos que tienen preguntas disponibles
 */
export function obtenerCodigosConPreguntas(): string[] {
  const codigosSet = new Set(PREGUNTAS_DESTELLO.map((p) => p.codigo))
  return Array.from(codigosSet).sort()
}
