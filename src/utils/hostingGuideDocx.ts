import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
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

const NAVY = '1E3A8A';
const INDIGO = '4338CA';
const INDIGO_LIGHT = 'EEF2FF';
const INDIGO_BORDER = 'C7D2FE';
const EMERALD = '047857';
const EMERALD_LIGHT = 'ECFDF5';
const EMERALD_BORDER = 'A7F3D0';
const AMBER_SOFT = 'FFFBEB';
const AMBER_BORDER = 'FDE68A';
const AMBER_TEXT = '92400E';
const CODE_BG = 'F1F5F9';
const CODE_BORDER = 'CBD5E1';
const BLUE_SOFT = 'EFF6FF';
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
  top: 85,
  bottom: 85,
  left: 120,
  right: 120,
};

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
    font?: string;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    spaceBefore?: number;
    spaceAfter?: number;
  }
): Paragraph {
  return new Paragraph({
    alignment: options?.align ?? AlignmentType.LEFT,
    spacing: { before: options?.spaceBefore ?? 0, after: options?.spaceAfter ?? 70 },
    children: [
      new TextRun({
        text,
        bold: options?.bold,
        italics: options?.italic,
        size: options?.size ?? 20,
        color: options?.color ?? TEXT_DARK,
        font: options?.font ?? 'Calibri',
      }),
    ],
  });
}

function chapterHeading(num: string, title: string, subtitle?: string): Paragraph[] {
  const nodes: Paragraph[] = [
    new Paragraph({ children: [new PageBreak()] }),
    new Paragraph({
      spacing: { before: 40, after: 80 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 16, color: INDIGO } },
      children: [
        new TextRun({
          text: `CAPÍTULO ${num}  |  `,
          bold: true,
          size: 28,
          color: INDIGO,
          font: 'Calibri',
        }),
        new TextRun({
          text: title,
          bold: true,
          size: 28,
          color: NAVY,
          font: 'Calibri',
        }),
      ],
    }),
  ];
  if (subtitle) {
    nodes.push(pText(subtitle, { italic: true, size: 19, color: TEXT_MUTED, spaceBefore: 20, spaceAfter: 140 }));
  }
  return nodes;
}

function sectionTitle(title: string): Paragraph {
  return pText(title, {
    bold: true,
    size: 22,
    color: INDIGO,
    spaceBefore: 160,
    spaceAfter: 80,
  });
}

function numberedSteps(steps: string[]): Paragraph[] {
  return steps.map(
    (step, idx) =>
      new Paragraph({
        spacing: { before: 20, after: 75 },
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
}

function bulletItems(items: string[]): Paragraph[] {
  return items.map(
    (item) =>
      new Paragraph({
        spacing: { before: 15, after: 55 },
        indent: { left: 320, hanging: 220 },
        children: [
          new TextRun({
            text: '•  ',
            bold: true,
            size: 20,
            color: INDIGO,
            font: 'Calibri',
          }),
          new TextRun({
            text: item,
            size: 19,
            color: TEXT_DARK,
            font: 'Calibri',
          }),
        ],
      })
  );
}

function codeBlock(title: string, lines: string[]): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 100, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: NAVY },
            margins: { top: 65, bottom: 65, left: 150, right: 150 },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 6, color: NAVY },
              bottom: { style: BorderStyle.NONE, size: 0, color: NAVY },
              left: { style: BorderStyle.SINGLE, size: 6, color: NAVY },
              right: { style: BorderStyle.SINGLE, size: 6, color: NAVY },
            },
            children: [pText(title, { bold: true, size: 17, color: 'FFFFFF', spaceAfter: 0 })],
          }),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: 100, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: CODE_BG },
            margins: { top: 100, bottom: 100, left: 150, right: 150 },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 4, color: CODE_BORDER },
              bottom: { style: BorderStyle.SINGLE, size: 6, color: CODE_BORDER },
              left: { style: BorderStyle.SINGLE, size: 6, color: CODE_BORDER },
              right: { style: BorderStyle.SINGLE, size: 6, color: CODE_BORDER },
            },
            children: lines.map((line, i) =>
              pText(line, {
                font: 'Consolas',
                size: 17,
                color: '1E293B',
                spaceBefore: 0,
                spaceAfter: i === lines.length - 1 ? 0 : 25,
              })
            ),
          }),
        ],
      }),
    ],
  });
}

