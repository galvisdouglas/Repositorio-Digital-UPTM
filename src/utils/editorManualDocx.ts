import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  ImageRun,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';

export const EDITOR_MANUAL_IMAGE_FILES = [
  '01_editor_menu.png',
  '02_editor_proyectos_lista.png',
  '03_editor_nuevo_proyecto.png',
  '04_editor_editar_eliminar.png',
  '05_editor_reportes.png',
  '06_editor_descargas_portal.png',
] as const;

export type EditorManualImageKey = (typeof EDITOR_MANUAL_IMAGE_FILES)[number];

interface CalloutItem {
  num: string;
  element: string;
  description: string;
}

interface ProcessBlock {
  title: string;
  steps: string[];
}

interface EditorChapter {
  number: string;
  title: string;
  route: string;
  objective: string;
  imageKey: EditorManualImageKey;
  figureCaption: string;
  callouts: CalloutItem[];
  processes: ProcessBlock[];
  tipTitle: string;
  tipBody: string;
}

const NAVY = '1E3A8A';
const EMERALD = '047857';
const EMERALD_LIGHT = 'ECFDF5';
const EMERALD_BORDER = 'A7F3D0';
const BLUE_SOFT = 'EFF6FF';
const AMBER_SOFT = 'FFFBEB';
const AMBER_BORDER = 'FDE68A';
const AMBER_TEXT = '92400E';
const ROW_ALT = 'F8FAFC';
const BORDER_COLOR = 'CBD5E1';
const TEXT_DARK = '0F172A';
const TEXT_MUTED = '475569';

const CELL_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 4, color: BORDER_COLOR },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDER_COLOR },
  left: { style: BorderStyle.SINGLE, size: 4, color: BORDER_COLOR },
  right: { style: BorderStyle.SINGLE, size: 4, color: BORDER_COLOR },
};

const CELL_MARGINS = {
  top: 90,
  bottom: 90,
  left: 120,
  right: 120,
};

