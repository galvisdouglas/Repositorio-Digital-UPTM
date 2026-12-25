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

export const MANUAL_IMAGE_FILES = [
  '01_menu_lateral.png',
  '02_dashboard.png',
  '03_proyectos_lista.png',
  '04_proyectos_modal.png',
  '05_carreras.png',
  '06_usuarios.png',
  '07_reportes.png',
  '08_base_datos.png',
  '09_logs.png',
  '10_configuraciones_respaldo.png',
] as const;

export type ManualImageKey = (typeof MANUAL_IMAGE_FILES)[number];

interface CalloutItem {
  num: string;
  element: string;
  description: string;
}

interface ProcessBlock {
  title: string;
  steps: string[];
}

interface ManualChapter {
  number: string;
  title: string;
  route: string;
  objective: string;
  imageKey: ManualImageKey;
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

const CHAPTERS: ManualChapter[] = [
  {
    number: '1',
    title: 'Navegación General y Menú Lateral del Panel Administrador',
    route: '/admin (Presente en todos los módulos)',
    objective:
      'Conocer la distribución visual fija de la interfaz administrativa, identificar el perfil activo, desplazarse entre los ocho módulos principales y acceder a las herramientas de respaldo, restauración y descarga de este manual.',
    imageKey: '01_menu_lateral.png',
    figureCaption: 'Figura 1. Anatomía visual del menú lateral izquierdo del Panel de Administración.',
    callouts: [
      {
        num: '1',
        element: 'Cabecera de Identidad y Perfil',
        description:
          'Muestra el logotipo institucional, la etiqueta Admin y un recuadro verde con la inicial, nombre completo y rol (ADMIN) de la cuenta autenticada.',
      },
      {
        num: '2',
        element: 'Botón Colapsar / Expandir (< / >)',
        description:
          'Botón circular flotante en el borde derecho de la barra lateral (visible al pasar el cursor en escritorio). Contrae el menú a solo iconos para ampliar el área de trabajo.',
      },
      {
        num: '3',
        element: 'Lista de 8 Módulos Administrativos',
        description:
          'El módulo activo se resalta con fondo verde esmeralda y texto blanco. Los demás módulos aparecen en verde oscuro y se iluminan al pasar el cursor.',
      },
      {
        num: '4',
        element: 'Botón Azul «Respaldar BD»',
        description:
          'Descarga inmediatamente un archivo JSON completo con todas las colecciones de Firebase Firestore (proyectos, carreras, usuarios, autoridades y auditoría).',
      },
      {
        num: '5',
        element: 'Botón Naranja «Restaurar BD»',
        description:
          'Abre el explorador de archivos para cargar un respaldo .json y desplegar el panel superior de confirmación antes de restaurar registros en la nube.',
      },
      {
        num: '6',
        element: 'Botón «Manual de Usuario»',
        description:
          'Ubicado directamente debajo de Restaurar BD. Genera y descarga este manual operativo completo en formato Microsoft Word (.docx).',
      },
      {
        num: '7',
        element: 'Enlace Inferior «Volver»',
        description:
          'Retorna a la pantalla pública del Repositorio Digital UPTM sin cerrar la sesión del administrador.',
      },
    ],
    processes: [
      {
        title: 'Cómo navegar en computadora y en dispositivos móviles',
        steps: [
          'En pantallas de escritorio, la barra lateral izquierda verde permanece siempre fija. Haz clic en cualquiera de los 8 módulos para cargar su pantalla en el área derecha sin recargar la página.',
          'Si deseas más espacio para tablas anchas, pasa el cursor sobre la división entre el menú lateral y el contenido, y presiona el pequeño botón circular «<» para contraer la barra.',
          'En teléfonos o tabletas, presiona el botón de menú hamburguesa (tres líneas horizontales) en la esquina superior derecha para deslizar el panel lateral; presiona «X» o fuera del menú para cerrarlo.',
        ],
      },
    ],
    tipTitle: 'Diferencia visual por rol de usuario',
    tipBody:
      'Los administradores y editores visualizan la interfaz en paleta verde esmeralda. Los usuarios con rol Viewer (solo consulta) ven un tema rosado y únicamente tienen acceso a Dashboard, Proyectos (solo lectura) y Reportes.',
  },
  {
    number: '2',
    title: 'Módulo Dashboard (Resumen General del Sistema)',
    route: 'Menú lateral → Dashboard (/admin)',
    objective:
      'Visualizar de un vistazo las métricas clave del repositorio institucional, supervisar las últimas publicaciones cargadas y comprobar el estado de conexión con Firebase Cloud.',
    imageKey: '02_dashboard.png',
    figureCaption: 'Figura 2. Vista principal del Dashboard del Administrador con tarjetas KPI y actividad reciente.',
    callouts: [
      {
        num: '1',
        element: 'Indicador «Firebase Activo»',
        description:
          'Insignia verde en la esquina superior derecha que confirma la sincronización activa con Firebase Firestore.',
      },
      {
        num: '2',
        element: 'Tarjetas de Indicadores (KPIs)',
        description:
          'Tres tarjetas blancas con iconos destacados que contabilizan en tiempo real el total de Proyectos, Carreras únicas y Usuarios registrados.',
      },
      {
        num: '3',
        element: 'Panel «Actividad Reciente»',
        description:
          'Lista los últimos 5 proyectos publicados, mostrando su título, insignia verde «Publicado», usuario que lo cargó, sede de procedencia y fecha.',
      },
      {
        num: '4',
        element: 'Tarjeta «Estado del Sistema»',
        description:
          'Bloque lateral en degradado verde que informa la versión (v3.0.0 Cloud), motor de base de datos (Firebase Firestore) y método de autenticación (Firebase Auth Google).',
      },
    ],
    processes: [
      {
        title: 'Supervisión diaria y depuración automática de carreras repetidas',
        steps: [
          'Al ingresar al Panel de Administración, el Dashboard se abre de forma predeterminada y consulta en paralelo los contadores desde Firebase.',
          'Revisa las tres tarjetas superiores (Proyectos, Carreras, Usuarios) para verificar el crecimiento del catálogo.',
          'Si el sistema detecta carreras duplicadas en Firebase, ejecutará automáticamente una limpieza segura o mostrará una alerta ámbar con el botón «Eliminar Duplicados», conservando intactas todas las referencias de proyectos y usuarios.',
          'Consulta el listado de «Actividad Reciente» para validar quién registró los trabajos más recientes y desde qué sede universitaria.',
        ],
      },
    ],
    tipTitle: 'Actualización de métricas',
    tipBody:
      'Cada vez que regresas a la opción «Dashboard» en el menú lateral o restauras un respaldo JSON, los contadores y la lista de últimos proyectos se recalculan automáticamente contra Firestore.',
  },
  {
    number: '3',
    title: 'Módulo Proyectos — Búsqueda, Filtros y Descarga de Documentos',
    route: 'Menú lateral → Proyectos (/admin/projects)',
    objective:
      'Explorar el catálogo completo de trabajos especiales de grado y tesis, aplicar búsquedas y filtros combinados, y descargar tanto el PDF completo del proyecto como su ficha resumen.',
    imageKey: '03_proyectos_lista.png',
    figureCaption: 'Figura 3. Listado de Gestión de Proyectos con barra de filtros, botones de acción y paginación.',
    callouts: [
      {
        num: '1',
        element: 'Botón Azul «+ Nuevo»',
        description:
          'Abre la ventana modal de registro para cargar un nuevo proyecto o tesis junto con su archivo PDF completo o enlace externo.',
      },
      {
        num: '2',
        element: 'Buscador y Selectores de Filtro',
        description:
          'Permite escribir palabras del título o autor y combinar tres filtros desplegables: Carrera / PNF, Sede (Procedencia) y Año. Incluye botón «Limpiar Filtros».',
      },
      {
        num: '3',
        element: 'Botón Verde «Proyecto Completo»',
        description:
          'Descarga el archivo PDF íntegro del trabajo de grado (o abre su enlace externo en Google Drive). Si el archivo físico falta, abre el asistente de carga rápida.',
      },
      {
        num: '4',
        element: 'Botón Celeste «Resumen»',
        description:
          'Genera al instante una ficha PDF institucional con título, autores, año, carrera, nivel académico, procedencia y resumen (abstract).',
      },
      {
        num: '5',
        element: 'Botones «Editar» y «Eliminar»',
        description:
          '«Editar» abre el formulario con los datos cargados del proyecto. «Eliminar» despliega una ventana de confirmación roja antes de borrar definitivamente.',
      },
      {
        num: '6',
        element: 'Controles de Paginación',
        description:
          'Muestra 10 proyectos por página con flechas Anterior (<) y Siguiente (>) y el indicador de página actual sobre el total.',
      },
    ],
    processes: [
      {
        title: 'Cómo localizar y descargar un trabajo de grado',
        steps: [
          'En la barra blanca superior, escribe parte del título o nombre del autor en el campo «Buscar título o autores...». El listado se filtra al instante.',
          'Opcionalmente, selecciona una Carrera / PNF, una Sede (Ejido, Tucaní, Bailadores, etc.) o un Año específico en los tres menús desplegables.',
          'En la tarjeta del proyecto deseado, revisa sus etiquetas de color (Tipo, Año, Nivel Académico y Sede).',
          'Presiona el botón verde «Proyecto Completo» para descargar el documento PDF completo, o presiona el botón celeste «Resumen» para obtener únicamente la ficha descriptiva.',
          'Para restablecer la vista completa del catálogo, haz clic en «Limpiar Filtros».',
        ],
      },
    ],
    tipTitle: 'Permisos de gestión sobre proyectos',
    tipBody:
      'El Administrador puede editar y eliminar cualquier proyecto del repositorio. Los usuarios con rol Editor solo pueden editar o eliminar los proyectos que ellos mismos registraron (identificados con la etiqueta verde «Creado por ti»).',
  },
  {
    number: '4',
    title: 'Módulo Proyectos — Registro, Edición y Carga Rápida de PDF',
    route: 'Menú lateral → Proyectos → Botón «+ Nuevo» o «Editar»',
    objective:
      'Dominar el llenado correcto del formulario modal de creación y edición de proyectos, la subida de archivos PDF completos o enlaces de Google Drive, y la recuperación de archivos pendientes.',
    imageKey: '04_proyectos_modal.png',
    figureCaption: 'Figura 4. Modal de registro/edición de proyecto (izquierda) y asistente de carga rápida de PDF (derecha).',
    callouts: [
      {
        num: '1',
        element: 'Datos Generales y Procedencia',
        description:
          'Los campos «Registrado por» y «Fecha de Registro» se completan automáticamente. Ingresa el Título del Proyecto y elige la Dirección de Procedencia.',
      },
      {
        num: '2',
        element: 'Clasificación Académica',
        description:
          'Especifica los Autores (separados por comas), Año de Entrega, Carrera / PNF, Nivel Académico (TSU, Ingeniería, Licenciatura) y Tipo de Trabajo.',
      },
      {
        num: '3',
        element: 'Zona de Carga de PDF / Enlace',
        description:
          'Recuadro punteado para seleccionar el archivo PDF desde tu equipo, o campo inferior para pegar un enlace directo de Google Drive (recomendado para PDFs muy pesados).',
      },
      {
        num: '4',
        element: 'Botones «Guardar Proyecto» y «Cancelar»',
        description:
          'Valida todos los campos obligatorios, sube el documento mostrando progreso y confirma con una ventana modal verde de éxito.',
      },
      {
        num: '5',
        element: 'Asistente «Proyecto Completo pendiente»',
        description:
          'Se abre automáticamente si al presionar «Proyecto Completo» en un registro antiguo el archivo PDF físico no se encuentra disponible.',
      },
      {
        num: '6',
        element: 'Botón «Guardar en Nube y Descargar»',
        description:
          'Sube el PDF adjuntado (o guarda el enlace Drive), actualiza el registro del proyecto y descarga inmediatamente el archivo completo.',
      },
    ],
    processes: [
      {
        title: 'Paso a paso para registrar un nuevo proyecto',
        steps: [
          'Haz clic en el botón azul «+ Nuevo» en la esquina superior derecha de Gestión de Proyectos.',
          'Completa el Título del Proyecto, selecciona la Dirección de Procedencia y escribe los Autores separados por coma (ej.: Ana Silva, Pedro Mora).',
          'Indica el Año de Entrega, elige la Carrera / PNF, el Nivel Académico y el Tipo de Trabajo (Proyecto, Tesis, Trabajo Especial, etc.).',
          'Redacta o pega el Resumen / Abstract en el recuadro de texto.',
          'Haz clic en el recuadro punteado «Subir Proyecto Completo (PDF)» para elegir el archivo desde tu computadora, o pega un enlace público de Google Drive en el campo inferior.',
          'Presiona el botón azul para guardar. Si falta algún dato obligatorio, aparecerá un aviso «Atención» y el cursor se ubicará automáticamente en el campo faltante.',
          'Al finalizar aparecerá la ventana «Proyecto Registrado Exitosamente» con dos opciones: «Registrar otro proyecto» o «Volver al listado».',
        ],
      },
      {
        title: 'Paso a paso para eliminar un proyecto',
        steps: [
          'Ubica la tarjeta del proyecto y presiona el botón «Eliminar» (icono de papelera).',
          'En la ventana modal «¿Eliminar Proyecto?» (que advierte que la acción es irreversible), presiona el botón rojo «Eliminar» para confirmar o «Cancelar» para abortar.',
        ],
      },
    ],
    tipTitle: 'Recomendación para archivos PDF grandes',
    tipBody:
      'Para archivos PDF extensos o para garantizar disponibilidad permanente desde cualquier dispositivo y red, se recomienda subir el PDF a Google Drive con acceso «Cualquier persona con el enlace» y pegar la URL en el campo de enlace externo.',
  },
  {
    number: '5',
    title: 'Módulo Carreras / PNF',
    route: 'Menú lateral → Carreras / PNF (/admin/careers)',
    objective:
      'Crear, editar, activar/desactivar, depurar duplicados, eliminar y exportar en PDF el catálogo oficial de Programas Nacionales de Formación (PNF) y carreras de la UPTM.',
    imageKey: '05_carreras.png',
    figureCaption: 'Figura 5. Cuadrícula visual de Carreras / PNF con controles de alta, exportación PDF y estado.',
    callouts: [
      {
        num: '1',
        element: 'Botón Azul «+ Nueva Carrera»',
        description:
          'Despliega el formulario modal para registrar una nueva carrera o PNF en Firebase Firestore.',
      },
      {
        num: '2',
        element: 'Botón «Imprimir PDF»',
        description:
          'Genera y descarga un documento PDF tamaño A4 vertical (listado_pnf_carreras_UPTM_fecha.pdf) con el conteo de carreras activas/inactivas y tabla numerada.',
      },
      {
        num: '3',
        element: 'Alerta y Botón «Limpiar Duplicados»',
        description:
          'Solo aparece si se detectan carreras repetidas en la base de datos. Al pulsarlo, fusiona duplicados preservando las asociaciones con proyectos y usuarios.',
      },
      {
        num: '4',
        element: 'Iconos de Editar y Eliminar por Tarjeta',
        description:
          'El icono de lápiz abre el modal de edición. El icono de papelera muestra los botones en línea «Borrar» (rojo) y «No» (gris) para evitar borrados accidentales.',
      },
      {
        num: '5',
        element: 'Indicador Visual de Estado (Activa / Inactiva)',
        description:
          'Las carreras activas muestran franja superior verde y etiqueta «Activa»; las inactivas muestran franja gris y etiqueta «Inactiva».',
      },
    ],
    processes: [
      {
        title: 'Cómo crear o modificar una Carrera / PNF',
        steps: [
          'Haz clic en «+ Nueva Carrera» (o en el icono de lápiz de una tarjeta existente para editarla).',
          'Ingresa el «Nombre de la Carrera / PNF» (el sistema impide guardar nombres duplicados).',
          'Agrega una «Descripción» breve opcional sobre el programa académico.',
          'Marca o desmarca la casilla «Carrera Activa (Visible para los usuarios)» según corresponda.',
          'Presiona «Crear» o «Guardar» para persistir los cambios; aparecerá un mensaje verde de confirmación en la parte superior.',
        ],
      },
    ],
    tipTitle: 'Orden alfabético y exportación institucional',
    tipBody:
      'El módulo ordena automáticamente todas las carreras alfabéticamente y el botón «Imprimir PDF» incluye encabezados repetidos en cada página y numeración de pie de página lista para trámites académicos.',
  },
  {
    number: '6',
    title: 'Módulo Gestión de Usuarios',
    route: 'Menú lateral → Usuarios (/admin/users)',
    objective:
      'Registrar cuentas de usuarios, asignar o modificar roles de seguridad (Admin, Editor, Viewer), asociar sede y PNF, asignar claves cifradas y exportar el padrón de usuarios a PDF.',
    imageKey: '06_usuarios.png',
    figureCaption: 'Figura 6. Tabla de Gestión de Usuarios, indicadores de rol/clave y estructura del formulario modal.',
    callouts: [
      {
        num: '1',
        element: 'Botón «Imprimir PDF»',
        description:
          'Exporta el listado general de usuarios en formato PDF horizontal (A4 landscape) excluyendo por seguridad las claves de acceso.',
      },
      {
        num: '2',
        element: 'Botón Azul «+ Nuevo Usuario»',
        description:
          'Abre el formulario modal para registrar una nueva cuenta con todos los campos obligatorios marcados con asterisco rojo (*).',
      },
      {
        num: '3',
        element: 'Buscador y Botón «Actualizar»',
        description:
          'Filtra en tiempo real por nombre completo, correo electrónico o ID de usuario. El botón «Actualizar» recarga los datos desde Firebase.',
      },
      {
        num: '4',
        element: 'Etiquetas de Rol y Estado de Clave',
        description:
          'Distingue visualmente ADMIN (índigo), EDITOR (azul) y VIEWER (gris), además de mostrar si posee clave «Cifrada» (verde) o acceso «Solo Google».',
      },
      {
        num: '5',
        element: 'Botones de Acción por Fila',
        description:
          'Lupa (Ver Detalles en modo solo lectura), Lápiz (Modificar Rol y Perfil) y Papelera (Eliminar con confirmación en línea «Borrar / No»).',
      },
      {
        num: '6',
        element: 'Ventana Modal de Usuario y Validación',
        description:
          'Si falta un dato obligatorio al guardar, resalta en rojo los campos pendientes y muestra un cuadro de alerta indicando exactamente qué corregir.',
      },
    ],
    processes: [
      {
        title: 'Cómo registrar un nuevo usuario paso a paso',
        steps: [
          'Haz clic en el botón azul «+ Nuevo Usuario» en la parte superior derecha.',
          'Ingresa el Nombre Completo y el Correo de Google (debe ser único y tener formato válido).',
          'Selecciona la Procedencia / Sede, el Rol de Usuario (ADMIN, EDITOR o VIEWER) y el Programa Nacional de Formación (PNF).',
          'Escribe una Clave de Acceso de al menos 6 caracteres (puedes alternar el icono de ojo para verificarla). La clave se cifra automáticamente antes de almacenarse.',
          'Presiona «Crear Usuario». El nuevo registro aparecerá inmediatamente en la tabla.',
        ],
      },
      {
        title: 'Cómo editar un usuario existente o cambiar su contraseña',
        steps: [
          'Haz clic en el icono de lápiz («Editar Rol / Perfil») en la fila del usuario.',
          'Modifica el nombre, sede, rol o PNF (el campo de correo permanece bloqueado por integridad de cuenta).',
          'Si deseas cambiar la clave, escribe una nueva en «Nueva Clave de Acceso (Opcional)»; si la dejas en blanco, se conservará la clave actual.',
          'Haz clic en «Guardar Cambios».',
        ],
      },
    ],
    tipTitle: 'Protección de cuentas administrativas',
    tipBody:
      'Para evitar bloqueos accidentales del sistema, el botón de eliminar no se muestra para tu propia sesión (etiqueta «Tú») ni para otras cuentas con rol ADMIN. La cuenta administradora principal se identifica con la etiqueta dorada «Principal».',
  },
  {
    number: '7',
    title: 'Módulo Generación de Reportes',
    route: 'Menú lateral → Reportes (/admin/reports)',
    objective:
      'Construir reportes filtrados a medida de los trabajos de grado del repositorio, previsualizar los resultados antes de exportar y descargar un informe tabular en PDF.',
    imageKey: '07_reportes.png',
    figureCaption: 'Figura 7. Panel de configuración de filtros, vista previa y exportación PDF del módulo Reportes.',
    callouts: [
      {
        num: '1',
        element: 'Cuatro Criterios de Filtrado',
        description:
          'Combina libremente Carrera / PNF, Procedencia (Sede), «Desde el año» y «Hasta el año» dentro de la tarjeta Configuración del Reporte.',
      },
      {
        num: '2',
        element: 'Botón «Actualizar Vista Previa»',
        description:
          'Aplica los criterios seleccionados y refresca la tabla inferior para verificar exactamente qué proyectos se incluirán en el PDF.',
      },
      {
        num: '3',
        element: 'Botón Azul «Generar Reporte PDF»',
        description:
          'Descarga el archivo Reporte_UPTM_*.pdf con encabezado institucional, resumen de filtros aplicados, tabla completa y pie de página numerado.',
      },
      {
        num: '4',
        element: 'Enlace «Limpiar Filtros»',
        description:
          'Borra todos los criterios seleccionados y vuelve a mostrar la totalidad de los proyectos del repositorio.',
      },
      {
        num: '5',
        element: 'Tabla «Vista Previa del Reporte»',
        description:
          'Muestra el conteo exacto de trabajos encontrados y sus columnas: Título, Autor(es), Año, Carrera y Procedencia.',
      },
    ],
    processes: [
      {
        title: 'Flujo visual para emitir un reporte institucional en PDF',
        steps: [
          'En «Configuración del Reporte», selecciona una Carrera / PNF y/o una Procedencia (o deja «Todas» para un informe general).',
          'Opcionalmente, escribe un rango numérico en «Desde el año» (ej. 2022) y «Hasta el año» (ej. 2026).',
          'Haz clic en el botón blanco con borde azul «Actualizar Vista Previa» para aplicar los filtros a la tabla inferior.',
          'Comprueba el número de trabajos encontrados y revisa los registros en la «Vista Previa del Reporte».',
          'Presiona el botón azul «Generar Reporte PDF» para descargar el documento listo para impresión o archivo oficial.',
        ],
      },
    ],
    tipTitle: 'Botón inteligente de exportación',
    tipBody:
      'Si los filtros elegidos no arrojan resultados, el botón «Generar Reporte PDF» se deshabilita automáticamente para evitar la descarga de informes en blanco, y aparece un enlace «Mostrar todos los proyectos».',
  },
  {
    number: '8',
    title: 'Módulo Base de Datos Firebase',
    route: 'Menú lateral → Base de Datos (/admin/database)',
    objective:
      'Inspeccionar en tiempo real las siete colecciones y subcolecciones almacenadas en Firebase Firestore, depurar registros directamente y descargar el Diccionario de Datos técnico en Word.',
    imageKey: '08_base_datos.png',
    figureCaption: 'Figura 8. Explorador en tiempo real de colecciones Firestore y descarga del Diccionario Word.',
    callouts: [
      {
        num: '1',
        element: 'Botón Azul «Diccionario Word (.docx)»',
        description:
          'Genera y descarga el Diccionario de Datos oficial en Microsoft Word con todas las tablas, campos, tipos de datos, restricciones y relaciones de Firebase.',
      },
      {
        num: '2',
        element: 'Botón «Refrescar»',
        description:
          'Vuelve a consultar en vivo las colecciones de Firebase Firestore y actualiza los contadores de documentos.',
      },
      {
        num: '3',
        element: 'Listado de 7 Colecciones Firestore',
        description:
          'Panel izquierdo que enumera /proyectos, /carreras, /users, /auditoria, /autoridades, /archivos_pdf y la subcolección /archivos_pdf/{fileId}/partes (carga bajo demanda).',
      },
      {
        num: '4',
        element: 'Visor de Documentos y Acciones',
        description:
          'Panel derecho con tabla dinámica de todos los campos de la colección seleccionada. Permite editar registros de /autoridades y eliminar documentos con doble confirmación.',
      },
    ],
    processes: [
      {
        title: 'Cómo inspeccionar colecciones y gestionar registros',
        steps: [
          'En la columna izquierda «Colecciones Firestore», haz clic sobre cualquiera de las 7 colecciones (la selección se resalta en color índigo).',
          'En el panel derecho aparecerá el nombre de la ruta, el conteo de documentos y una tabla desplazable horizontalmente con todos los campos almacenados.',
          'Al seleccionar «Bloques PDF (Subcolección)», el sistema cargará bajo demanda los fragmentos de /archivos_pdf/{fileId}/partes.',
          'En colecciones editables (/proyectos, /carreras, /users, /autoridades, /archivos_pdf), puedes pulsar el icono de papelera y luego «Confirmar» para borrar un documento puntual.',
          'En /autoridades dispones además del icono de lápiz azul para abrir el modal «Editar Autoridad» y corregir grado académico, cédula, nombres o cargo.',
          'Para obtener la documentación técnica completa del modelo de datos, presiona el botón azul «Diccionario Word (.docx)».',
        ],
      },
    ],
    tipTitle: 'Colecciones protegidas contra eliminación',
    tipBody:
      'Las colecciones /auditoria y /archivos_pdf/{fileId}/partes se muestran en modo solo lectura dentro del visor para garantizar la trazabilidad histórica y evitar la corrupción de bloques binarios.',
  },
  {
    number: '9',
    title: 'Módulo Logs de Acceso (Auditoría de Ingresos)',
    route: 'Menú lateral → Logs de Acceso (/admin/logs)',
    objective:
      'Auditar el historial cronológico de inicios de sesión de todos los usuarios, filtrar accesos por texto y rango de fechas, y generar reportes de auditoría en PDF.',
    imageKey: '09_logs.png',
    figureCaption: 'Figura 9. Pantalla de Logs de Usuarios con buscador, filtro de fechas Desde/Hasta y exportación PDF.',
    callouts: [
      {
        num: '1',
        element: 'Campo «Buscar»',
        description:
          'Filtra registros por nombre de usuario, correo electrónico, rol, sede de procedencia o nombre de carrera/PNF.',
      },
      {
        num: '2',
        element: 'Selectores de Fecha «Desde» y «Hasta»',
        description:
          'Permiten acotar el historial a un rango exacto de fechas. Si «Desde» es mayor que «Hasta», aparece una alerta ámbar de validación.',
      },
      {
        num: '3',
        element: 'Botones «Limpiar» y «Actualizar»',
        description:
          '«Limpiar» (visible cuando hay filtros activos) borra búsqueda y fechas. «Actualizar» (azul) consulta nuevamente la tabla /auditoria en Firebase.',
      },
      {
        num: '4',
        element: 'Botón «Imprimir PDF»',
        description:
          'Exporta los registros filtrados en formato PDF horizontal (logs_usuarios_UPTM_rango.pdf) indicando el período consultado y el total de eventos.',
      },
      {
        num: '5',
        element: 'Tabla Cronológica y Paginación',
        description:
          'Presenta Fecha, Hora exacta (12h), Usuario y correo, Rol con etiqueta de color, Procedencia y Carrera, paginados de 10 en 10 registros.',
      },
    ],
    processes: [
      {
        title: 'Cómo auditar accesos en un período específico',
        steps: [
          'Opcionalmente, escribe el nombre, correo o rol de un usuario en el campo «Buscar».',
          'Selecciona una fecha inicial en el calendario «Desde» y una fecha final en «Hasta».',
          'Verifica el contador «Total Registros» en la esquina superior derecha y examina la fecha y hora exacta de cada ingreso en la tabla.',
          'Si necesitas un respaldo físico o digital para control interno, presiona «Imprimir PDF» para descargar el listado filtrado.',
          'Usa los botones «Anterior», números de página y «Siguiente» al pie de la tabla para recorrer historiales extensos.',
        ],
      },
    ],
    tipTitle: 'Inmutabilidad de la auditoría',
    tipBody:
      'Los registros de acceso son de solo lectura y no pueden modificarse ni eliminarse desde la interfaz para preservar la integridad de la auditoría institucional.',
  },
  {
    number: '10',
    title: 'Módulo Configuraciones, Respaldo y Restauración de Base de Datos',
    route: 'Menú lateral → Configuraciones (/admin/settings) y Botones Respaldar / Restaurar BD',
    objective:
      'Administrar las autoridades institucionales, personalizar el logotipo y textos del repositorio con previsualización en vivo, y ejecutar copias de seguridad y restauraciones completas en JSON.',
    imageKey: '10_configuraciones_respaldo.png',
    figureCaption: 'Figura 10. Gestión de Autoridades, Identidad Visual y flujo de Respaldo / Restauración BD.',
    callouts: [
      {
        num: '1',
        element: 'Formulario «Autoridades Institucionales»',
        description:
          'Registra y modifica autoridades con 4 campos obligatorios (Grado Académico con sugerencias, Cédula única, Nombres y Cargo con sugerencias) y listado buscable inferior.',
      },
      {
        num: '2',
        element: 'Tarjeta «Previsualización»',
        description:
          'Muestra en tiempo real cómo se verán el logotipo, título y subtítulo institucional en el portal antes de guardar.',
      },
      {
        num: '3',
        element: 'Carga y Eliminación de Logo',
        description:
          'Botón «Seleccionar Logo» para subir una imagen PNG/JPG (máximo 2 MB, idealmente con fondo transparente) y botón rojo «Eliminar» para volver al ícono predeterminado.',
      },
      {
        num: '4',
        element: 'Botón «Registrar Configuraciones»',
        description:
          'Guarda los textos e imagen institucional; confirma mediante una notificación verde flotante en la esquina inferior derecha.',
      },
      {
        num: '5',
        element: 'Botón Lateral «Respaldar BD» (Azul)',
        description:
          'Exporta todas las colecciones a un archivo UPTM_Respaldo_Completo_AAAA-MM-DD_HH-MM.json descargado en tu equipo.',
      },
      {
        num: '6',
        element: 'Panel de Confirmación «Restaurar BD»',
        description:
          'Tras elegir un respaldo .json en «Restaurar BD», aparece este banner naranja con el resumen de registros detectados y los botones «Cancelar» y «Confirmar Restauración».',
      },
    ],
    processes: [
      {
        title: 'Cómo registrar o editar una Autoridad Institucional',
        steps: [
          'Ingresa a «Configuraciones» en el menú lateral. En la sección superior «Autoridades Institucionales», completa Grado Académico, Cédula, Nombres y Cargo.',
          'Presiona el botón azul «+ Registrar Autoridad». El sistema valida automáticamente que la cédula no esté duplicada.',
          'Para editar una autoridad del listado inferior, haz clic en el icono de lápiz: los datos subirán al formulario (resaltado en azul) y podrás guardar con «Guardar Cambios» o abortar con «Cancelar Edición».',
          'Para eliminar una autoridad, presiona la papelera y confirma en el botón rojo «Borrar».',
        ],
      },
      {
        title: 'Cómo personalizar el Título, Subtítulo y Logotipo',
        steps: [
          'Desplázate hasta la sección «Identidad Visual y Textos Generales».',
          'Edita el «Título de la Página» y el «Subtítulo / Descripción» observando el cambio inmediato en la tarjeta «Previsualización».',
          'Haz clic en «Seleccionar Logo» para elegir un archivo PNG o JPG menor a 2 MB (o «Eliminar» para restaurar el ícono de birrete).',
          'Haz clic en «Registrar Configuraciones» para aplicar la identidad visual a todo el sistema.',
        ],
      },
      {
        title: 'Cómo realizar un Respaldo y una Restauración de la Base de Datos',
        steps: [
          'Para respaldar: haz clic en el botón azul «Respaldar BD» en el menú lateral. Espera unos segundos y guarda el archivo .json descargado en un lugar seguro.',
          'Para restaurar: haz clic en el botón naranja «Restaurar BD» en el menú lateral y selecciona un archivo .json generado previamente por el sistema.',
          'Revisa el banner naranja que aparecerá arriba del contenido mostrando el nombre del archivo y la cantidad de proyectos, carreras, usuarios, autoridades y logs detectados.',
          'Presiona «Confirmar Restauración». El sistema conservará los registros existentes e importará todos los faltantes en Firebase Firestore, mostrando un resumen verde al finalizar.',
        ],
      },
    ],
    tipTitle: 'Buenas prácticas de respaldo preventivo',
    tipBody:
      'Se recomienda descargar un respaldo JSON con «Respaldar BD» antes de realizar limpiezas masivas de registros o al cierre de cada período académico, y conservar una copia en almacenamiento externo institucional.',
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

function buildChapterContent(chapter: ManualChapter, images: Partial<Record<ManualImageKey, Uint8Array>>): (Paragraph | Table)[] {
  const nodes: (Paragraph | Table)[] = [];

  // Page break before every chapter for clean visual presentation
  nodes.push(new Paragraph({ children: [new PageBreak()] }));

  // Chapter header banner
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

  // Route & Objective metadata strip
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

  // Embedded visual guide image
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

  // Callout Reference Table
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

  // Step-by-step visual procedures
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

  // Tip / Security callout box
  nodes.push(new Paragraph({ spacing: { before: 100, after: 40 } }));
  nodes.push(buildInfoBox(chapter.tipTitle, chapter.tipBody, EMERALD_LIGHT, EMERALD_BORDER, EMERALD));

  return nodes;
}

export function buildAdminUserManualDocument(
  images: Partial<Record<ManualImageKey, Uint8Array>>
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
      ['Perfil Destinatario', 'Administrador del Sistema (Rol ADMIN)'],
      ['Alcance', 'Todos los módulos del Panel de Administración + Respaldo y Restauración BD'],
      ['Plataforma Tecnológica', 'React + Firebase Firestore + Firebase Auth (Google) + Exportación PDF/Word'],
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

  const tocRows = CHAPTERS.map((ch, idx) => {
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
  for (const ch of CHAPTERS) {
    chapterNodes.push(...buildChapterContent(ch, images));
  }

  return new Document({
    creator: 'Repositorio Digital UPTM Kléber Ramírez',
    title: 'Manual de Usuario — Panel de Administración UPTM',
    description:
      'Manual operativo visual paso a paso de todos los módulos del Panel de Administración del Repositorio Digital UPTM.',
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
                    text: 'Repositorio Digital UPTM Kléber Ramírez  —  Manual de Usuario del Administrador',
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
                    text: 'Manual Operativo Visual — Panel de Administración   |   Página ',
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
          // Institutional Cover Banner
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            layout: TableLayoutType.FIXED,
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 100, type: WidthType.PERCENTAGE },
                    shading: { type: ShadingType.CLEAR, color: 'auto', fill: NAVY },
                    margins: { top: 260, bottom: 260, left: 260, right: 260 },
                    borders: {
                      top: { style: BorderStyle.NONE, size: 0, color: NAVY },
                      bottom: { style: BorderStyle.SINGLE, size: 24, color: '10B981' },
                      left: { style: BorderStyle.NONE, size: 0, color: NAVY },
                      right: { style: BorderStyle.NONE, size: 0, color: NAVY },
                    },
                    children: [
                      pText('UNIVERSIDAD POLITÉCNICA TERRITORIAL DE MÉRIDA "KLÉBER RAMÍREZ"', {
                        bold: true,
                        size: 20,
                        color: 'A7F3D0',
                        align: AlignmentType.CENTER,
                        spaceAfter: 100,
                      }),
                      pText('MANUAL DE USUARIO', {
                        bold: true,
                        size: 46,
                        color: 'FFFFFF',
                        align: AlignmentType.CENTER,
                        spaceAfter: 60,
                      }),
                      pText('PANEL DE ADMINISTRACIÓN — REPOSITORIO DIGITAL UPTM', {
                        bold: true,
                        size: 24,
                        color: 'DBEAFE',
                        align: AlignmentType.CENTER,
                        spaceAfter: 80,
                      }),
                      pText(
                        'Guía visual detallada paso a paso de cada módulo, pantalla, botón y procedimiento administrativo',
                        {
                          italic: true,
                          size: 20,
                          color: 'E2E8F0',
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
          pText('Índice General de Módulos y Procesos', { bold: true, size: 23, color: EMERALD, spaceAfter: 80 }),
          tocTable,

          new Paragraph({ spacing: { before: 180, after: 40 } }),
          buildInfoBox(
            'Convención Visual de Este Manual',
            'Cada capítulo incluye una ilustración visual fiel de la pantalla real del módulo con círculos rojos numerados (1, 2, 3...). Consulta la tabla debajo de cada figura para identificar exactamente cada botón, filtro o indicador, y sigue los pasos numerados para completar cada operación sin errores.',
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

async function fetchManualImages(): Promise<Partial<Record<ManualImageKey, Uint8Array>>> {
  const entries = await Promise.all(
    MANUAL_IMAGE_FILES.map(async (filename) => {
      try {
        const res = await fetch(`/manual_img/${filename}`);
        if (!res.ok) return [filename, undefined] as const;
        const buf = await res.arrayBuffer();
        return [filename, new Uint8Array(buf)] as const;
      } catch {
        return [filename, undefined] as const;
      }
    })
  );

  const result: Partial<Record<ManualImageKey, Uint8Array>> = {};
  for (const [k, v] of entries) {
    if (v) result[k] = v;
  }
  return result;
}

export async function downloadAdminUserManualDocx(): Promise<void> {
  const images = await fetchManualImages();
  const doc = buildAdminUserManualDocument(images);
  const rawBlob = await Packer.toBlob(doc);
  const wordBlob = new Blob([rawBlob], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });

  const url = URL.createObjectURL(wordBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'manual_de_usuario_admin_UPTM.docx';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