function infoBox(
  title: string,
  body: string,
  tone: 'indigo' | 'emerald' | 'amber' = 'indigo'
): Table {
  const palette =
    tone === 'emerald'
      ? { fill: EMERALD_LIGHT, border: EMERALD_BORDER, accent: EMERALD }
      : tone === 'amber'
      ? { fill: AMBER_SOFT, border: AMBER_BORDER, accent: AMBER_TEXT }
      : { fill: INDIGO_LIGHT, border: INDIGO_BORDER, accent: INDIGO };

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: 100, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: palette.fill },
            margins: { top: 110, bottom: 110, left: 170, right: 150 },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 6, color: palette.border },
              bottom: { style: BorderStyle.SINGLE, size: 6, color: palette.border },
              left: { style: BorderStyle.SINGLE, size: 24, color: palette.accent },
              right: { style: BorderStyle.SINGLE, size: 6, color: palette.border },
            },
            children: [
              pText(title, { bold: true, size: 20, color: palette.accent, spaceAfter: 45 }),
              pText(body, { size: 19, color: TEXT_DARK, spaceAfter: 0 }),
            ],
          }),
        ],
      }),
    ],
  });
}

function simpleTable(headers: string[], widths: number[], rows: string[][], headerFill = NAVY): Table {
  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map((h, i) =>
      makeCell(
        [pText(h, { bold: true, size: 18, color: 'FFFFFF', spaceAfter: 0 })],
        widths[i],
        { fill: headerFill }
      )
    ),
  });

  const bodyRows = rows.map((row, rIdx) => {
    const fill = rIdx % 2 === 1 ? ROW_ALT : 'FFFFFF';
    return new TableRow({
      cantSplit: true,
      children: row.map((cellVal, cIdx) =>
        makeCell(
          [
            pText(cellVal, {
              bold: cIdx === 0,
              size: 18,
              color: cIdx === 0 ? TEXT_DARK : TEXT_MUTED,
              spaceAfter: 0,
            }),
          ],
          widths[cIdx],
          { fill }
        )
      ),
    });
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    rows: [headerRow, ...bodyRows],
  });
}