const EDITOR_CHAPTERS: EditorChapter[] = [
  {
    number: '1',
    title: 'Acceso Inicial y Menú Lateral del Panel del Editor',
    route: 'Ingreso automático → /admin/projects',
    objective:
      'Conocer la estructura visual del menú lateral exclusivo del rol Editor, identificar los dos módulos habilitados (Proyectos y Reportes), descargar este manual y desplazarse cómodamente en escritorio o dispositivos móviles.',
    imageKey: '01_editor_menu.png',
    figureCaption: 'Figura 1. Anatomía visual del menú lateral izquierdo del Panel del Editor.',
    callouts: [
      {
        num: '1',
        element: 'Cabecera de Identidad «Editor»',
        description:
          'Muestra el logotipo institucional, el título Editor y un recuadro verde con la inicial, nombre completo y etiqueta de rol EDITOR de la cuenta autenticada.',
      },
      {
        num: '2',
        element: 'Botón Colapsar / Expandir (< / >)',
        description:
          'Botón circular flotante en el borde derecho de la barra lateral (en computadoras). Al pulsarlo, el menú se contrae a solo iconos para ofrecer mayor amplitud horizontal.',
      },
      {
        num: '3',
        element: 'Módulo «Proyectos»',
        description:
          'Pantalla de entrada automática del Editor. Se resalta en fondo verde esmeralda cuando está activa y permite buscar, descargar, crear y gestionar trabajos de grado.',
      },
      {
        num: '4',
        element: 'Módulo «Reportes»',
        description:
          'Acceso a la herramienta de generación de reportes filtrados del repositorio en formato PDF con vista previa en vivo.',
      },
      {
        num: '5',
        element: 'Botón «Manual de Usuario»',
        description:
          'Ubicado directamente debajo de Reportes. Permite generar y descargar en cualquier momento este Manual de Usuario del Editor en formato Microsoft Word (.docx).',
      },
      {
        num: '6',
        element: 'Enlace Inferior «← Volver»',
        description:
          'Te lleva de vuelta al portal público del Repositorio Digital UPTM manteniendo tu sesión activa.',
      },
    ],
    processes: [
      {
        title: 'Cómo ingresar y moverte por el panel del Editor',
        steps: [
          'Inicia sesión en el Repositorio Digital UPTM con tu cuenta registrada con rol EDITOR. El sistema te redirigirá automáticamente al módulo «Proyectos».',
          'Usa el menú lateral izquierdo verde esmeralda para alternar con un clic entre «Proyectos» y «Reportes».',
          'En pantallas pequeñas o teléfonos, toca el icono de menú (tres líneas horizontales) en la esquina superior derecha para desplegar el panel lateral, y toca «X» para cerrarlo.',
          'Cuando necesites consultar la guía operativa o imprimirla, haz clic en el botón «Manual de Usuario» situado justo debajo de «Reportes».',
        ],
      },
    ],
    tipTitle: 'Alcance del rol Editor',
    tipBody:
      'El perfil Editor está enfocado en la gestión académica de proyectos y emisión de reportes. Los módulos administrativos de Carreras, Usuarios, Base de Datos, Logs, Configuraciones y Respaldo/Restauración BD están reservados únicamente al Administrador.',
  },
  {
    number: '2',
    title: 'Módulo Proyectos — Búsqueda, Filtros y Permisos de Autoría',
    route: 'Menú lateral → Proyectos (/admin/projects)',
    objective:
      'Explorar todo el catálogo de proyectos y tesis del repositorio, aplicar filtros combinados e identificar visualmente los trabajos creados por tu usuario frente a los registrados por otros autores.',
    imageKey: '02_editor_proyectos_lista.png',
    figureCaption: 'Figura 2. Listado de Gestión de Proyectos visto por un Editor: trabajos propios vs. trabajos de terceros.',
    callouts: [
      {
        num: '1',
        element: 'Botón Azul «+ Nuevo»',
        description:
          'Abre la ventana modal de registro para cargar un nuevo trabajo especial de grado o tesis en el repositorio.',
      },
      {
        num: '2',
        element: 'Buscador y Tres Filtros Desplegables',
        description:
          'Combina búsqueda de texto (título o autores) con Carrera / PNF, Sede (Procedencia) y Año. El botón «Limpiar Filtros» restablece toda la lista.',
      },
      {
        num: '3',
        element: 'Etiqueta Verde «Creado por ti»',
        description:
          'Insignia exclusiva del rol Editor que identifica de inmediato los proyectos registrados con tu cuenta, diferenciándolos del resto del catálogo.',
      },
      {
        num: '4',
        element: 'Botones «Proyecto Completo» y «Resumen»',
        description:
          'Disponibles en TODOS los proyectos del repositorio: el verde descarga el PDF completo (o abre Drive) y el celeste genera la ficha resumen en PDF.',
      },
      {
        num: '5',
        element: 'Botones «Editar» y «Eliminar»',
        description:
          'Se muestran únicamente en las tarjetas marcadas como «Creado por ti», permitiendo actualizar o borrar tus propios registros.',
      },
      {
        num: '6',
        element: 'Proyectos de Otros Usuarios (Solo Consulta)',
        description:
          'En los trabajos cargados por el Administrador u otros Editores, el sistema oculta Editar y Eliminar para proteger su integridad, manteniendo habilitadas las descargas.',
      },
    ],
    processes: [
      {
        title: 'Cómo buscar y filtrar proyectos en el listado',
        steps: [
          'Escribe una palabra clave del título o el apellido de un autor en el recuadro «Buscar título o autores...». La lista se actualiza al instante.',
          'Refina la búsqueda seleccionando una Carrera / PNF, una Sede (Ejido, Tucaní, Bailadores, etc.) o un Año en los tres menús desplegables inferiores.',
          'Cuando haya filtros activos, verás un aviso azul indicando «Mostrando X de Y proyectos encontrados».',
          'Utiliza la barra de paginación al pie (10 registros por página) con las flechas «<» y «>» para recorrer todas las páginas.',
          'Haz clic en «Limpiar Filtros» en cualquier momento para regresar al listado completo.',
        ],
      },
    ],
    tipTitle: 'Seguridad de autoría',
    tipBody:
      'Si necesitas corregir o eliminar un proyecto que fue registrado por otro usuario o por el Administrador, contacta al Administrador del sistema, ya que el Editor solo puede modificar sus propios registros.',
  },
  {
    number: '3',
    title: 'Módulo Proyectos — Registro de un Nuevo Proyecto Paso a Paso',
    route: 'Menú lateral → Proyectos → Botón azul «+ Nuevo»',
    objective:
      'Completar correctamente todos los campos obligatorios del formulario modal «Nuevo Proyecto», adjuntar el archivo PDF completo o enlace externo de Google Drive, y verificar la confirmación de guardado.',
    imageKey: '03_editor_nuevo_proyecto.png',
    figureCaption: 'Figura 3. Modal de registro «Nuevo Proyecto», ventana de validación y confirmación de éxito.',
    callouts: [
      {
        num: '1',
        element: 'Campos Automáticos (Solo Lectura)',
        description:
          '«Registrado por» (tu nombre de Editor) y «Fecha de Registro» se rellenan automáticamente y quedan vinculados a tu autoría.',
      },
      {
        num: '2',
        element: 'Datos Académicos y Clasificación',
        description:
          'Incluye Título del Proyecto, Dirección de Procedencia, Autores (separados por comas), Año de Entrega, Carrera / PNF, Nivel Académico y Tipo de Trabajo.',
      },
      {
        num: '3',
        element: 'Carga de PDF Completo o Enlace Drive',
        description:
          'Recuadro punteado para subir un archivo PDF desde tu equipo (hasta 50 MB) o campo de URL inferior para vincular un archivo público en Google Drive.',
      },
      {
        num: '4',
        element: 'Botones «Cancelar» y «Guardar Proyecto»',
        description:
          'Al pulsar Guardar, el sistema valida los campos, muestra el progreso de subida del PDF y guarda el registro en Firebase Firestore.',
      },
      {
        num: '5',
        element: 'Ventana de Validación «Atención»',
        description:
          'Si olvidaste llenar algún campo obligatorio o adjuntar el PDF, aparece este aviso rojo; al pulsar «Entendido», el cursor salta directamente al campo pendiente.',
      },
      {
        num: '6',
        element: 'Ventana «Proyecto Registrado Exitosamente»',
        description:
          'Confirma que los datos y el archivo se guardaron bien, ofreciendo dos botones: «Registrar otro proyecto» o «Volver al listado».',
      },
    ],
    processes: [
      {
        title: 'Procedimiento visual para registrar un nuevo trabajo de grado',
        steps: [
          'En Gestión de Proyectos, haz clic en el botón azul «+ Nuevo» ubicado arriba a la derecha.',
          'Verifica en la parte superior del formulario que aparezca tu nombre en «Registrado por» y la fecha actual.',
          'Escribe el «Título del Proyecto» completo y selecciona la «Dirección de Procedencia» (sede universitaria).',
          'En «Autores», escribe los nombres separados por coma (ejemplo: Ana Silva, Pedro Mora) e indica el «Año de Entrega».',
          'Elige la «CARRERA / PNF», el «Nivel Académico» (TSU, Ingeniería, Licenciatura, etc.) y el «Tipo de Trabajo» (Proyecto, Tesis, etc.).',
          'Redacta o pega el «Resumen / Abstract» del trabajo.',
          'Adjunta el documento haciendo clic en la zona punteada «Subir Proyecto Completo (PDF)» —cuando el archivo sea seleccionado, el recuadro cambiará a verde con un check «✓» y su nombre— o pega un enlace público de Google Drive en el campo inferior.',
          'Haz clic en el botón azul de guardar y espera a que finalice la barra de carga hasta ver la ventana verde «Proyecto Registrado Exitosamente».',
        ],
      },
    ],
    tipTitle: 'Uso recomendado de enlaces de Google Drive',
    tipBody:
      'Para documentos PDF muy pesados o para asegurar descarga permanente desde cualquier equipo en el futuro, sube el PDF a Google Drive con permiso «Cualquier persona con el enlace puede ver» y pega la URL en el campo de enlace externo.',
  },
  {
    number: '4',
    title: 'Módulo Proyectos — Edición, Eliminación y PDF Pendiente',
    route: 'Menú lateral → Proyectos → Botones «Editar», «Eliminar» y «Proyecto Completo»',
    objective:
      'Aprender a modificar datos o reemplazar el PDF de proyectos propios, eliminar registros propios de forma segura y utilizar el asistente rápido cuando un archivo PDF no se encuentre disponible.',
    imageKey: '04_editor_editar_eliminar.png',
    figureCaption: 'Figura 4. Flujo de edición/eliminación de proyectos propios (izquierda) y asistente de carga rápida de PDF (derecha).',
    callouts: [
      {
        num: '1',
        element: 'Ventana «Editar Proyecto»',
        description:
          'Se abre al pulsar el botón «Editar» en un proyecto con la etiqueta «Creado por ti». Precarga todos los datos y conserva el PDF actual si no eliges uno nuevo.',
      },
      {
        num: '2',
        element: 'Confirmación Roja «¿Eliminar Proyecto?»',
        description:
          'Al pulsar «Eliminar» en un proyecto propio, se solicita confirmación explícita advirtiendo que la acción es irreversible antes de borrarlo en Firebase.',
      },
      {
        num: '3',
        element: 'Asistente «Proyecto Completo pendiente»',
        description:
          'Si al pulsar el botón verde «Proyecto Completo» en un trabajo tuyo falta el PDF físico, se abre este recuadro para seleccionar el archivo directamente sin ir a Editar.',
      },
      {
        num: '4',
        element: 'Alternativa de Enlace Externo (Drive)',
        description:
          'Dentro del mismo asistente puedes pegar un enlace de Google Drive en lugar de subir un archivo local.',
      },
      {
        num: '5',
        element: 'Botón «Guardar en Nube y Descargar»',
        description:
          'Muestra el porcentaje de subida en la barra verde, actualiza el proyecto y descarga automáticamente el PDF completo en tu computadora.',
      },
    ],
    processes: [
      {
        title: 'Cómo editar uno de tus proyectos',
        steps: [
          'Localiza la tarjeta de un proyecto tuyo (identificada con la insignia verde «Creado por ti») y presiona «Editar».',
          'Corrige cualquier campo (título, autores, año, carrera, resumen) y, solo si deseas sustituir el archivo actual, selecciona un nuevo PDF o cambia el enlace externo.',
          'Presiona el botón azul para guardar los cambios. El listado se recargará con la información actualizada.',
        ],
      },
      {
        title: 'Cómo eliminar uno de tus proyectos',
        steps: [
          'En la tarjeta del proyecto propio, haz clic en el botón «Eliminar».',
          'Lee el aviso en la ventana «¿Eliminar Proyecto?» y presiona el botón rojo «Eliminar» para borrar permanentemente, o «Cancelar» si cambiaste de opinión.',
        ],
      },
      {
        title: 'Qué hacer si aparece «Proyecto Completo pendiente en la nube»',
        steps: [
          'Si el proyecto fue creado por ti: haz clic en el recuadro punteado para seleccionar el PDF completo en tu equipo (o pega un enlace de Google Drive) y presiona el botón verde «Guardar en Nube y Descargar».',
          'Si el proyecto pertenece a otro usuario: el modal te informará que el PDF no está disponible y te ofrecerá el botón azul «Descargar Resumen» mientras el autor o el administrador cargan el documento completo.',
        ],
      },
    ],
    tipTitle: 'Revisión antes de eliminar',
    tipBody:
      'La eliminación de un proyecto es permanente y remueve tanto su ficha en Firebase Firestore como su referencia al archivo PDF. Verifica siempre el título antes de confirmar en el botón rojo.',
  },
  {
    number: '5',
    title: 'Módulo Reportes — Filtros, Vista Previa y Exportación PDF',
    route: 'Menú lateral → Reportes (/admin/reports)',
    objective:
      'Configurar criterios de filtrado personalizados sobre todo el repositorio institucional, previsualizar los registros seleccionados en pantalla y descargar reportes tabulares oficiales en formato PDF.',
    imageKey: '05_editor_reportes.png',
    figureCaption: 'Figura 5. Módulo de Generación de Reportes del Editor con filtros, vista previa y botón de exportación PDF.',
    callouts: [
      {
        num: '1',
        element: 'Panel «Configuración del Reporte»',
        description:
          'Contiene 4 filtros combinables: selector de Carrera / PNF, selector de Procedencia (Sede), campo numérico «Desde el año» y campo «Hasta el año».',
      },
      {
        num: '2',
        element: 'Botón «Actualizar Vista Previa»',
        description:
          'Botón blanco con borde azul que aplica los criterios elegidos y refresca la tabla inferior antes de exportar el documento.',
      },
      {
        num: '3',
        element: 'Botón Azul «Generar Reporte PDF»',
        description:
          'Crea y descarga automáticamente el archivo Reporte_UPTM_*.pdf con título institucional, fecha de generación, filtros aplicados, tabla completa y numeración de páginas.',
      },
      {
        num: '4',
        element: 'Enlace «Limpiar Filtros»',
        description:
          'Borra de un solo clic todos los criterios seleccionados para volver a visualizar todos los trabajos del repositorio.',
      },
      {
        num: '5',
        element: 'Tabla «Vista Previa del Reporte»',
        description:
          'Muestra el conteo exacto de trabajos encontrados y sus columnas: Título del Proyecto, Autor(es), Año, Carrera y Procedencia.',
      },
    ],
    processes: [
      {
        title: 'Cómo generar un reporte institucional en PDF',
        steps: [
          'Haz clic en «Reportes» en el menú lateral izquierdo del Editor.',
          'En «Configuración del Reporte», selecciona una Carrera / PNF y/o una Sede en «Procedencia» (o deja la opción «Todas» para incluirlas todas).',
          'Si deseas un período específico, escribe los años límite en «Desde el año» y «Hasta el año» (ejemplo: desde 2022 hasta 2026).',
          'Presiona «Actualizar Vista Previa» y confirma en la tabla inferior que el número de trabajos encontrados y sus datos coinciden con lo que necesitas.',
          'Haz clic en el botón azul «Generar Reporte PDF» para descargar inmediatamente el archivo PDF listo para entregar o imprimir.',
        ],
      },
    ],
    tipTitle: 'Validación automática de resultados vacíos',
    tipBody:
      'Si la combinación de filtros seleccionada no coincide con ningún proyecto, el botón «Generar Reporte PDF» se desactiva automáticamente y aparece el enlace «Mostrar todos los proyectos» para reiniciar la consulta.',
  },
  {
    number: '6',
    title: 'Descarga de Documentos PDF y Regreso al Repositorio Público',
    route: 'Botones de descarga en Proyectos + Enlace «← Volver» del menú lateral',
    objective:
      'Distinguir con claridad cuándo usar «Proyecto Completo» frente a «Resumen», conocer cómo volver a la vista pública del portal sin cerrar sesión y dónde descargar siempre este manual.',
    imageKey: '06_editor_descargas_portal.png',
    figureCaption: 'Figura 6. Comparativa visual de descargas PDF, botón del Manual de Usuario y regreso al portal público.',
    callouts: [
      {
        num: '1',
        element: 'Descarga «Proyecto Completo» (Verde)',
        description:
          'Descarga el documento íntegro en PDF cargado para el proyecto (o abre su enlace externo en Google Drive en una nueva pestaña).',
      },
      {
        num: '2',
        element: 'Descarga «Resumen» (Celeste)',
        description:
          'Genera dinámicamente una ficha PDF institucional de una página con metadatos (autores, año, carrera, nivel, procedencia, quién lo registró) y el abstract.',
      },
      {
        num: '3',
        element: 'Botón «Manual de Usuario» (Debajo de Reportes)',
        description:
          'Permite descargar este documento en formato Word (.docx) en cualquier momento desde el menú lateral del Editor.',
      },
      {
        num: '4',
        element: 'Enlace «← Volver» (Pie del Menú)',
        description:
          'Regresa al portal público del Repositorio Digital UPTM para navegar como visitante sin cerrar tu sesión de Editor.',
      },
    ],
    processes: [
      {
        title: 'Cuándo elegir cada tipo de descarga y cómo salir del panel',
        steps: [
          'Usa el botón verde «Proyecto Completo» cuando necesites leer, revisar o imprimir el documento original completo de la tesis o proyecto.',
          'Usa el botón celeste «Resumen» cuando necesites únicamente la ficha catalográfica con los datos académicos y el abstract del trabajo.',
          'Para volver a la portada pública del Repositorio Digital UPTM, presiona «← Volver» en la parte inferior del menú lateral; tu sesión seguirá activa y podrás retornar al panel desde la barra superior.',
        ],
      },
    ],
    tipTitle: 'Cierre de sesión en equipos compartidos',
    tipBody:
      'Si utilizas una computadora institucional o compartida, recuerda regresar al portal público con «← Volver» y cerrar tu sesión al finalizar tu jornada para proteger tus proyectos registrados.',
  },
];

