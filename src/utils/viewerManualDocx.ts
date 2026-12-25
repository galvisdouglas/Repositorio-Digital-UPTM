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

export const VIEWER_MANUAL_IMAGE_FILES = [
  '01_viewer_menu.png',
  '02_viewer_dashboard.png',
  '03_viewer_proyectos.png',
  '04_viewer_detalles_descargas.png',
  '05_viewer_reportes.png',
  '06_viewer_navegacion_permisos.png',
] as const;

export type ViewerManualImageKey = (typeof VIEWER_MANUAL_IMAGE_FILES)[number];

interface CalloutItem {
  num: string;
  element: string;
  description: string;
}

interface ProcessBlock {
  title: string;
  steps: string[];
}

interface ViewerChapter {
  number: string;
  title: string;
  route: string;
  objective: string;
  imageKey: ViewerManualImageKey;
  figureCaption: string;
  callouts: CalloutItem[];
  processes: ProcessBlock[];
  tipTitle: string;
  tipBody: string;
}

const NAVY = '1E3A8A';
const ROSE = 'BE185D';
const ROSE_LIGHT = 'FDF2F8';
const ROSE_BORDER = 'FBCFE8';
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

const VIEWER_CHAPTERS: ViewerChapter[] = [
  {
    number: '1',
    title: 'Acceso Inicial y Menú Lateral del Panel del Viewer',
    route: 'Ingreso automático → /admin (Panel de Consulta)',
    objective:
      'Reconocer la interfaz en tonos rosa/fucsia exclusiva del perfil Viewer (Solo Lectura), ubicar sus tres módulos habilitados (Dashboard, Proyectos y Reportes), descargar este manual y desplazarse cómodamente tanto en computadora como en teléfono móvil.',
    imageKey: '01_viewer_menu.png',
    figureCaption: 'Figura 1. Estructura visual del menú lateral izquierdo del Panel del Viewer.',
    callouts: [
      {
        num: '1',
        element: 'Cabecera de Identidad «Viewer» y Botón Colapsar (<)',
        description:
          'Muestra el logotipo institucional, el título «Viewer», tu nombre de usuario y el rol VIEWER. El botón circular «<» en el borde derecho permite contraer la barra lateral a solo iconos.',
      },
      {
        num: '2',
        element: 'Módulo «Dashboard» (Panel de Consulta)',
        description:
          'Pantalla de bienvenida automática del Viewer. Se destaca en color fucsia brillante cuando está activa y ofrece estadísticas rápidas, accesos directos y últimos proyectos.',
      },
      {
        num: '3',
        element: 'Módulo «Proyectos» (Consulta de Proyectos)',
        description:
          'Abre el catálogo completo del repositorio en modo solo lectura con buscador, filtros combinados, vista de detalles y descargas PDF.',
      },
      {
        num: '4',
        element: 'Módulo «Reportes» (Generación de Reportes)',
        description:
          'Permite filtrar trabajos por carrera, sede y rango de años, previsualizar los resultados en pantalla y exportar un reporte oficial en PDF.',
      },
      {
        num: '5',
        element: 'Botón «Manual de Usuario» (Debajo de Reportes)',
        description:
          'Botón fucsia oscuro ubicado directamente debajo de Reportes. Al pulsarlo genera y descarga este Manual de Usuario del Viewer en formato Microsoft Word (.docx).',
      },
      {
        num: '6',
        element: 'Enlace Inferior «← Volver al Repositorio»',
        description:
          'Regresa al portal público del Repositorio Digital UPTM sin cerrar tu sesión de Viewer.',
      },
    ],
    processes: [
      {
        title: 'Cómo ingresar y navegar por el menú del Viewer',
        steps: [
          'Inicia sesión en el Repositorio Digital UPTM con tu cuenta registrada con rol VIEWER. El sistema te dirigirá automáticamente al «Panel de Consulta» (/admin).',
          'Observa la barra lateral izquierda en tonos rosa suave: haz clic en «Dashboard», «Proyectos» o «Reportes» para cambiar de módulo al instante.',
          'Si deseas ganar más ancho de lectura en pantallas de escritorio, pasa el cursor sobre el borde derecho de la barra lateral y pulsa el botón «<» para colapsar el menú; púlsalo de nuevo («>») para expandirlo.',
          'En dispositivos móviles o tablets, toca el botón de menú (tres barras) en la esquina superior derecha para desplegar el panel lateral y «X» para cerrarlo.',
          'Cuando necesites consultar o compartir esta guía, presiona el botón «Manual de Usuario» situado justo debajo de «Reportes».',
        ],
      },
    ],
    tipTitle: 'Identidad visual diferenciada del rol Viewer',
    tipBody:
      'El tono rosa/fucsia del panel indica en todo momento que estás operando en modo Solo Lectura (Viewer). Esto te permite explorar y generar reportes con total libertad y seguridad, sin riesgo de alterar o borrar registros del repositorio.',
  },
  {
    number: '2',
    title: 'Módulo Dashboard — Panel de Consulta',
    route: 'Menú lateral → Dashboard (/admin)',
    objective:
      'Interpretar los indicadores generales del repositorio, utilizar las tarjetas de acceso rápido, abrir directamente los últimos proyectos registrados y revisar el resumen de permisos de tu cuenta.',
    imageKey: '02_viewer_dashboard.png',
    figureCaption: 'Figura 2. Vista principal del módulo Dashboard (Panel de Consulta) del Viewer.',
    callouts: [
      {
        num: '1',
        element: 'Insignia «Rol Viewer · Solo Lectura»',
        description:
          'Etiqueta rosa ubicada en la esquina superior derecha que confirma tu perfil de consulta activa.',
      },
      {
        num: '2',
        element: 'Tres Tarjetas de Indicadores (KPIs)',
        description:
          'Resumen en tiempo real del repositorio: total de «Proyectos Disponibles», cantidad de «Carreras / PNF» registradas y el «Año Más Reciente» con trabajos publicados.',
      },
      {
        num: '3',
        element: 'Accesos Rápidos («Consultar Proyectos» y «Elaborar Reportes»)',
        description:
          'Dos tarjetas interactivas grandes que te llevan en un solo clic al buscador de proyectos (/admin/projects) o al generador de reportes PDF (/admin/reports).',
      },
      {
        num: '4',
        element: 'Panel «Proyectos Recientes»',
        description:
          'Muestra los últimos 5 trabajos ingresados al repositorio con tipo, año, carrera, título, autores y sede. Hacer clic sobre cualquier fila abre su ficha detallada (/project/:id), y el enlace «Ver todos» te lleva al catálogo completo.',
      },
      {
        num: '5',
        element: 'Tarjeta «Permisos de tu Cuenta»',
        description:
          'Recuadro degradado rosa/fucsia a la derecha que resume visualmente tus 3 permisos activos (✓ consultar proyectos, descargar PDFs, generar reportes) y tu restricción de solo lectura (× sin permisos para crear, modificar o eliminar).',
      },
    ],
    processes: [
      {
        title: 'Cómo aprovechar el Panel de Consulta en tu jornada diaria',
        steps: [
          'Al entrar en «Dashboard», revisa las tres tarjetas superiores para conocer al instante cuántos proyectos existen y cuál es el último año actualizado en la base de datos.',
          'Si deseas inspeccionar alguno de los últimos 5 trabajos agregados, haz clic directamente sobre su fila dentro de «Proyectos Recientes» para abrir la ficha completa.',
          'Para iniciar una búsqueda avanzada por filtros, presiona la tarjeta «Consultar Proyectos» o el enlace «Ver todos».',
          'Para emitir un listado institucional en PDF por carrera, sede o rango de años, haz clic en la tarjeta «Elaborar Reportes».',
        ],
      },
    ],
    tipTitle: 'Actualización en tiempo real',
    tipBody:
      'Los números de proyectos, carreras y la lista de «Proyectos Recientes» se leen directamente desde Firebase Firestore, por lo que reflejan de inmediato cualquier nuevo trabajo publicado por los Editores o el Administrador.',
  },
  {
    number: '3',
    title: 'Módulo Proyectos — Consulta, Filtros y Descarga',
    route: 'Menú lateral → Proyectos (/admin/projects)',
    objective:
      'Buscar y filtrar todos los trabajos especiales de grado y tesis almacenados en el repositorio, reconocer los botones habilitados para el rol Viewer y navegar cómodamente entre páginas de resultados.',
    imageKey: '03_viewer_proyectos.png',
    figureCaption: 'Figura 3. Pantalla «Consulta de Proyectos» en modo solo lectura con filtros y botones de descarga.',
    callouts: [
      {
        num: '1',
        element: 'Encabezado «Consulta de Proyectos» (Solo Lectura)',
        description:
          'A diferencia de los roles Admin y Editor, el título cambia a «Consulta de Proyectos» y no se muestra el botón «+ Nuevo» ni controles de edición o eliminación.',
      },
      {
        num: '2',
        element: 'Barra de Búsqueda y Botón «Limpiar Filtros»',
        description:
          'El campo «Buscar título o autores...» filtra el catálogo en tiempo real a medida que escribes. El botón «Limpiar Filtros» borra texto y selectores de un solo clic.',
      },
      {
        num: '3',
        element: 'Tres Selectores Desplegables de Filtrado',
        description:
          'Permiten acotar simultáneamente por «TODAS LAS CARRERAS / PNF», «TODAS LAS SEDES (PROCEDENCIA)» y «TODOS LOS AÑOS».',
      },
      {
        num: '4',
        element: 'Botón Verde «Proyecto Completo»',
        description:
          'Descarga el archivo PDF íntegro del trabajo de grado o abre el enlace externo de Google Drive configurado para ese proyecto.',
      },
      {
        num: '5',
        element: 'Botón Celeste «Resumen»',
        description:
          'Genera y descarga al instante una ficha PDF institucional con los datos académicos (título, autores, carrera, año, sede) y el resumen completo.',
      },
      {
        num: '6',
        element: 'Botón Índigo «Ver Detalles» (Exclusivo Viewer)',
        description:
          'Abre la pantalla completa de consulta (/project/:id) donde puedes leer el resumen ampliado, revisar todos los metadatos e imprimir la ficha.',
      },
    ],
    processes: [
      {
        title: 'Cómo buscar, filtrar y localizar un proyecto',
        steps: [
          'Haz clic en «Proyectos» en el menú lateral izquierdo (o en «Consultar Proyectos» desde el Dashboard).',
          'Escribe una palabra clave del título o el apellido de un autor en la barra «Buscar título o autores...».',
          'Combina la búsqueda seleccionando una Carrera / PNF, una Sede (Procedencia) y/o un Año específico en los tres menús desplegables.',
          'Recorre los resultados usando la barra de paginación inferior (10 proyectos por página) mediante los botones «Anterior», número de página y «Siguiente».',
          'Una vez localizado el trabajo que te interesa, elige entre descargar el «Proyecto Completo» (verde), descargar el «Resumen» (celeste) o pulsar «Ver Detalles» (índigo) para leerlo en pantalla.',
          'Cuando desees comenzar una nueva búsqueda desde cero, presiona «Limpiar Filtros».',
        ],
      },
    ],
    tipTitle: 'Filtros acumulativos',
    tipBody:
      'Puedes combinar todos los filtros al mismo tiempo (por ejemplo: escribir "Inventario" + elegir Carrera "Contaduría Pública" + Sede "Ejido" + Año "2026") para ubicar con precisión un trabajo específico en segundos.',
  },
  {
    number: '4',
    title: 'Vista «Ver Detalles», Descargas e Impresión de Fichas',
    route: 'Proyectos → Botón «Ver Detalles» (o Dashboard → Proyectos Recientes) → /project/:id',
    objective:
      'Aprender a utilizar la ficha detallada de un proyecto, distinguir las tres opciones de salida (PDF Completo, Ficha de Resumen e Impresión) y saber qué hacer si el archivo completo aún no está cargado en la nube.',
    imageKey: '04_viewer_detalles_descargas.png',
    figureCaption: 'Figura 4. Ficha detallada del proyecto (izquierda) y aviso en modo solo lectura si falta el PDF completo (derecha).',
    callouts: [
      {
        num: '1',
        element: 'Enlace «← Volver al buscador»',
        description:
          'Regresa al listado anterior para continuar consultando otros trabajos.',
      },
      {
        num: '2',
        element: 'Banner Institucional y 5 Tarjetas de Metadatos',
        description:
          'Presenta el tipo de trabajo y el título completo en un encabezado azul institucional, seguido de 5 tarjetas claras con: Autor(es), Año de Publicación, Carrera / PNF, Nivel Académico y Procedencia.',
      },
      {
        num: '3',
        element: 'Bloque «Resumen del Proyecto» y Registro',
        description:
          'Muestra el texto íntegro del abstract para su lectura cómoda en pantalla, acompañado al pie del usuario y fecha en que fue registrado el trabajo.',
      },
      {
        num: '4',
        element: 'Botones «Ficha de Registro (Resumen)» e «Imprimir»',
        description:
          'El botón azul genera y descarga la ficha resumen oficial en PDF; el botón «Imprimir» abre el cuadro de impresión del navegador para imprimir la vista o guardarla como PDF.',
      },
      {
        num: '5',
        element: 'Aviso en Modo Solo Lectura cuando falta el PDF Completo',
        description:
          'Si al presionar «Proyecto Completo» en un trabajo su archivo físico no está disponible en la nube, aparece esta ventana informativa sin zona de carga, ofreciendo dos opciones: «Cerrar» o «Descargar Resumen».',
      },
    ],
    processes: [
      {
        title: 'Cómo leer, descargar o imprimir la ficha detallada de un proyecto',
        steps: [
          'Abre un proyecto haciendo clic en el botón índigo «Ver Detalles» desde «Consulta de Proyectos», o haciendo clic sobre una fila de «Proyectos Recientes» en el Dashboard.',
          'Revisa las 5 tarjetas de metadatos (Autor(es), Año, Carrera/PNF, Nivel Académico y Procedencia) y lee el «Resumen del Proyecto».',
          'Si necesitas conservar una copia oficial de la ficha catalográfica, pulsa el botón azul «Ficha de Registro (Resumen)» para descargar el PDF institucional.',
          'Si prefieres imprimir la ficha directamente en papel, pulsa el botón «Imprimir» ubicado junto al botón azul.',
          'Al terminar, haz clic en «← Volver al buscador» en la parte superior izquierda.',
        ],
      },
      {
        title: 'Qué hacer si un proyecto muestra el aviso de PDF pendiente',
        steps: [
          'Si al pulsar el botón verde «Proyecto Completo» aparece la ventana informativa indicando que el archivo aún no está disponible en la nube, recuerda que el perfil Viewer es de solo lectura y no puede cargar archivos.',
          'Presiona «Descargar Resumen» dentro de esa misma ventana para obtener de inmediato la ficha con todos los metadatos y el resumen oficial del trabajo, o solicita al Editor/Administrador que cargue el documento completo.',
        ],
      },
    ],
    tipTitle: 'Diferencia entre Proyecto Completo y Resumen',
    tipBody:
      '«Proyecto Completo» descarga el trabajo íntegro en PDF (o abre su enlace en Google Drive), mientras que «Resumen» / «Ficha de Registro» genera instantáneamente un documento PDF estandarizado con la portada institucional, metadatos y abstract, disponible siempre para el 100% de los proyectos.',
  },
  {
    number: '5',
    title: 'Módulo Reportes — Filtros, Vista Previa y Exportación PDF',
    route: 'Menú lateral → Reportes (/admin/reports)',
    objective:
      'Configurar filtros académicos sobre todo el catálogo institucional, revisar el listado resultante en la tabla de vista previa y exportar reportes oficiales en formato PDF listos para entregar o archivar.',
    imageKey: '05_viewer_reportes.png',
    figureCaption: 'Figura 5. Módulo de Generación de Reportes visto desde el Panel del Viewer.',
    callouts: [
      {
        num: '1',
        element: 'Panel «Configuración del Reporte»',
        description:
          'Incluye 4 criterios combinables: «Carrera / PNF», «Procedencia» (Sede), «Desde el año» y «Hasta el año».',
      },
      {
        num: '2',
        element: 'Botón «Actualizar Vista Previa»',
        description:
          'Aplica los filtros seleccionados y refresca inmediatamente la tabla inferior antes de generar el PDF.',
      },
      {
        num: '3',
        element: 'Botón «Generar Reporte PDF»',
        description:
          'Crea y descarga automáticamente el archivo oficial Reporte_UPTM_*.pdf con encabezado institucional, fecha, criterios de filtro, tabla completa y numeración de páginas.',
      },
      {
        num: '4',
        element: 'Botón «Limpiar Filtros»',
        description:
          'Restablece los cuatro criterios a sus valores iniciales para volver a incluir todos los proyectos del repositorio.',
      },
      {
        num: '5',
        element: 'Tabla «Vista Previa del Reporte»',
        description:
          'Indica el número exacto de registros coincidentes y muestra las columnas Título del Proyecto, Autores, Carrera / PNF y Año tal como se exportarán.',
      },
    ],
    processes: [
      {
        title: 'Procedimiento paso a paso para emitir un reporte en PDF',
        steps: [
          'Haz clic en «Reportes» en el menú lateral izquierdo (o en «Elaborar Reportes» desde el Dashboard).',
          'En «Configuración del Reporte», selecciona una Carrera / PNF específica o deja «Todas» para abarcar todos los programas.',
          'Opcionalmente, elige una sede en «Procedencia» y escribe un rango numérico en «Desde el año» y «Hasta el año» (ejemplo: 2020 a 2026).',
          'Haz clic en «Actualizar Vista Previa» y verifica en la tabla inferior la cantidad y detalle de los proyectos encontrados.',
          'Presiona «Generar Reporte PDF». Tu navegador descargará automáticamente el archivo PDF listo para abrir, compartir o imprimir.',
          'Si necesitas emitir otro reporte con distintos parámetros, pulsa «Limpiar Filtros» y repite el proceso.',
        ],
      },
    ],
    tipTitle: 'Verificación automática antes de exportar',
    tipBody:
      'Si la combinación de filtros elegida arroja 0 registros, el botón «Generar Reporte PDF» se deshabilita automáticamente para evitar descargar documentos vacíos; basta con ajustar los filtros o pulsar «Limpiar Filtros».',
  },
  {
    number: '6',
    title: 'Descarga del Manual de Usuario, Regreso al Portal y Matriz de Permisos',
    route: 'Menú lateral → Botón «Manual de Usuario» y Enlace «← Volver al Repositorio»',
    objective:
      'Ubicar siempre la descarga actualizada de este manual en formato Word (.docx), alternar entre el panel Viewer y el portal público sin perder la sesión, y tener claridad total sobre las acciones permitidas y restringidas.',
    imageKey: '06_viewer_navegacion_permisos.png',
    figureCaption: 'Figura 6. Ubicación del botón Manual de Usuario, regreso al portal público y matriz de permisos del Viewer.',
    callouts: [
      {
        num: '1',
        element: 'Botón «Manual de Usuario» (Debajo de Reportes)',
        description:
          'Descarga el archivo manual_de_usuario_viewer_UPTM.docx compatible con Microsoft Word, LibreOffice Writer y Google Docs. Funciona tanto en el menú expandido como en modo colapsado (icono de libro).',
      },
      {
        num: '2',
        element: 'Botón «← Volver al Repositorio»',
        description:
          'Permite salir del dashboard y volver a la portada pública del Repositorio Digital UPTM conservando tu sesión iniciada.',
      },
      {
        num: '3',
        element: 'Columna Verde: Acciones Permitidas del Viewer',
        description:
          'Consultar KPIs y últimos proyectos, buscar con filtros, abrir «Ver Detalles» e imprimir fichas, descargar PDFs completos y resúmenes, exportar Reportes PDF y descargar este Manual.',
      },
      {
        num: '4',
        element: 'Columna Roja: Acciones Restringidas (Solo Lectura)',
        description:
          'El Viewer no puede crear (+ Nuevo), editar ni eliminar proyectos, ni acceder a Carreras/PNF, Usuarios, Base de Datos Firebase, Logs de Acceso, Configuraciones ni Respaldar/Restaurar BD.',
      },
    ],
    processes: [
      {
        title: 'Cómo descargar este manual y cerrar tu sesión de forma segura',
        steps: [
          'Para obtener una nueva copia de este documento en cualquier momento, haz clic en el botón fucsia «Manual de Usuario» ubicado justo debajo de «Reportes» en el menú lateral.',
          'Espera un segundo mientras se empaqueta el archivo con todas sus ilustraciones; el navegador descargará automáticamente «manual_de_usuario_viewer_UPTM.docx».',
          'Cuando desees volver al buscador público del portal, presiona «← Volver al Repositorio» (o «← Volver» en escritorio) al pie del menú lateral.',
          'Si utilizas una computadora compartida o pública, regresa al portal principal y pulsa «Cerrar Sesión» en la barra superior antes de retirarte.',
        ],
      },
    ],
    tipTitle: 'Solicitud de ampliación de permisos',
    tipBody:
      'Si tu labor académica o administrativa requiere registrar nuevos proyectos, editar metadatos o subir archivos PDF, solicita al Administrador del Repositorio Digital UPTM la actualización de tu cuenta al rol EDITOR.',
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
              color: ROSE,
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
  chapter: ViewerChapter,
  images: Partial<Record<ViewerManualImageKey, Uint8Array>>
): (Paragraph | Table)[] {
  const nodes: (Paragraph | Table)[] = [];

  nodes.push(new Paragraph({ children: [new PageBreak()] }));

  nodes.push(
    new Paragraph({
      spacing: { before: 40, after: 80 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 16, color: ROSE } },
      children: [
        new TextRun({
          text: `CAPÍTULO ${chapter.number}  |  `,
          bold: true,
          size: 28,
          color: ROSE,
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
        new TextRun({ text: chapter.route, bold: true, size: 19, color: ROSE, font: 'Calibri' }),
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
        color: ROSE,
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
  nodes.push(buildInfoBox(chapter.tipTitle, chapter.tipBody, ROSE_LIGHT, ROSE_BORDER, ROSE));

  return nodes;
}

export function buildViewerUserManualDocument(
  images: Partial<Record<ViewerManualImageKey, Uint8Array>>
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
      ['Perfil Destinatario', 'Usuario con Rol VIEWER (Solo Lectura)'],
      ['Módulos Habilitados', 'Dashboard (Panel de Consulta), Proyectos (Consulta, Detalles y Descargas) y Reportes PDF'],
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
        fill: ROSE,
      }),
      makeCell([pText('Módulo / Proceso Documentado', { bold: true, size: 18, color: 'FFFFFF', spaceAfter: 0 })], 56, {
        fill: ROSE,
      }),
      makeCell([pText('Acceso en el Panel', { bold: true, size: 18, color: 'FFFFFF', spaceAfter: 0 })], 34, {
        fill: ROSE,
      }),
    ],
  });

  const tocRows = VIEWER_CHAPTERS.map((ch, idx) => {
    const fill = idx % 2 === 1 ? ROW_ALT : 'FFFFFF';
    return new TableRow({
      children: [
        makeCell(
          [pText(ch.number, { bold: true, size: 18, color: ROSE, align: AlignmentType.CENTER, spaceAfter: 0 })],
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
  for (const ch of VIEWER_CHAPTERS) {
    chapterNodes.push(...buildChapterContent(ch, images));
  }

  return new Document({
    creator: 'Repositorio Digital UPTM Kléber Ramírez',
    title: 'Manual de Usuario — Panel del Viewer UPTM',
    description:
      'Manual operativo visual paso a paso de todos los módulos y procesos habilitados para el rol Viewer (Solo Lectura) en el Repositorio Digital UPTM.',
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
                border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: ROSE_BORDER } },
                spacing: { after: 80 },
                children: [
                  new TextRun({
                    text: 'Repositorio Digital UPTM Kléber Ramírez  —  Manual de Usuario del Viewer',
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
                    text: 'Manual Operativo Visual — Panel del Viewer   |   Página ',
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
                    shading: { type: ShadingType.CLEAR, color: 'auto', fill: ROSE },
                    margins: { top: 260, bottom: 260, left: 260, right: 260 },
                    borders: {
                      top: { style: BorderStyle.NONE, size: 0, color: ROSE },
                      bottom: { style: BorderStyle.SINGLE, size: 24, color: NAVY },
                      left: { style: BorderStyle.NONE, size: 0, color: ROSE },
                      right: { style: BorderStyle.NONE, size: 0, color: ROSE },
                    },
                    children: [
                      pText('UNIVERSIDAD POLITÉCNICA TERRITORIAL DE MÉRIDA "KLÉBER RAMÍREZ"', {
                        bold: true,
                        size: 20,
                        color: 'FCE7F3',
                        align: AlignmentType.CENTER,
                        spaceAfter: 100,
                      }),
                      pText('MANUAL DE USUARIO — VIEWER', {
                        bold: true,
                        size: 44,
                        color: 'FFFFFF',
                        align: AlignmentType.CENTER,
                        spaceAfter: 60,
                      }),
                      pText('PANEL DE CONSULTA (SOLO LECTURA) — REPOSITORIO DIGITAL UPTM', {
                        bold: true,
                        size: 22,
                        color: 'FDF2F8',
                        align: AlignmentType.CENTER,
                        spaceAfter: 80,
                      }),
                      pText(
                        'Guía visual detallada paso a paso de los módulos Dashboard, Proyectos y Reportes para el perfil Viewer',
                        {
                          italic: true,
                          size: 20,
                          color: 'FCE7F3',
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
          pText('Índice General de Contenidos', { bold: true, size: 23, color: ROSE, spaceAfter: 80 }),
          tocTable,

          new Paragraph({ spacing: { before: 180, after: 40 } }),
          buildInfoBox(
            'Cómo Leer Esta Guía Visual',
            'Cada capítulo contiene una ilustración fiel de la pantalla real del rol Viewer marcada con círculos fucsia numerados (1, 2, 3...). Revisa la tabla debajo de cada imagen para identificar cada tarjeta, filtro o botón y sigue los pasos numerados para aprovechar todas las funciones de consulta y reportes.',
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

async function fetchViewerManualImages(): Promise<Partial<Record<ViewerManualImageKey, Uint8Array>>> {
  const entries = await Promise.all(
    VIEWER_MANUAL_IMAGE_FILES.map(async (filename) => {
      try {
        const res = await fetch(`/manual_viewer_img/${filename}`);
        if (!res.ok) return [filename, undefined] as const;
        const buf = await res.arrayBuffer();
        return [filename, new Uint8Array(buf)] as const;
      } catch {
        return [filename, undefined] as const;
      }
    })
  );

  const result: Partial<Record<ViewerManualImageKey, Uint8Array>> = {};
  for (const [k, v] of entries) {
    if (v) result[k] = v;
  }
  return result;
}

export async function downloadViewerUserManualDocx(): Promise<void> {
  const images = await fetchViewerManualImages();
  const doc = buildViewerUserManualDocument(images);
  const rawBlob = await Packer.toBlob(doc);
  const wordBlob = new Blob([rawBlob], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });

  const url = URL.createObjectURL(wordBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'manual_de_usuario_viewer_UPTM.docx';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