export function buildHostingAndDatabaseGuideDocument(): Document {
  const today = new Date().toLocaleDateString('es-VE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const coverMetaTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    rows: [
      ['Institución', 'Universidad Politécnica Territorial de Mérida "Kléber Ramírez" (UPTM)'],
      ['Sistema', 'Repositorio Digital Institucional UPTM (v3.0.0 Cloud)'],
      ['Paquete de Referencia', 'repositorio_digital_uptm_codigo_fuente.zip'],
      ['Alcance del Documento', 'Instalación en Hosting Privado (VPS / cPanel Node.js / Estático) + Creación y Configuración de Base de Datos Firebase'],
      ['Tecnologías', 'React 19 + Vite + TypeScript + Express (Node.js 20+) + Firebase Firestore + Firebase Auth'],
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

  const tocTable = simpleTable(
    ['Cap.', 'Sección / Procedimiento', 'Objetivo Principal'],
    [9, 46, 45],
    [
      ['1', 'Preparación de repositorio_digital_uptm_codigo_fuente.zip', 'Requisitos previos y estructura del código fuente'],
      ['2', 'Creación del Proyecto y Credenciales en Firebase', 'Crear proyecto propio y actualizar firebase-applet-config.json'],
      ['3', 'Creación de la Base de Datos Cloud Firestore y Reglas', 'Crear Firestore, publicar firestore.rules y validar colecciones'],
      ['4', 'Configuración de Firebase Authentication y Administradores', 'Activar acceso Google, dominios autorizados y cuentas Admin'],
      ['5', 'Despliegue en Hosting Privado (Opción A: VPS / Node.js)', 'Instalación completa con Node.js 20, PM2, Nginx y SSL HTTPS'],
      ['6', 'Despliegue en Hosting Privado (Opción B: cPanel / Estático)', 'Publicación de dist/ con .htaccess para React Router SPA'],
      ['7', 'Migración y Carga Inicial de Datos en la Nueva BD', 'Transferir proyectos, carreras y usuarios con Respaldar/Restaurar BD'],
      ['8', 'Lista de Verificación y Solución de Problemas', 'Pruebas de puesta en marcha y errores comunes de despliegue'],
    ],
    INDIGO
  );

  return new Document({
    creator: 'Repositorio Digital UPTM Kléber Ramírez',
    title: 'Guía de Despliegue en Hosting Privado y Creación de Base de Datos Firebase — UPTM',
    description:
      'Manual técnico paso a paso para instalar repositorio_digital_uptm_codigo_fuente.zip en un hosting privado y configurar desde cero su base de datos Firebase Firestore y Authentication.',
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
                border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: INDIGO_BORDER } },
                spacing: { after: 80 },
                children: [
                  new TextRun({
                    text: 'Repositorio Digital UPTM  —  Guía de Despliegue en Hosting Privado y Base de Datos Firebase',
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
                    text: 'Guía Técnica de Instalación y Base de Datos   |   Página ',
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
          // COVER BANNER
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
                      bottom: { style: BorderStyle.SINGLE, size: 24, color: INDIGO },
                      left: { style: BorderStyle.NONE, size: 0, color: NAVY },
                      right: { style: BorderStyle.NONE, size: 0, color: NAVY },
                    },
                    children: [
                      pText('UNIVERSIDAD POLITÉCNICA TERRITORIAL DE MÉRIDA "KLÉBER RAMÍREZ"', {
                        bold: true,
                        size: 20,
                        color: 'C7D2FE',
                        align: AlignmentType.CENTER,
                        spaceAfter: 100,
                      }),
                      pText('GUÍA DE DESPLIEGUE EN HOSTING PRIVADO', {
                        bold: true,
                        size: 40,
                        color: 'FFFFFF',
                        align: AlignmentType.CENTER,
                        spaceAfter: 40,
                      }),
                      pText('Y CREACIÓN DE BASE DE DATOS FIREBASE', {
                        bold: true,
                        size: 32,
                        color: 'E0E7FF',
                        align: AlignmentType.CENTER,
                        spaceAfter: 90,
                      }),
                      pText(
                        'Procedimiento completo basado en el paquete repositorio_digital_uptm_codigo_fuente.zip',
                        {
                          italic: true,
                          size: 20,
                          color: 'C7D2FE',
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

          new Paragraph({ spacing: { before: 180, after: 70 } }),
          pText('Ficha Técnica del Documento', { bold: true, size: 22, color: NAVY, spaceAfter: 80 }),
          coverMetaTable,

          new Paragraph({ spacing: { before: 200, after: 70 } }),
          pText('Contenido de esta Guía', { bold: true, size: 22, color: INDIGO, spaceAfter: 80 }),
          tocTable,

          new Paragraph({ spacing: { before: 160, after: 40 } }),
          infoBox(
            'Antes de Comenzar: Dos Rutas Posibles para la Base de Datos',
            'Puedes conectar tu hosting privado a la base de datos Firebase que ya existe actualmente (manteniendo el archivo firebase-applet-config.json sin cambios y agregando tu dominio en Firebase Authentication) O crear una base de datos Firebase completamente nueva en tu propia cuenta siguiendo paso a paso los Capítulos 2, 3, 4 y 7 de este documento.',
            'emerald'
          ),

          // =================================================================
          // CAPÍTULO 1
          // =================================================================
          ...chapterHeading(
            '1',
            'Preparación de repositorio_digital_uptm_codigo_fuente.zip',
            'Requisitos previos del servidor, descompresión del paquete y reconocimiento de archivos clave.'
          ),

          sectionTitle('1.1 Requisitos Técnicos del Hosting Privado'),
          simpleTable(
            ['Componente', 'Mínimo Requerido', 'Recomendado para Producción'],
            [26, 34, 40],
            [
              ['Entorno Node.js', 'Node.js 20.x LTS + npm 10+', 'Node.js 20 o 22 LTS con gestor de procesos PM2'],
              ['Memoria RAM', '1 GB RAM', '2 GB RAM o superior (para compilar Vite sin cortes)'],
              ['Almacenamiento', '2 GB libres en disco', '10 GB SSD libres (código, dependencias y respaldos)'],
              ['Dominio y SSL', 'Dominio o subdominio propio', 'HTTPS obligatorio (Let\'s Encrypt) para Google Login'],
              ['Base de Datos', 'Cuenta gratuita Google Firebase (Plan Spark)', 'Cloud Firestore + Firebase Authentication habilitados'],
            ]
          ),

          sectionTitle('1.2 Descompresión y Archivos Clave del Paquete ZIP'),
          ...numberedSteps([
            'Descarga el archivo repositorio_digital_uptm_codigo_fuente.zip desde el módulo «Base de Datos Firebase» (botón «Código Fuente (.zip)») y guárdalo en tu equipo o súbelo a tu servidor.',
            'Descomprime el archivo ZIP. Se creará la carpeta principal repositorio_digital_uptm/ manteniendo todo el árbol de directorios ordenado.',
            'Identifica los archivos críticos que intervendrás durante la instalación y conexión a la base de datos:',
          ]),

          simpleTable(
            ['Archivo / Carpeta', 'Función en el Sistema'],
            [36, 64],
            [
              ['firebase-applet-config.json', 'Credenciales Web de conexión a Firebase (projectId, apiKey, authDomain, firestoreDatabaseId).'],
              ['src/firebase.ts', 'Inicializa Firebase App, Cloud Firestore (con long polling automático) y GoogleAuthProvider.'],
              ['firestore.rules', 'Reglas oficiales de seguridad y permisos por rol (público, viewer, editor y admin).'],
              ['firebase-blueprint.json', 'Documentación estructural de todas las colecciones y campos de Firestore.'],
              ['src/contexts/AuthContext.tsx', 'Control de inicio de sesión con Google y lista de correos administradores iniciales.'],
              ['src/services/firestoreService.ts', 'Todas las operaciones CRUD en Firestore, incluyendo subida de PDFs en bloques y respaldos JSON.'],
              ['server.ts', 'Servidor Express (puerto 3000) que sirve la app compilada (dist/) y endpoints auxiliares (/api/*).'],
              ['package.json y .env.example', 'Lista de dependencias npm, scripts de compilación y plantilla de variables de entorno.'],
              ['data/ y public/', 'Respaldos JSON de referencia, manuales Word (.docx) e imágenes estáticas del sistema.'],
            ]
          ),

          // =================================================================
          // CAPÍTULO 2
          // =================================================================
          ...chapterHeading(
            '2',
            'Creación del Proyecto y Credenciales en Firebase',
            'Cómo crear un proyecto propio en Google Firebase y enlazarlo con el código fuente descomprimido.'
          ),

          sectionTitle('2.1 Crear el Proyecto en Firebase Console'),
          ...numberedSteps([
            'Ingresa en https://console.firebase.google.com con la cuenta de Google institucional o administrativa que administrará la base de datos.',
            'Haz clic en «Agregar proyecto» (Add project), escribe un nombre identificable (por ejemplo: repositorio-digital-uptm) y pulsa «Continuar».',
            'Puedes desactivar Google Analytics si no lo necesitas y presionar «Crear proyecto». Espera unos segundos hasta ver «Tu proyecto nuevo está listo» y haz clic en «Continuar».',
          ]),

          sectionTitle('2.2 Registrar la Aplicación Web y Obtener las Credenciales'),
          ...numberedSteps([
            'En la pantalla principal del proyecto recién creado, haz clic en el icono circular de Web «</>» para registrar una nueva aplicación web.',
            'Asigna un sobrenombre (por ejemplo: Repositorio UPTM Web). No es obligatorio marcar Firebase Hosting si vas a usar tu propio hosting privado. Pulsa «Registrar app».',
            'Firebase te mostrará un objeto JavaScript llamado firebaseConfig con los campos apiKey, authDomain, projectId, storageBucket, messagingSenderId y appId. Copia esos valores.',
          ]),

          sectionTitle('2.3 Configurar firebase-applet-config.json en el Código Fuente'),
          pText(
            'Abre el archivo repositorio_digital_uptm/firebase-applet-config.json con un editor de texto (VS Code, nano, Notepad++) y reemplaza los valores con los de tu nuevo proyecto Firebase:',
            { spaceAfter: 80 }
          ),

          codeBlock('Archivo: repositorio_digital_uptm/firebase-applet-config.json', [
            '{',
            '  "projectId": "TU-PROJECT-ID-DE-FIREBASE",',
            '  "appId": "1:XXXXXXXXXXXX:web:XXXXXXXXXXXXXXXXXXXXXX",',
            '  "apiKey": "AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",',
            '  "authDomain": "TU-PROJECT-ID-DE-FIREBASE.firebaseapp.com",',
            '  "firestoreDatabaseId": "(default)",',
            '  "storageBucket": "TU-PROJECT-ID-DE-FIREBASE.firebasestorage.app",',
            '  "messagingSenderId": "XXXXXXXXXXXX",',
            '  "measurementId": "",',
            '  "oAuthClientId": "",',
            '  "recaptchaSiteKey": ""',
            '}',
          ]),

          new Paragraph({ spacing: { before: 100, after: 40 } }),
          infoBox(
            '¡Atención Crítica al Campo "firestoreDatabaseId"!',
            'En src/firebase.ts el sistema pasa firebaseConfig.firestoreDatabaseId al inicializar Firestore. Si creas la base de datos estándar por defecto en Firebase Console, DEBES colocar exactamente "(default)" en "firestoreDatabaseId". Si creaste una base de datos nombrada (ejemplo: uptm-db), coloca exactamente ese ID.',
            'amber'
          ),

          // =================================================================
          // CAPÍTULO 3
          // =================================================================
          ...chapterHeading(
            '3',
            'Creación de la Base de Datos Cloud Firestore y Reglas',
            'Creación física de la base de datos en Firebase, publicación de firestore.rules y estructura de colecciones.'
          ),

          sectionTitle('3.1 Crear la Base de Datos Cloud Firestore'),
          ...numberedSteps([
            'En el menú izquierdo de Firebase Console, entra en «Compilación» (Build) → «Firestore Database».',
            'Presiona el botón «Crear base de datos» (Create database).',
            'Mantén el ID de base de datos en «(default)» y selecciona una ubicación cercana a Venezuela/Latinoamérica (recomendado: us-east1 o us-east5). Haz clic en «Siguiente».',
            'Selecciona «Comenzar en modo de producción» (Start in production mode) y pulsa «Crear». Espera unos segundos a que se aprovisione la base de datos.',
          ]),

          sectionTitle('3.2 Actualizar el Correo del Administrador Principal antes de Publicar Reglas'),
          pText(
            'El sistema incluye un mecanismo de seguridad (isBootstrappedAdmin) que concede permisos de Administrador automáticamente al correo autorizado la primera vez que inicia sesión. Si deseas usar otro correo administrador además de galvisdouglas@gmail.com, actualízalo en DOS archivos:',
            { spaceAfter: 70 }
          ),
          ...bulletItems([
            'Archivo 1 — firestore.rules (líneas 36 a 40): agrega tu correo en la función isBootstrappedAdmin().',
            'Archivo 2 — src/contexts/AuthContext.tsx (líneas 7 a 10): agrega el mismo correo en BOOTSTRAPPED_ADMIN_EMAILS.',
          ]),

          codeBlock('Ejemplo en firestore.rules (función isBootstrappedAdmin)', [
            'function isBootstrappedAdmin() {',
            '  return isVerified() &&',
            '    (request.auth.token.email == \'galvisdouglas@gmail.com\' ||',
            '     request.auth.token.email == \'tu_correo_admin@gmail.com\');',
            '}',
          ]),

          sectionTitle('3.3 Publicar las Reglas de Seguridad (firestore.rules)'),
          ...numberedSteps([
            'Abre el archivo firestore.rules que está en la raíz de repositorio_digital_uptm/ y copia TODO su contenido (371 líneas).',
            'En Firebase Console → «Firestore Database», selecciona la pestaña superior «Reglas» (Rules).',
            'Borra el contenido de ejemplo que trae Firebase por defecto, pega todo el contenido de firestore.rules y presiona el botón azul «Publicar» (Publish).',
            'Alternativamente, si tienes Firebase CLI instalado en tu equipo, puedes desplegar las reglas desde consola con: firebase deploy --only firestore:rules.',
          ]),

          sectionTitle('3.4 Colecciones que Utiliza Automáticamente el Sistema'),
          pText(
            'Cloud Firestore es una base de datos NoSQL orientada a documentos: NO necesitas crear tablas vacías manualmente antes de arrancar. Al restaurar un respaldo o crear los primeros registros, el sistema creará automáticamente las siguientes 7 colecciones/subcolecciones validadas por firestore.rules:',
            { spaceAfter: 80 }
          ),

          simpleTable(
            ['Ruta en Firestore', 'Propósito', 'Lectura Pública', 'Escritura Permitida'],
            [28, 36, 16, 20],
            [
              ['/carreras', 'Catálogo de Carreras y PNF activos', 'Sí (sin login)', 'Admin y Editor'],
              ['/proyectos', 'Proyectos, tesis y TEG del repositorio', 'Sí (sin login)', 'Admin y Editor (propios)'],
              ['/archivos_pdf', 'Metadatos de archivos PDF completos en nube', 'Sí por ID', 'Admin y Editor'],
              ['/archivos_pdf/{id}/partes', 'Bloques Base64 de cada PDF completo', 'Sí por ID', 'Admin y Editor'],
              ['/users', 'Perfiles de usuario y rol asignado (RBAC)', 'No (privada)', 'Admin / Autocreación viewer'],
              ['/auditoria', 'Bitácora inmutable de accesos al sistema', 'No (privada)', 'Creación al iniciar sesión'],
              ['/autoridades', 'Autoridades institucionales (con cédula)', 'No (privada)', 'Solo Admin'],
            ]
          ),

          // =================================================================
          // CAPÍTULO 4
          // =================================================================
          ...chapterHeading(
            '4',
            'Configuración de Firebase Authentication y Dominios',
            'Habilitar el acceso con Google y autorizar el dominio de tu hosting privado para evitar bloqueos de login.'
          ),

          sectionTitle('4.1 Activar el Proveedor de Inicio de Sesión con Google'),
          ...numberedSteps([
            'En el menú izquierdo de Firebase Console, ingresa a «Compilación» (Build) → «Authentication» y haz clic en «Comenzar» (Get started).',
            'Abre la pestaña «Sign-in method» (Método de inicio de sesión) y haz clic en «Google».',
            'Activa el interruptor «Habilitar» (Enable), elige tu correo electrónico de soporte del proyecto y presiona «Guardar».',
          ]),

          sectionTitle('4.2 Autorizar el Dominio de tu Hosting Privado (Paso Obligatorio)'),
          ...numberedSteps([
            'Dentro de Firebase Console → «Authentication», abre la pestaña «Settings» (Configuración) y selecciona «Authorized domains» (Dominios autorizados).',
            'Haz clic en «Add domain» (Agregar dominio) y escribe el dominio exacto de tu hosting privado sin https:// ni barras (ejemplo: repositorio.uptm.edu.ve o repositoriouptm.com).',
            'Si también harás pruebas locales en tu computadora, verifica que localhost aparezca en la lista.',
          ]),

          new Paragraph({ spacing: { before: 90, after: 40 } }),
          infoBox(
            'Nota sobre Acceso Público sin Inicio de Sesión',
            'La pantalla principal (/) y la ficha de detalle de cada proyecto (/project/:id) consultan directamente las colecciones públicas (/proyectos, /carreras y /archivos_pdf). Por ello, cualquier visitante externo podrá entrar a tu dominio, buscar tesis y descargar resúmenes o PDFs completos SIN necesidad de iniciar sesión.',
            'emerald'
          ),

          // =================================================================
          // CAPÍTULO 5
          // =================================================================
          ...chapterHeading(
            '5',
            'Despliegue en Hosting Privado — Opción A (VPS Linux / Node.js)',
            'Instalación completa recomendada (Frontend React + Backend Express) con PM2, Nginx y certificado SSL.'
          ),

          pText(
            'Esta opción es la más completa porque ejecuta tanto la interfaz web compilada (dist/) como el servidor Express (server.ts), manteniendo 100% operativas todas las rutas /api/* (cifrado bcrypt de claves, respaldos auxiliares y generación de PDFs en servidor).',
            { spaceAfter: 80 }
          ),

          sectionTitle('5.1 Subir el Código, Instalar Dependencias y Compilar'),
          ...numberedSteps([
            'Conéctate a tu servidor VPS por SSH o sube la carpeta descomprimida repositorio_digital_uptm/ vía SFTP (por ejemplo en /var/www/repositorio_digital_uptm).',
            'Asegúrate de haber actualizado firebase-applet-config.json (Capítulo 2) y, si aplica, los correos admin en AuthContext.tsx (Capítulo 3).',
            'Crea el archivo .env en la raíz del proyecto a partir de .env.example configurando APP_URL con el dominio de tu hosting (y SMTP si usarás correos de recuperación).',
            'Ejecuta la instalación de paquetes y la compilación de producción:',
          ]),

          codeBlock('Comandos SSH en el servidor Linux (Ubuntu / Debian)', [
            'cd /var/www/repositorio_digital_uptm',
            'cp .env.example .env',
            'nano .env   # Ajustar APP_URL="https://tu-dominio.com"',
            '',
            '# Instalar dependencias y compilar frontend en dist/',
            'npm install',
            'npm run build',
          ]),

          sectionTitle('5.2 Mantener el Sistema Activo 24/7 con PM2'),
          pText(
            'Para evitar que el servidor se detenga al cerrar tu terminal SSH, usa el gestor de procesos PM2 en modo producción (NODE_ENV=production sirve automáticamente la carpeta dist/ en el puerto 3000):',
            { spaceAfter: 70 }
          ),

          codeBlock('Instalación y arranque con PM2', [
            'npm install -g pm2',
            'NODE_ENV=production pm2 start npm --name "repositorio-uptm" -- start',
            'pm2 save',
            'pm2 startup   # Ejecuta el comando que muestre PM2 para arranque automático',
            '',
            '# Verificar que responde correctamente en el puerto 3000:',
            'curl http://localhost:3000/api/health',
          ]),

          sectionTitle('5.3 Configurar Nginx como Proxy Inverso + SSL HTTPS'),
          pText(
            'Configura un bloque de servidor Nginx para dirigir tu dominio público hacia http://127.0.0.1:3000 y activa HTTPS gratuito con Certbot (Let\'s Encrypt):',
            { spaceAfter: 70 }
          ),

          codeBlock('Archivo: /etc/nginx/sites-available/repositorio-uptm', [
            'server {',
            '    listen 80;',
            '    server_name tu-dominio.com www.tu-dominio.com;',
            '    client_max_body_size 50M;',
            '',
            '    location / {',
            '        proxy_pass http://127.0.0.1:3000;',
            '        proxy_http_version 1.1;',
            '        proxy_set_header Upgrade $http_upgrade;',
            '        proxy_set_header Connection "upgrade";',
            '        proxy_set_header Host $host;',
            '        proxy_set_header X-Real-IP $remote_addr;',
            '        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;',
            '        proxy_set_header X-Forwarded-Proto $scheme;',
            '    }',
            '}',
          ]),

          new Paragraph({ spacing: { before: 80, after: 40 } }),
          codeBlock('Activar sitio en Nginx y emitir certificado SSL gratuito', [
            'sudo ln -s /etc/nginx/sites-available/repositorio-uptm /etc/nginx/sites-enabled/',
            'sudo nginx -t && sudo systemctl reload nginx',
            'sudo certbot --nginx -d tu-dominio.com -d www.tu-dominio.com',
          ]),

          sectionTitle('5.4 Si tu Hosting Privado Usa cPanel con "Setup Node.js App"'),
          ...bulletItems([
            'Sube y descomprime repositorio_digital_uptm/ en una carpeta fuera de public_html (ejemplo: /home/tu_usuario/repositorio_uptm).',
            'En cPanel abre «Setup Node.js App» → «Create Application», elige Node.js 20+, Application mode: Production, Application root: repositorio_uptm y Application startup file: server.ts (o script start).',
            'Agrega la variable de entorno NODE_ENV = production y ejecuta «Run NPM Install» y luego «npm run build» desde la terminal de cPanel antes de pulsar «Restart».',
          ]),

          // =================================================================
          // CAPÍTULO 6
          // =================================================================
          ...chapterHeading(
            '6',
            'Despliegue en Hosting Privado — Opción B (Hosting Estático / cPanel public_html)',
            'Cómo publicar solo el frontend compilado cuando tu hosting compartido únicamente ofrece Apache/HTML sin Node.js.'
          ),

          pText(
            'Dado que el Repositorio Digital UPTM lee y escribe directamente en Firebase Firestore y Firebase Auth desde el navegador, puedes alojarlo en cualquier hosting compartido tradicional (cPanel public_html, Hostinger, SiteGround, Vercel, Netlify o Firebase Hosting) compilando previamente la carpeta dist/ en tu computadora.',
            { spaceAfter: 80 }
          ),

          sectionTitle('6.1 Compilar en tu Computadora y Subir a public_html'),
          ...numberedSteps([
            'Descomprime repositorio_digital_uptm_codigo_fuente.zip en tu computadora y configura firebase-applet-config.json (Capítulo 2).',
            'Abre una terminal dentro de repositorio_digital_uptm/ y ejecuta: npm install y luego npm run build.',
            'Se generará la carpeta dist/ con los archivos HTML, JS, CSS, imágenes y manuales Word listos para producción.',
            'Sube TODO el contenido interno de la carpeta dist/ (index.html, assets/, manual_img/, etc.) directamente dentro de la carpeta public_html/ de tu hosting vía Administrador de Archivos o FTP (FileZilla).',
          ]),

          sectionTitle('6.2 Crear Archivo .htaccess para Evitar Error 404 en Rutas Internas'),
          pText(
            'Como la aplicación usa React Router (/admin, /admin/projects, /project/:id, /login), crea un archivo llamado .htaccess dentro de public_html/ con el siguiente contenido para redirigir todas las rutas a index.html:',
            { spaceAfter: 70 }
          ),

          codeBlock('Archivo: public_html/.htaccess (para servidores Apache / cPanel)', [
            '<IfModule mod_rewrite.c>',
            '  RewriteEngine On',
            '  RewriteBase /',
            '  RewriteRule ^index\\.html$ - [L]',
            '  RewriteCond %{REQUEST_FILENAME} !-f',
            '  RewriteCond %{REQUEST_FILENAME} !-d',
            '  RewriteRule . /index.html [L]',
            '</IfModule>',
          ]),

          new Paragraph({ spacing: { before: 90, after: 40 } }),
          infoBox(
            'Alcance del Hosting Estático sin Node.js',
            'En modo estático funcionan al 100%: el portal público sin login, el inicio de sesión con Google, los paneles Admin/Editor/Viewer, la creación/edición de proyectos con PDF en Firebase Firestore, los Reportes PDF, el Diccionario Word, los 3 Manuales de Usuario y Respaldar/Restaurar BD. Únicamente las rutas auxiliares de Express (/api/security/hash-password y /api/upload local) requieren Node.js (Opción A).',
            'indigo'
          ),

          // =================================================================
          // CAPÍTULO 7
          // =================================================================
          ...chapterHeading(
            '7',
            'Carga Inicial y Migración de Datos hacia la Nueva Base de Datos',
            'Cómo trasladar todos los proyectos, carreras, usuarios y autoridades a tu nueva instancia de Firebase en minutos.'
          ),

          sectionTitle('7.1 Método Recomendado: Respaldar BD y Restaurar BD (1 Clic)'),
          ...numberedSteps([
            'Antes de migrar, entra al panel de Administrador del sistema actual y haz clic en el botón azul «Respaldar BD» en el menú lateral izquierdo.',
            'Se descargará un archivo JSON completo (ejemplo: UPTM_Respaldo_Completo_2026-12-24.json) con todos tus proyectos, carreras, usuarios, autoridades y registros de auditoría.',
            'Ahora abre tu nuevo hosting privado en el navegador (https://tu-dominio.com), haz clic en «Acceso» e inicia sesión con tu cuenta de Google administradora (configurada en isBootstrappedAdmin).',
            'El sistema creará automáticamente tu perfil con rol ADMIN en la colección /users de tu nueva base de datos Firebase.',
            'En el menú lateral izquierdo del nuevo panel, haz clic en «Restaurar BD», selecciona el archivo JSON descargado en el paso 2 y presiona «Confirmar Restauración».',
            'El sistema importará automáticamente todas las carreras, proyectos, usuarios, autoridades y auditoría en tu nueva base de datos Cloud Firestore y mostrará el conteo exacto al finalizar.',
          ]),

          sectionTitle('7.2 Alternativa: Carga desde Archivos JSON Locales (carpeta data/)'),
          pText(
            'El archivo repositorio_digital_uptm_codigo_fuente.zip incluye la carpeta data/ con respaldos de referencia (carreras.json, proyectos.json y auditoria.json). Si no exportaste un respaldo previo, puedes crear las carreras iniciales desde el módulo «Carreras / PNF» y registrar tus primeros proyectos desde «Proyectos → + Nuevo».',
            { spaceAfter: 80 }
          ),

          infoBox(
            'Recomendación sobre los Archivos PDF Completos',
            'Los PDFs cargados directamente en Firebase se guardan en /archivos_pdf y /archivos_pdf/{id}/partes. Si los proyectos de tu respaldo apuntan a enlaces de Google Drive, seguirán funcionando de inmediato en el nuevo hosting. Si algún proyecto tenía PDF local antiguo, puedes subirlo en la nueva nube desde el botón verde «Proyecto Completo» en el panel Admin.',
            'emerald'
          ),

          // =================================================================
          // CAPÍTULO 8
          // =================================================================
          ...chapterHeading(
            '8',
            'Lista de Verificación Final y Solución de Problemas',
            'Pruebas recomendadas tras la puesta en producción y diagnóstico rápido de errores frecuentes.'
          ),

          sectionTitle('8.1 Checklist de Verificación en tu Hosting Privado'),
          ...numberedSteps([
            'Abre https://tu-dominio.com en una ventana de incógnito (sin iniciar sesión): verifica que cargue la portada, el buscador y los proyectos públicos.',
            'Haz clic en «Ver Detalles» de un proyecto y prueba descargar la «Ficha de Registro (Resumen)» en PDF.',
            'Recarga la página estando en /project/<id> (tecla F5) para confirmar que no salga error 404 (Nginx o .htaccess funcionando).',
            'Ingresa a /login y prueba el inicio de sesión con Google usando tu cuenta Administradora.',
            'Verifica en «Base de Datos Firebase» que aparezcan las 7 colecciones con sus conteos reales.',
            'Registra un proyecto de prueba con PDF completo y confirma que luego pueda descargarse sin errores.',
            'Prueba generar un reporte PDF en el módulo «Reportes» y descargar los manuales Word (.docx).',
            'Realiza una copia de seguridad final con «Respaldar BD» y guárdala en un lugar seguro.',
          ]),

          sectionTitle('8.2 Diagnóstico de Errores Frecuentes'),
          simpleTable(
            ['Síntoma / Error', 'Causa Probable', 'Solución Inmediata'],
            [28, 34, 38],
            [
              [
                'auth/unauthorized-domain al pulsar Iniciar Sesión con Google',
                'El dominio del hosting privado no está autorizado en Firebase Auth.',
                'Agrega tu dominio en Firebase Console → Authentication → Settings → Authorized domains.',
              ],
              [
                'Error 404 al recargar /admin o /project/:id',
                'Falta la regla SPA en Apache (.htaccess) o en Nginx.',
                'Verifica el archivo public_html/.htaccess (Cap. 6.2) o proxy_pass en Nginx (Cap. 5.3).',
              ],
              [
                'PERMISSION_DENIED al entrar como Admin o restaurar BD',
                'Las reglas firestore.rules no están publicadas o tu correo no está en isBootstrappedAdmin().',
                'Publica firestore.rules (Cap. 3.3) y verifica tu correo en isBootstrappedAdmin() y AuthContext.tsx.',
              ],
              [
                'La pantalla queda cargando o "client is offline" en Firestore',
                'firestoreDatabaseId en firebase-applet-config.json no coincide con la BD creada.',
                'Cambia "firestoreDatabaseId" a "(default)" (o al ID exacto de tu BD) y vuelve a ejecutar npm run build.',
              ],
              [
                'Google Login bloqueado o ventana emergente rechazada',
                'El sitio está cargando sobre HTTP sin certificado SSL.',
                'Instala certificado SSL HTTPS (Let\'s Encrypt / Certbot) y fuerza redirección a https://.',
              ],
            ]
          ),
        ],
      },
    ],
  });
}

export async function downloadHostingAndDatabaseGuideDocx(): Promise<void> {
  const doc = buildHostingAndDatabaseGuideDocument();
  const rawBlob = await Packer.toBlob(doc);
  const wordBlob = new Blob([rawBlob], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });

  const url = URL.createObjectURL(wordBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'guia_despliegue_hosting_y_bd_UPTM.docx';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