function makeCell(
  paragraphs: Paragraph[],
  widthPct: number,
  options?: { fill?: string }
): TableCell {
  return new TableCell({
    width: { size: widthPct, type: WidthType.PERCENTAGE },
    shading: options?.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: options.fill } : undefined,
    verticalAlign: VerticalAlign.CENTER,
    margins: CELL_MARGINS,
    borders: CELL_BORDERS,
    children: paragraphs,
  });
}

function pText(
  text: string,
  options?: {
    bold?: boolean;
    italic?: boolean;
    size?: number;
    color?: string;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    spaceBefore?: number;
    spaceAfter?: number;
  }
): Paragraph {
  return new Paragraph({
    alignment: options?.align ?? AlignmentType.LEFT,
    spacing: { before: options?.spaceBefore ?? 0, after: options?.spaceAfter ?? 60 },
    children: [
      new TextRun({
        text,
        bold: options?.bold,
        italics: options?.italic,
        size: options?.size ?? 20,
        color: options?.color ?? TEXT_DARK,
        font: 'Calibri',
      }),
    ],
  });
}

function buildInfoBox(title: string, body: string, fill: string, borderColor: string, titleColor: string): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 100, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, color: 'auto', fill },
            margins: { top: 120, bottom: 120, left: 180, right: 160 },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 6, color: borderColor },
              bottom: { style: BorderStyle.SINGLE, size: 6, color: borderColor },
              left: { style: BorderStyle.SINGLE, size: 24, color: titleColor },
              right: { style: BorderStyle.SINGLE, size: 6, color: borderColor },
            },
            children: [
              pText(title, { bold: true, size: 21, color: titleColor, spaceAfter: 50 }),
              pText(body, { size: 19, color: TEXT_DARK, spaceAfter: 0 }),
            ],
          }),
        ],
      }),
    ],
  });
}

