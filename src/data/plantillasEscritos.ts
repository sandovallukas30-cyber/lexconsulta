/** Modelos de escritos para estudiar su estructura. Cada parte trae el texto base (con [corchetes] para
 *  completar) y un comentario que explica para qué sirve. No reemplazan la revisión de un docente o abogado. */
import type { CodigoTipo } from '../types'

export interface ParteEscrito {
  titulo: string
  texto: string
  comentario: string
  ref?: { codigo: CodigoTipo; articulo: string }
}

export interface PlantillaEscrito {
  id: string
  nombre: string
  materia: 'Civil' | 'Penal' | 'Laboral' | 'Constitucional'
  resumen: string
  partes: ParteEscrito[]
}

const pci = (articulo: string) => ({ codigo: 'pci' as const, articulo })
const ppe = (articulo: string) => ({ codigo: 'ppe' as const, articulo })

const TRIBUNAL_CIVIL = 'S. J. L. en lo Civil de [comuna] ([número de juzgado])'
const COMPARECENCIA = '[NOMBRE COMPLETO], [profesión u oficio], domiciliado en [domicilio], en autos caratulados «[DEMANDANTE] con [DEMANDADO]», Rol C-[número]-[año], a US. respetuosamente digo:'

export const PLANTILLAS_ESCRITOS: PlantillaEscrito[] = [
  {
    id: 'simple',
    nombre: 'Escrito simple',
    materia: 'Civil',
    resumen: 'La forma base de casi todo escrito: suma, tribunal, comparecencia y petición.',
    partes: [
      { titulo: 'Suma', texto: 'EN LO PRINCIPAL: [qué se pide]; OTROSÍ: [segunda petición].', comentario: 'Resume el contenido del escrito para que el tribunal sepa de qué trata antes de leerlo.', ref: pci('Art. 30') },
      { titulo: 'Tribunal', texto: TRIBUNAL_CIVIL, comentario: 'A quién se dirige.' },
      { titulo: 'Comparecencia', texto: COMPARECENCIA, comentario: 'Quién habla y en qué causa. Si actúas por otra persona, hay que acreditar la representación.', ref: pci('Art. 6') },
      { titulo: 'Cuerpo', texto: '[Antecedentes y razones de lo que se pide].', comentario: 'Breve y ordenado: primero los hechos, después el derecho.' },
      { titulo: 'Petición', texto: 'POR TANTO,\nRUEGO A US.: [petición concreta].', comentario: 'Lo que el tribunal debe resolver. Lo que no se pide, en principio no se concede.' },
    ],
  },
  {
    id: 'demanda',
    nombre: 'Demanda civil ordinaria',
    materia: 'Civil',
    resumen: 'Los cinco requisitos del artículo 254 del Código de Procedimiento Civil.',
    partes: [
      { titulo: 'Suma', texto: 'EN LO PRINCIPAL: demanda de [materia] en juicio ordinario; PRIMER OTROSÍ: acompaña documentos; SEGUNDO OTROSÍ: patrocinio y poder.', comentario: 'Cada petición accesoria va en un otrosí.', ref: pci('Art. 30') },
      { titulo: 'Tribunal (254 N° 1)', texto: TRIBUNAL_CIVIL, comentario: 'La designación del tribunal ante quien se entabla.', ref: pci('Art. 254') },
      { titulo: 'Demandante y demandado (254 N° 2 y 3)', texto: '[NOMBRE DEMANDANTE], [profesión u oficio], domiciliado en [domicilio], a US. digo:\nQue vengo en deducir demanda en contra de [NOMBRE DEMANDADO], [profesión u oficio], domiciliado en [domicilio].', comentario: 'Nombre, domicilio y profesión u oficio de ambos (y de quienes los representen), más un medio de notificación electrónico del abogado.', ref: pci('Art. 254') },
      { titulo: 'Hechos (254 N° 4)', texto: 'I. LOS HECHOS\n1. [Hecho, con fecha].\n2. [Hecho].', comentario: 'Exposición clara y en orden cronológico. Son lo que después habrá que probar.', ref: pci('Art. 254') },
      { titulo: 'Derecho (254 N° 4)', texto: 'II. EL DERECHO\n[Normas aplicables y cómo se aplican a estos hechos].', comentario: 'No basta citar artículos: hay que conectar cada norma con los hechos.' },
      { titulo: 'Petitorio (254 N° 5)', texto: 'POR TANTO, y de acuerdo con los artículos [..],\nRUEGO A US.: tener por interpuesta demanda en contra de [DEMANDADO], acogerla en todas sus partes y declarar: a) [petición]; b) [petición]; c) que se condena en costas.', comentario: 'Enunciación precisa y clara de lo que se somete al fallo. Si falta algo aquí, el tribunal no puede concederlo.', ref: pci('Art. 254') },
      { titulo: 'Otrosíes', texto: 'PRIMER OTROSÍ: Sírvase US. tener por acompañados los siguientes documentos: [lista].\nSEGUNDO OTROSÍ: Sírvase US. tener presente que designo abogado patrocinante y confiero poder a [nombre], domiciliado en [domicilio].', comentario: 'La primera presentación debe ir patrocinada por abogado y con poder (Ley 18.120).' },
    ],
  },
  {
    id: 'contestacion',
    nombre: 'Contestación de demanda',
    materia: 'Civil',
    resumen: 'Requisitos del artículo 309: excepciones, hechos, derecho y peticiones.',
    partes: [
      { titulo: 'Suma', texto: 'EN LO PRINCIPAL: contesta demanda; OTROSÍ: patrocinio y poder.', comentario: 'Antes de contestar, revisa si corresponde oponer excepciones dilatorias: van en un escrito previo.', ref: pci('Art. 303') },
      { titulo: 'Tribunal y comparecencia (309 N° 1 y 2)', texto: `${TRIBUNAL_CIVIL}\n\n[NOMBRE DEMANDADO], [profesión u oficio], domiciliado en [domicilio], en autos caratulados «[..] con [..]», Rol C-[..], a US. digo:`, comentario: 'Designación del tribunal, datos del demandado y medio de notificación electrónico del abogado.', ref: pci('Art. 309') },
      { titulo: 'Excepciones y defensas (309 N° 3)', texto: 'I. CONTROVIERTO los hechos de la demanda, en particular: [..].\nII. Opongo las siguientes excepciones: [pago, prescripción, etc.], fundadas en [hechos y derecho].', comentario: 'Lo que no se controvierte puede darse por aceptado al fijar los puntos de prueba.', ref: pci('Art. 318') },
      { titulo: 'Peticiones (309 N° 4)', texto: 'POR TANTO,\nRUEGO A US.: tener por contestada la demanda y rechazarla en todas sus partes, con costas.', comentario: 'Precisas y claras, en la conclusión del escrito.', ref: pci('Art. 309') },
    ],
  },
  {
    id: 'reposicion',
    nombre: 'Recurso de reposición',
    materia: 'Civil',
    resumen: 'Para que el mismo tribunal modifique un auto o decreto. Cinco días fatales.',
    partes: [
      { titulo: 'Suma', texto: 'EN LO PRINCIPAL: reposición; OTROSÍ: apelación en subsidio.', comentario: 'La apelación subsidiaria se pide en el mismo escrito, porque su plazo corre igual.', ref: pci('Art. 189') },
      { titulo: 'Comparecencia', texto: `${TRIBUNAL_CIVIL}\n\n${COMPARECENCIA}`, comentario: 'Se presenta ante el mismo tribunal que dictó la resolución.' },
      { titulo: 'Fundamento', texto: 'Que vengo en reponer la resolución de fecha [fecha], que [contenido], por las siguientes razones: [..].', comentario: 'Sin nuevos antecedentes, el plazo es de cinco días fatales desde la notificación.', ref: pci('Art. 181') },
      { titulo: 'Petición', texto: 'POR TANTO,\nRUEGO A US.: acoger la reposición, dejar sin efecto la resolución de fecha [fecha] y, en su lugar, resolver [..].', comentario: 'Di qué resolución quieres que reemplace a la impugnada.' },
    ],
  },
  {
    id: 'apelacion',
    nombre: 'Recurso de apelación civil',
    materia: 'Civil',
    resumen: 'Fundamentos y peticiones concretas; 5 días, o 10 si es sentencia definitiva.',
    partes: [
      { titulo: 'Suma', texto: 'Recurso de apelación.', comentario: 'Se presenta ante el tribunal que dictó la resolución, para que conozca la Corte.' },
      { titulo: 'Comparecencia', texto: `${TRIBUNAL_CIVIL}\n\n${COMPARECENCIA}`, comentario: 'La parte agraviada por la resolución.' },
      { titulo: 'Interposición', texto: 'Que interpongo recurso de apelación en contra de la [resolución / sentencia definitiva] de fecha [fecha], que me causa agravio.', comentario: 'El plazo es fatal: 5 días desde la notificación; 10 para sentencias definitivas.', ref: pci('Art. 189') },
      { titulo: 'Fundamentos de hecho y de derecho', texto: '[Qué está mal en la resolución y por qué].', comentario: 'Sin fundamentos el recurso se declara inadmisible.', ref: pci('Art. 189') },
      { titulo: 'Peticiones concretas', texto: 'POR TANTO,\nRUEGO A US.: conceder el recurso para ante la Il. Corte de Apelaciones de [ciudad], a fin de que revoque la resolución y en su lugar declare [..].', comentario: 'La Corte no puede ir más allá de lo que se le pide.' },
    ],
  },
  {
    id: 'precautoria',
    nombre: 'Medida precautoria',
    materia: 'Civil',
    resumen: 'Para asegurar el resultado de la demanda mientras dura el juicio.',
    partes: [
      { titulo: 'Suma', texto: 'Solicita medida precautoria.', comentario: 'Se tramita como incidente, en cuaderno separado.' },
      { titulo: 'Comparecencia', texto: `${TRIBUNAL_CIVIL}\n\n${COMPARECENCIA}`, comentario: 'La pide el demandante, en cualquier estado del juicio.', ref: pci('Art. 290') },
      { titulo: 'Medida que se pide', texto: 'Que solicito decretar [secuestro / nombramiento de interventor / retención de bienes / prohibición de celebrar actos y contratos] sobre [bienes].', comentario: 'Son las cuatro medidas del artículo 290.', ref: pci('Art. 290') },
      { titulo: 'Fundamento', texto: '[Por qué hay motivo para temer que el resultado del juicio se frustre, y los comprobantes que lo muestran].', comentario: 'Se deben acompañar comprobantes que hagan verosímil el derecho (presunción grave).' },
      { titulo: 'Petición', texto: 'POR TANTO,\nRUEGO A US.: decretar la medida solicitada.', comentario: 'Limítala a los bienes necesarios para responder.' },
    ],
  },
  {
    id: 'laboral',
    nombre: 'Demanda laboral',
    materia: 'Laboral',
    resumen: 'Requisitos del artículo 446 del Código del Trabajo.',
    partes: [
      { titulo: 'Suma', texto: 'EN LO PRINCIPAL: demanda por [despido injustificado / cobro de prestaciones]; OTROSÍ: acompaña documentos.', comentario: 'En despido, el plazo general es de 60 días hábiles desde la separación.', ref: { codigo: 'lab', articulo: 'Art. 168' } },
      { titulo: 'Tribunal (446 N° 1)', texto: 'S. J. L. del Trabajo de [ciudad]', comentario: 'La designación del tribunal.', ref: { codigo: 'lab', articulo: 'Art. 446' } },
      { titulo: 'Partes (446 N° 2 y 3)', texto: '[TRABAJADOR], [oficio], domiciliado en [..], a US. digo:\nQue demando a [EMPLEADOR], [giro], domiciliado en [..], representado por [..].', comentario: 'Nombre, domicilio y profesión u oficio de ambas partes.', ref: { codigo: 'lab', articulo: 'Art. 446' } },
      { titulo: 'Hechos y derecho (446 N° 4)', texto: '1. Relación laboral: inicio [fecha], función [..], remuneración [monto].\n2. Término: [fecha y causal invocada].\n3. Fundamentos de derecho: [..].', comentario: 'Exposición clara y circunstanciada.', ref: { codigo: 'lab', articulo: 'Art. 446' } },
      { titulo: 'Peticiones (446 N° 5)', texto: 'POR TANTO,\nRUEGO A US.: acoger la demanda y declarar [..], condenando al pago de: a) [..] $[monto]; b) [..] $[monto]; con reajustes, intereses y costas.', comentario: 'Enunciación precisa y concreta, con montos.', ref: { codigo: 'lab', articulo: 'Art. 446' } },
    ],
  },
  {
    id: 'proteccion',
    nombre: 'Recurso de protección',
    materia: 'Constitucional',
    resumen: 'Ante la Corte de Apelaciones, dentro de 30 días corridos.',
    partes: [
      { titulo: 'Suma', texto: 'EN LO PRINCIPAL: recurso de protección; PRIMER OTROSÍ: orden de no innovar; SEGUNDO OTROSÍ: acompaña documentos.', comentario: 'La orden de no innovar paraliza el acto mientras se resuelve; la Corte la concede si la estima conveniente.' },
      { titulo: 'Tribunal', texto: 'ILTMA. CORTE DE APELACIONES DE [ciudad]', comentario: 'La de la jurisdicción donde ocurrió el acto o donde produjo sus efectos, a elección de quien recurre.', ref: { codigo: 'aap', articulo: 'N° 1' } },
      { titulo: 'Comparecencia', texto: '[NOMBRE], domiciliado en [..], a favor de [persona afectada], a US. Iltma. digo:', comentario: 'Puede recurrir el afectado o cualquiera a su nombre, sin mandato especial.', ref: { codigo: 'aap', articulo: 'N° 2' } },
      { titulo: 'Acto u omisión y plazo', texto: 'Que recurro en contra de [persona u órgano] por el siguiente acto u omisión, ocurrido el [fecha] y del que tuve conocimiento el [fecha]: [..].', comentario: '30 días corridos y fatales desde el acto, o desde que se tuvo conocimiento cierto.', ref: { codigo: 'aap', articulo: 'N° 1' } },
      { titulo: 'Ilegalidad o arbitrariedad', texto: 'El acto es [ilegal porque infringe la norma ..] / [arbitrario porque carece de razón].', comentario: 'Ilegal es contrario a la ley; arbitrario, sin fundamento o caprichoso. Basta una de las dos.', ref: { codigo: 'con', articulo: 'Art. 20' } },
      { titulo: 'Derechos afectados', texto: 'Se ha producido una [privación / perturbación / amenaza] del derecho del artículo 19 N° [..], porque [..].', comentario: 'Solo los derechos que enumera el artículo 20 de la Constitución.', ref: { codigo: 'con', articulo: 'Art. 20' } },
      { titulo: 'Petición', texto: 'POR TANTO,\nRUEGO A US. ILTMA.: acoger el recurso y ordenar [medida concreta] para restablecer el imperio del derecho, con costas.', comentario: 'Di exactamente qué debe hacer o dejar de hacer el recurrido.', ref: { codigo: 'con', articulo: 'Art. 20' } },
    ],
  },
  {
    id: 'amparo',
    nombre: 'Recurso de amparo',
    materia: 'Constitucional',
    resumen: 'Contra una detención, arresto o prisión ilegal.',
    partes: [
      { titulo: 'Suma', texto: 'Recurso de amparo.', comentario: 'No tiene plazo ni exige formalidades; se tramita de inmediato.' },
      { titulo: 'Tribunal', texto: 'ILTMA. CORTE DE APELACIONES DE [ciudad]', comentario: 'La Constitución habla de «la magistratura que señale la ley».', ref: { codigo: 'con', articulo: 'Art. 21' } },
      { titulo: 'Comparecencia', texto: '[NOMBRE], a favor de [persona afectada], a US. Iltma. digo:', comentario: 'Puede presentarlo cualquier persona a nombre del afectado.', ref: { codigo: 'con', articulo: 'Art. 21' } },
      { titulo: 'Hechos e infracción', texto: '[Quién privó o amenaza la libertad, dónde, cuándo y por qué es contrario a la Constitución o a las leyes].', comentario: 'Indica el lugar de detención si lo conoces.' },
      { titulo: 'Petición', texto: 'POR TANTO,\nRUEGO A US. ILTMA.: acoger el recurso, ordenar que se guarden las formalidades legales y disponer la libertad inmediata del amparado.', comentario: 'También puede pedirse que el detenido sea traído a presencia del tribunal.', ref: { codigo: 'con', articulo: 'Art. 21' } },
    ],
  },
  {
    id: 'querella',
    nombre: 'Querella criminal',
    materia: 'Penal',
    resumen: 'Los requisitos de las letras a) a f) del artículo 113 del Código Procesal Penal.',
    partes: [
      { titulo: 'Suma', texto: 'EN LO PRINCIPAL: querella por el delito de [..]; OTROSÍ: patrocinio y poder.', comentario: 'La puede presentar la víctima, su representante legal o su heredero testamentario.', ref: ppe('Art. 111') },
      { titulo: 'Tribunal (letra a)', texto: 'S. J. de Garantía de [ciudad]', comentario: 'Se presenta por escrito ante el juez de garantía.', ref: ppe('Art. 113') },
      { titulo: 'Querellante y querellado (letras b y c)', texto: '[QUERELLANTE], [oficio], domiciliado en [..], a US. digo que deduzco querella en contra de [QUERELLADO o «quienes resulten responsables»], [oficio y residencia].', comentario: 'Si se ignora quién es, se puede deducir igual para que se investigue.', ref: ppe('Art. 113') },
      { titulo: 'Relación del hecho (letra d)', texto: 'El día [fecha] a las [hora], en [lugar], ocurrió que [..].', comentario: 'Circunstanciada: lugar, año, mes, día y hora si se saben.', ref: ppe('Art. 113') },
      { titulo: 'Diligencias (letra e)', texto: 'Solicito al Ministerio Público: a) [..]; b) [..].', comentario: 'Las diligencias de investigación que se piden.', ref: ppe('Art. 113') },
      { titulo: 'Petición y firma (letra f)', texto: 'POR TANTO,\nRUEGO A US.: tener por interpuesta la querella, admitirla a tramitación y remitirla al Ministerio Público.\n\n[Firma del querellante]', comentario: 'Firma del querellante, o de otra persona a su ruego.', ref: ppe('Art. 113') },
    ],
  },
]

/** El escrito como texto plano, con o sin los comentarios. */
export function textoEscrito(p: PlantillaEscrito, conComentarios: boolean): string {
  return p.partes
    .map((x) => (conComentarios ? `[${x.titulo}: ${x.comentario}]\n${x.texto}` : x.texto))
    .join('\n\n')
}