function buildCalloutTable(items: CalloutItem[]): Table {
  const headerRow = new TableRow({
    tableHeader: true,
    children: [
      makeCell([pText('N.º', { bold: true, size: 18, color: 'FFFFFF', align: AlignmentType.CENTER, spaceAfter: 0 })], 8, {
        fill: NAVY,
      }),
      makeCell([pText('Elemento Visual en Pantalla', { bold: true, size: 18, color: 'FFFFFF', spaceAfter: 0 })], 32, {
        fill: NAVY,
      }),
      makeCell([pText('Función y Comportamiento Visual', { bold: true, size: 18, color: 'FFFFFF', spaceAfter: 0 })], 60, {
        fill: NAVY,
      }),
    ],
  });

  const bodyRows = items.map((item, idx) => {
    const fill = idx % 2 === 1 ? ROW_ALT : 'FFFFFF';
    return new TableRow({
      cantSplit: true,
      children: [
        makeCell(
          [
            pText(item.num, {
              bold: true,
              size: 19,
              color: 'DC2626',
              align: AlignmentType.CENTER,
              spaceAfter: 0,
            }),
          ],
          8,
          { fill }
        ),
        makeCell([pText(item.element, { bold: true, size: 18, color: TEXT_DARK, spaceAfter: 0 })], 32, { fill }),
        makeCell([pText(item.description, { size: 18, color: TEXT_MUTED, spaceAfter: 0 })], 60, { fill }),
      ],
    });
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    rows: [headerRow, ...bodyRows],
  });
}

function buildChapterContent(
  chapter: EditorChapter,
  images: Partial<Record<EditorManualImageKey, Uint8Array>>
): (Paragraph | Table)[] {
  const nodes: (Paragraph | Table)[] = [];

  nodes.push(new Paragraph({ children: [new PageBreak()] }));

  nodes.push(
    new Paragraph({
      spacing: { before: 40, after: 80 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 16, color: EMERALD } },
      children: [
        new TextRun({
          text: `CAPÍTULO ${chapter.number}  |  `,
          bold: true,
          size: 28,
          color: EMERALD,
          font: 'Calibri',
        }),
        new TextRun({
          text: chapter.title,
          bold: true,
          size: 28,
          color: NAVY,
          font: 'Calibri',
        }),
      ],
    })
  );

  nodes.push(
    new Paragraph({
      spacing: { before: 40, after: 60 },
      children: [
        new TextRun({ text: 'Ubicación en el panel: ', bold: true, size: 19, color: NAVY, font: 'Calibri' }),
        new TextRun({ text: chapter.route, bold: true, size: 19, color: EMERALD, font: 'Calibri' }),
      ],
    })
  );

  nodes.push(
    new Paragraph({
      spacing: { before: 20, after: 140 },
      children: [
        new TextRun({ text: 'Objetivo del módulo: ', bold: true, size: 20, color: TEXT_DARK, font: 'Calibri' }),
        new TextRun({ text: chapter.objective, size: 20, color: TEXT_MUTED, font: 'Calibri' }),
      ],
    })
  );

  const imgBytes = images[chapter.imageKey];
  if (imgBytes && imgBytes.byteLength > 0) {
    nodes.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 40, after: 60 },
        children: [
          new ImageRun({
            data: imgBytes,
            type: 'png',
            transformation: {
              width: 650,
              height: 366,
            },
          }),
        ],
      })
    );
    nodes.push(
      pText(chapter.figureCaption, {
        italic: true,
        size: 18,
        color: TEXT_MUTED,
        align: AlignmentType.CENTER,
        spaceBefore: 0,
        spaceAfter: 160,
      })
    );
  }

  nodes.push(
    pText('Guía Visual de Elementos en Pantalla', {
      bold: true,
      size: 22,
      color: NAVY,
      spaceBefore: 40,
      spaceAfter: 80,
    })
  );
  nodes.push(buildCalloutTable(chapter.callouts));

  for (const proc of chapter.processes) {
    nodes.push(
      pText(proc.title, {
        bold: true,
        size: 22,
        color: EMERALD,
        spaceBefore: 180,
        spaceAfter: 80,
      })
    );
    proc.steps.forEach((step, idx) => {
      nodes.push(
        new Paragraph({
          spacing: { before: 20, after: 70 },
          indent: { left: 320, hanging: 320 },
          children: [
            new TextRun({
              text: `${idx + 1}.  `,
              bold: true,
              size: 20,
              color: NAVY,
              font: 'Calibri',
            }),
            new TextRun({
              text: step,
              size: 20,
              color: TEXT_DARK,
              font: 'Calibri',
            }),
          ],
        })
      );
    });
  }

  nodes.push(new Paragraph({ spacing: { before: 100, after: 40 } }));
  nodes.push(buildInfoBox(chapter.tipTitle, chapter.tipBody, EMERALD_LIGHT, EMERALD_BORDER, EMERALD));

  return nodes;
}

export function buildEditorUserManualDocument(
  images: Partial<Record<EditorManualImageKey, Uint8Array>>
): Document {
  const today = new Date().toLocaleDateString('es-VE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const coverTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    rows: [
      ['Institución', 'Universidad Politécnica Territorial de Mérida "Kléber Ramírez" (UPTM)'],
      ['Sistema', 'Repositorio Digital Institucional UPTM (v3.0.0 Cloud)'],
      ['Perfil Destinatario', 'Usuario con Rol EDITOR'],
      ['Módulos Habilitados', 'Gestión de Proyectos (crear, descargar, editar/eliminar propios) y Generación de Reportes PDF'],
      ['Plataforma Tecnológica', 'React + Firebase Firestore + Firebase Auth (Google) + Exportación PDF'],
      ['Fecha de Emisión', today],
    ].map(([k, v], i) => {
      const fill = i % 2 === 0 ? BLUE_SOFT : 'FFFFFF';
      return new TableRow({
        children: [
          makeCell([pText(k, { bold: true, size: 19, color: NAVY, spaceAfter: 0 })], 30, { fill }),
          makeCell([pText(v, { size: 19, color: TEXT_DARK, spaceAfter: 0 })], 70, { fill }),
        ],
      });
    }),
  });

  const tocHeader = new TableRow({
    tableHeader: true,
    children: [
      makeCell([pText('Cap.', { bold: true, size: 18, color: 'FFFFFF', align: AlignmentType.CENTER, spaceAfter: 0 })], 10, {
        fill: EMERALD,
      }),
      makeCell([pText('Módulo / Proceso Documentado', { bold: true, size: 18, color: 'FFFFFF', spaceAfter: 0 })], 56, {
        fill: EMERALD,
      }),
      makeCell([pText('Acceso en el Panel', { bold: true, size: 18, color: 'FFFFFF', spaceAfter: 0 })], 34, {
        fill: EMERALD,
      }),
    ],
  });

  const tocRows = EDITOR_CHAPTERS.map((ch, idx) => {
    const fill = idx % 2 === 1 ? ROW_ALT : 'FFFFFF';
    return new TableRow({
      children: [
        makeCell(
          [pText(ch.number, { bold: true, size: 18, color: EMERALD, align: AlignmentType.CENTER, spaceAfter: 0 })],
          10,
          { fill }
        ),
        makeCell([pText(ch.title, { bold: true, size: 18, color: TEXT_DARK, spaceAfter: 0 })], 56, { fill }),
        makeCell([pText(ch.route, { size: 17, color: TEXT_MUTED, spaceAfter: 0 })], 34, { fill }),
      ],
    });
  });

  const tocTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    rows: [tocHeader, ...tocRows],
  });

  const chapterNodes: (Paragraph | Table)[] = [];
  for (const ch of EDITOR_CHAPTERS) {
    chapterNodes.push(...buildChapterContent(ch, images));
  }

  return new Document({
    creator: 'Repositorio Digital UPTM Kléber Ramírez',
    title: 'Manual de Usuario — Panel del Editor UPTM',
    description:
      'Manual operativo visual paso a paso de todos los módulos y procesos habilitados para el rol Editor en el Repositorio Digital UPTM.',
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 12240,
              height: 15840,
            },
            margin: {
              top: 900,
              bottom: 900,
              left: 900,
              right: 900,
            },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: EMERALD_BORDER } },
                spacing: { after: 80 },
                children: [
                  new TextRun({
                    text: 'Repositorio Digital UPTM Kléber Ramírez  —  Manual de Usuario del Editor',
                    size: 17,
                    color: TEXT_MUTED,
                    italics: true,
                    font: 'Calibri',
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                border: { top: { style: BorderStyle.SINGLE, size: 6, color: BORDER_COLOR } },
                spacing: { before: 80 },
                children: [
                  new TextRun({
                    text: 'Manual Operativo Visual — Panel del Editor   |   Página ',
                    size: 17,
                    color: TEXT_MUTED,
                    font: 'Calibri',
                  }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 17, bold: true, color: NAVY, font: 'Calibri' }),
                  new TextRun({ text: ' de ', size: 17, color: TEXT_MUTED, font: 'Calibri' }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 17, bold: true, color: NAVY, font: 'Calibri' }),
                ],
              }),
            ],
          }),
        },
        children: [
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            layout: TableLayoutType.FIXED,
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 100, type: WidthType.PERCENTAGE },
                    shading: { type: ShadingType.CLEAR, color: 'auto', fill: EMERALD },
                    margins: { top: 260, bottom: 260, left: 260, right: 260 },
                    borders: {
                      top: { style: BorderStyle.NONE, size: 0, color: EMERALD },
                      bottom: { style: BorderStyle.SINGLE, size: 24, color: NAVY },
                      left: { style: BorderStyle.NONE, size: 0, color: EMERALD },
                      right: { style: BorderStyle.NONE, size: 0, color: EMERALD },
                    },
                    children: [
                      pText('UNIVERSIDAD POLITÉCNICA TERRITORIAL DE MÉRIDA "KLÉBER RAMÍREZ"', {
                        bold: true,
                        size: 20,
                        color: 'D1FAE5',
                        align: AlignmentType.CENTER,
                        spaceAfter: 100,
                      }),
                      pText('MANUAL DE USUARIO — EDITOR', {
                        bold: true,
                        size: 44,
                        color: 'FFFFFF',
                        align: AlignmentType.CENTER,
                        spaceAfter: 60,
                      }),
                      pText('PANEL DEL EDITOR — REPOSITORIO DIGITAL UPTM', {
                        bold: true,
                        size: 24,
                        color: 'ECFDF5',
                        align: AlignmentType.CENTER,
                        spaceAfter: 80,
                      }),
                      pText(
                        'Guía visual detallada paso a paso de los módulos Proyectos y Reportes para el perfil Editor',
                        {
                          italic: true,
                          size: 20,
                          color: 'D1FAE5',
                          align: AlignmentType.CENTER,
                          spaceAfter: 0,
                        }
                      ),
                    ],
                  }),
                ],
              }),
            ],
          }),

          new Paragraph({ spacing: { before: 200, after: 80 } }),
          pText('Ficha Técnica del Documento', { bold: true, size: 23, color: NAVY, spaceAfter: 80 }),
          coverTable,

          new Paragraph({ spacing: { before: 220, after: 80 } }),
          pText('Índice General de Contenidos', { bold: true, size: 23, color: EMERALD, spaceAfter: 80 }),
          tocTable,

          new Paragraph({ spacing: { before: 180, after: 40 } }),
          buildInfoBox(
            'Cómo Leer Esta Guía Visual',
            'Cada capítulo contiene una ilustración fiel de la pantalla real del rol Editor marcada con círculos rojos numerados (1, 2, 3...). Revisa la tabla debajo de cada imagen para identificar cada botón, etiqueta o filtro y sigue los pasos numerados para ejecutar cada tarea correctamente.',
            AMBER_SOFT,
            AMBER_BORDER,
            AMBER_TEXT
          ),

          ...chapterNodes,
        ],
      },
    ],
  });
}

async function fetchEditorManualImages(): Promise<Partial<Record<EditorManualImageKey, Uint8Array>>> {
  const entries = await Promise.all(
    EDITOR_MANUAL_IMAGE_FILES.map(async (filename) => {
      try {
        const res = await fetch(`/manual_editor_img/${filename}`);
        if (!res.ok) return [filename, undefined] as const;
        const buf = await res.arrayBuffer();
        return [filename, new Uint8Array(buf)] as const;
      } catch {
        return [filename, undefined] as const;
      }
    })
  );

  const result: Partial<Record<EditorManualImageKey, Uint8Array>> = {};
  for (const [k, v] of entries) {
    if (v) result[k] = v;
  }
  return result;
}

export async function downloadEditorUserManualDocx(): Promise<void> {
  const images = await fetchEditorManualImages();
  const doc = buildEditorUserManualDocument(images);
  const rawBlob = await Packer.toBlob(doc);
  const wordBlob = new Blob([rawBlob], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });

  const url = URL.createObjectURL(wordBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'manual_de_usuario_editor_UPTM.docx';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
