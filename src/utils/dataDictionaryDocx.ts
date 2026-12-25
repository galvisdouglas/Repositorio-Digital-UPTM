import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  PageNumber,
  PageOrientation,
  Packer,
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

interface CollectionSpec {
  num: string;
  title: string;
  path: string;
  entity: string;
  desc: string;
  rules: string;
  fields: [string, string, string, string, string][];
}

const COLLECTIONS: CollectionSpec[] = [
  {
    num: '1',
    title: 'Carreras y PNF',
    path: '/carreras/{careerId}',
    entity: 'Career',
    desc: 'Catálogo académico de los Programas Nacionales de Formación (PNF) y carreras ofrecidas por la UPTM. Sirve como tabla maestra referenciada por proyectos y usuarios.',
    rules: 'Lectura: Pública (catálogo) | Creación y Edición: Editor y Administrador | Eliminación: Solo Administrador',
    fields: [
      ['careerId (PK)', 'string (Doc ID)', 'Sí', '1–128 caracteres; patrón ^[a-zA-Z0-9_\\-]+$', 'Identificador único del documento de la carrera o PNF.'],
      ['name', 'string', 'Sí', '1–200 caracteres', 'Nombre oficial de la carrera o Programa Nacional de Formación.'],
      ['description', 'string', 'No', 'Máximo 1.000 caracteres', 'Descripción breve o reseña del programa académico.'],
      ['active', 'boolean', 'Sí', 'true o false', 'Indica si la carrera está activa y visible en el repositorio.'],
      ['createdAt', 'timestamp', 'Sí', 'Inmutable; asignado por request.time', 'Fecha y hora del servidor en que se creó el registro.'],
      ['updatedAt', 'timestamp', 'Sí', 'Actualizado con request.time', 'Fecha y hora del servidor de la última modificación.'],
    ],
  },
  {
    num: '2',
    title: 'Proyectos, Tesis y TEG',
    path: '/proyectos/{projectId}',
    entity: 'Project',
    desc: 'Catálogo principal de proyectos socio-tecnológicos, tesis y Trabajos Especiales de Grado (TEG) registrados en el Repositorio Digital UPTM.',
    rules: 'Lectura: Pública (catálogo) | Creación: Editor y Administrador | Edición y Eliminación: Administrador o Editor propietario',
    fields: [
      ['projectId (PK)', 'string (Doc ID)', 'Sí', '1–128 caracteres; patrón ^[a-zA-Z0-9_\\-]+$', 'Identificador único del proyecto en Firestore.'],
      ['title', 'string', 'Sí', '1–500 caracteres', 'Título completo del trabajo de grado o proyecto.'],
      ['authors', 'array<string>', 'Sí', '1 a 20 elementos; cada nombre 1–200 caracteres', 'Lista de nombres completos de los autores del proyecto.'],
      ['year', 'integer', 'Sí', 'Rango válido: 1900 a 2100', 'Año de presentación, defensa o publicación del proyecto.'],
      ['careerId (FK)', 'string', 'Sí', '1–128 caracteres; debe existir en /carreras/{careerId}', 'Referencia a la carrera o PNF al que pertenece el proyecto.'],
      ['abstract', 'string', 'Sí', '1–10.000 caracteres', 'Resumen o abstract académico del trabajo de investigación.'],
      ['type', 'string (enum)', 'Sí', 'Valores permitidos: Proyecto, Tesis, TEG', 'Clasificación o modalidad del trabajo académico.'],
      ['academicLevel', 'string', 'Sí', '1–100 caracteres (ej. TSU, Ingeniería, Licenciatura)', 'Nivel académico alcanzado con el trabajo presentado.'],
      ['provenance', 'string', 'Sí', '1–200 caracteres', 'Sede, núcleo o extensión universitaria de procedencia.'],
      ['pdfUrl', 'string', 'No', 'Máximo 2.000 caracteres', 'Ruta local (/uploads/...), enlace externo (https://...) o referencia en la nube (firestore://archivos_pdf/...).'],
      ['uploadedBy (FK)', 'string', 'Sí', '1–128 caracteres; inmutable; igual a auth.uid al crear', 'UID del usuario autenticado que registró el proyecto.'],
      ['uploadedByName', 'string', 'Sí', '1–200 caracteres', 'Nombre visible del usuario que realizó la carga.'],
      ['createdAt', 'timestamp', 'Sí', 'Inmutable; asignado por request.time', 'Fecha y hora del servidor en que se registró el proyecto.'],
      ['updatedAt', 'timestamp', 'Sí', 'Actualizado con request.time', 'Fecha y hora del servidor de la última edición.'],
    ],
  },
  {
    num: '3',
    title: 'Usuarios y Roles (RBAC)',
    path: '/users/{userId}',
    entity: 'UserProfile',
    desc: 'Perfiles privados de los usuarios del sistema y control de acceso basado en roles (RBAC). Protegido contra lecturas masivas por contener datos personales (PII).',
    rules: 'Lectura individual: Propietario o Administrador | Listado: Solo Administrador | Cambio de rol y Eliminación: Solo Administrador',
    fields: [
      ['userId (PK)', 'string (Doc ID)', 'Sí', '1–128 caracteres; corresponde al UID de Firebase Auth', 'Identificador único del usuario.'],
      ['email (PII)', 'string (email)', 'Sí', '3–254 caracteres', 'Correo electrónico registrado del usuario.'],
      ['fullName', 'string', 'Sí', '1–200 caracteres', 'Nombre completo del usuario.'],
      ['role', 'string (enum)', 'Sí', 'Valores permitidos: admin, editor, viewer', 'Rol que determina los permisos dentro del sistema.'],
      ['provenance', 'string', 'No', 'Máximo 200 caracteres', 'Sede o extensión universitaria del usuario.'],
      ['careerId (FK)', 'string', 'No', 'Máximo 128 caracteres', 'Identificador de la carrera o PNF asociado al usuario.'],
      ['passwordHash', 'string', 'No', 'Máximo 200 caracteres; solo asignable por Administrador', 'Hash criptográfico bcrypt de la clave asignada (nunca en texto plano).'],
      ['createdAt', 'timestamp', 'Sí', 'Inmutable; asignado por request.time', 'Fecha y hora de creación del perfil.'],
      ['updatedAt', 'timestamp', 'Sí', 'Actualizado con request.time', 'Fecha y hora de la última actualización del perfil.'],
    ],
  },
  {
    num: '4',
    title: 'Auditoría de Accesos',
    path: '/auditoria/{logId}',
    entity: 'AuditLog',
    desc: 'Bitácora inmutable de eventos de inicio de sesión y acceso al sistema. No permite modificaciones posteriores para preservar la trazabilidad.',
    rules: 'Lectura: Propietario o Administrador | Creación: Usuario autenticado o Administrador | Edición: Prohibida (inmutable) | Eliminación: Solo Administrador',
    fields: [
      ['logId (PK)', 'string (Doc ID)', 'Sí', '1–128 caracteres; patrón ^[a-zA-Z0-9_\\-]+$', 'Identificador único del evento de auditoría.'],
      ['userId (FK)', 'string', 'Sí', '1–128 caracteres; patrón ^[a-zA-Z0-9_\\-]+$', 'UID del usuario que ingresó al sistema.'],
      ['fullName', 'string', 'Sí', '1–200 caracteres', 'Nombre completo del usuario en el momento del ingreso.'],
      ['email (PII)', 'string (email)', 'Sí', '3–254 caracteres', 'Correo electrónico del usuario al momento del acceso.'],
      ['role', 'string (enum)', 'Sí', 'Valores permitidos: admin, editor, viewer', 'Rol activo del usuario durante la sesión registrada.'],
      ['provenance', 'string', 'Sí', 'Máximo 200 caracteres', 'Sede o extensión del usuario al iniciar sesión.'],
      ['careerId', 'string', 'Sí', 'Máximo 128 caracteres', 'ID de la carrera asociada o valor N/A.'],
      ['timestamp', 'timestamp', 'Sí', 'Inmutable; igual a request.time', 'Marca de tiempo exacta del servidor cuando ocurrió el ingreso.'],
    ],
  },
  {
    num: '5',
    title: 'Autoridades Institucionales',
    path: '/autoridades/{authorityId}',
    entity: 'Authority',
    desc: 'Registro oficial de las autoridades universitarias gestionadas desde la Configuración del Sistema (Rector, Vicerrectores, Secretario, Directores, entre otros).',
    rules: 'Lectura, Creación, Edición y Eliminación: Exclusivo de Administrador',
    fields: [
      ['authorityId (PK)', 'string (Doc ID)', 'Sí', '1–128 caracteres; patrón ^[a-zA-Z0-9_\\-]+$', 'Identificador único del registro de autoridad.'],
      ['gradoAcademico', 'string', 'Sí', '1–100 caracteres', 'Grado o título académico de la autoridad (ej. Dr., MSc., Ing., Lcdo.).'],
      ['cedula (PII)', 'string', 'Sí', '3–30 caracteres (única a nivel de aplicación)', 'Número de cédula de identidad de la autoridad.'],
      ['nombres', 'string', 'Sí', '1–200 caracteres', 'Nombres y apellidos completos de la autoridad.'],
      ['cargo', 'string', 'Sí', '1–150 caracteres', 'Cargo institucional que desempeña en la universidad.'],
      ['createdAt', 'timestamp', 'Sí', 'Inmutable; asignado por request.time', 'Fecha y hora del servidor en que se registró la autoridad.'],
      ['updatedAt', 'timestamp', 'Sí', 'Actualizado con request.time', 'Fecha y hora del servidor de la última modificación.'],
    ],
  },
  {
    num: '6',
    title: 'Archivos PDF (Metadatos)',
    path: '/archivos_pdf/{fileId}',
    entity: 'PdfFile',
    desc: 'Metadatos de archivos PDF completos registrados en Firestore. Su contenido binario se almacena por bloques en la subcolección partes.',
    rules: 'Descarga individual (get): Pública por ID | Listado: Solo Administrador | Creación: Editor/Admin | Edición: Prohibida | Eliminación: Admin o propietario',
    fields: [
      ['fileId (PK)', 'string (Doc ID)', 'Sí', '1–128 caracteres; patrón ^[a-zA-Z0-9_\\-]+$', 'Identificador único del archivo referenciado en proyectos.pdfUrl.'],
      ['filename', 'string', 'Sí', '1–255 caracteres', 'Nombre original del archivo PDF.'],
      ['contentType', 'string (enum)', 'Sí', 'Valor exacto: application/pdf', 'Tipo MIME del documento.'],
      ['totalSize', 'integer', 'Sí', '1 a 26.214.400 bytes (máximo 25 MB)', 'Tamaño total en bytes del archivo PDF completo.'],
      ['totalChunks', 'integer', 'Sí', '1 a 150 bloques', 'Cantidad total de fragmentos en la subcolección partes.'],
      ['uploadedBy (FK)', 'string', 'Sí', '1–128 caracteres; igual a auth.uid al crear', 'UID del usuario que cargó el archivo PDF.'],
      ['createdAt', 'timestamp', 'Sí', 'Inmutable; igual a request.time', 'Fecha y hora del servidor en que se registró el archivo.'],
    ],
  },
  {
    num: '7',
    title: 'Bloques de Archivo PDF (Subcolección)',
    path: '/archivos_pdf/{fileId}/partes/{partId}',
    entity: 'PdfChunk',
    desc: 'Subcolección hija de /archivos_pdf/{fileId} que almacena cada fragmento codificado en Base64 para respetar el límite de 1 MB por documento de Firestore.',
    rules: 'Lectura: Pública si existe el padre | Creación: Editor/Admin propietario del padre | Edición: Prohibida | Eliminación: Admin o propietario',
    fields: [
      ['partId (PK)', 'string (Doc ID)', 'Sí', '1–128 caracteres (ej. p_0000, p_0001)', 'Identificador único del bloque dentro del archivo padre.'],
      ['index', 'integer', 'Sí', '0 a 149; estrictamente menor que totalChunks del padre', 'Orden secuencial utilizado para reconstruir el archivo PDF original.'],
      ['data', 'string (Base64)', 'Sí', '1 a 750.000 caracteres', 'Fragmento binario del documento PDF codificado en Base64.'],
      ['uploadedBy (FK)', 'string', 'Sí', '1–128 caracteres; debe coincidir con el padre y auth.uid', 'UID del usuario que cargó el fragmento.'],
      ['createdAt', 'timestamp', 'Sí', 'Inmutable; igual a request.time', 'Fecha y hora del servidor en que se guardó el bloque.'],
    ],
  },
];

const RELATIONS: [string, string, string, string, string][] = [
  ['/proyectos', 'careerId', '/carreras/{careerId}', 'N : 1', 'Estricta con exists() en reglas al crear y editar proyectos.'],
  ['/proyectos', 'uploadedBy', '/users/{userId}', 'N : 1', 'Validado contra request.auth.uid e inmutable tras creación.'],
  ['/proyectos', 'pdfUrl', '/archivos_pdf/{fileId}', '1 : 1 (opcional)', 'Enlace lógico mediante firestore://archivos_pdf/{fileId}/{archivo}.'],
  ['/archivos_pdf/{fileId}/partes', 'Ruta padre {fileId}', '/archivos_pdf/{fileId}', 'N : 1 (Subcolección)', 'Master Gate con exists() y get() verificando propietario y totalChunks.'],
  ['/users', 'careerId', '/carreras/{careerId}', 'N : 1 (opcional)', 'Referencia opcional al PNF o carrera asociada al usuario.'],
  ['/auditoria', 'userId', '/users/{userId}', 'N : 1', 'Validado contra request.auth.uid para usuarios no administradores.'],
];

const TABLE_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
  left: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
  right: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
  insideVertical: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
};

const CELL_MARGINS = { top: 90, bottom: 90, left: 120, right: 120 };

function createStyledTable(
  headers: string[],
  rows: string[][],
  columnWidths: number[],
  headerFill = '0F766E'
): Table {
  const headerRow = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: headers.map(
      (header, idx) =>
        new TableCell({
          width: { size: columnWidths[idx], type: WidthType.DXA },
          shading: { fill: headerFill, type: ShadingType.CLEAR, color: 'auto' },
          margins: CELL_MARGINS,
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              spacing: { before: 0, after: 0 },
              children: [
                new TextRun({
                  text: header,
                  bold: true,
                  size: 18,
                  color: 'FFFFFF',
                  font: 'Calibri',
                }),
              ],
            }),
          ],
        })
    ),
  });

  const dataRows = rows.map((row, rowIdx) => {
    const fill = rowIdx % 2 === 1 ? 'F8FAFC' : 'FFFFFF';
    return new TableRow({
      cantSplit: true,
      children: row.map((cellText, colIdx) => {
        const isFieldCol = colIdx === 0;
        const isTypeCol = colIdx === 1 && headers[1] === 'Tipo de Dato';
        const isReqCol = colIdx === 2 && headers[2] === 'Obligatorio';

        const color = isTypeCol
          ? '0369A1'
          : isReqCol
            ? cellText === 'Sí'
              ? '047857'
              : '64748B'
            : '0F172A';

        return new TableCell({
          width: { size: columnWidths[colIdx], type: WidthType.DXA },
          shading: { fill, type: ShadingType.CLEAR, color: 'auto' },
          margins: CELL_MARGINS,
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              alignment: isReqCol ? AlignmentType.CENTER : AlignmentType.LEFT,
              spacing: { before: 0, after: 0 },
              children: [
                new TextRun({
                  text: cellText,
                  bold: isFieldCol || isTypeCol || (isReqCol && cellText === 'Sí'),
                  size: 17,
                  color,
                  font: isFieldCol || isTypeCol ? 'Consolas' : 'Calibri',
                }),
              ],
            }),
          ],
        });
      }),
    });
  });

  return new Table({
    width: { size: columnWidths.reduce((a, b) => a + b, 0), type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    columnWidths,
    borders: TABLE_BORDERS,
    rows: [headerRow, ...dataRows],
  });
}

export function buildFirebaseDataDictionaryDocument(): Document {
  const children: (Paragraph | Table)[] = [];

  // Encabezado Institucional
  children.push(
    new Paragraph({
      spacing: { before: 0, after: 40 },
      children: [
        new TextRun({
          text: 'UNIVERSIDAD POLITÉCNICA TERRITORIAL DEL ESTADO MÉRIDA "KLÉBER RAMÍREZ"',
          bold: true,
          size: 20,
          color: '0F766E',
          font: 'Calibri',
        }),
      ],
    })
  );

  children.push(
    new Paragraph({
      spacing: { before: 0, after: 80 },
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 12, color: '0F766E', space: 4 },
      },
      children: [
        new TextRun({
          text: 'DICCIONARIO DE DATOS — BASE DE DATOS FIREBASE FIRESTORE',
          bold: true,
          size: 32,
          color: '0F172A',
          font: 'Calibri',
        }),
      ],
    })
  );

  children.push(
    new Paragraph({
      spacing: { before: 60, after: 160 },
      children: [
        new TextRun({
          text: 'Repositorio Digital de Trabajos de Grado y Proyectos UPTM. Especificación técnica completa de todas las tablas (colecciones y subcolecciones), campos, tipos de datos, obligatoriedad, reglas de validación, permisos y relaciones.',
          size: 20,
          color: '475569',
          font: 'Calibri',
        }),
      ],
    })
  );

  // Tabla de Metadatos
  children.push(
    createStyledTable(
      ['Motor de Base de Datos', 'Proyecto Firebase', 'ID de Base de Datos', 'Total de Tablas / Colecciones'],
      [
        [
          'Cloud Firestore (NoSQL Documental)',
          'gen-lang-client-0027990034',
          'ai-studio-0dc564fd-0895-4798-8130-aec90ab51202',
          '6 Colecciones raíz + 1 Subcolección (7)',
        ],
      ],
      [3456, 3456, 3456, 3456],
      '1E293B'
    )
  );

  children.push(new Paragraph({ spacing: { before: 0, after: 160 }, children: [] }));

  // Resumen General de Tablas
  children.push(
    new Paragraph({
      keepNext: true,
      spacing: { before: 80, after: 80 },
      children: [
        new TextRun({
          text: 'RESUMEN GENERAL DE TABLAS (COLECCIONES FIRESTORE)',
          bold: true,
          size: 24,
          color: '0F172A',
          font: 'Calibri',
        }),
      ],
    })
  );

  children.push(
    createStyledTable(
      ['#', 'Tabla', 'Ruta en Firestore', 'Entidad', 'Propósito'],
      COLLECTIONS.map((c) => [c.num, c.title, c.path, c.entity, c.desc]),
      [700, 2600, 3624, 1900, 5000],
      '0F766E'
    )
  );

  // Secciones de cada Colección
  const fieldColWidths = [2100, 1800, 1150, 3774, 5000];
  for (const col of COLLECTIONS) {
    children.push(
      new Paragraph({
        keepNext: true,
        spacing: { before: 240, after: 40 },
        border: {
          bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1', space: 4 },
        },
        children: [
          new TextRun({
            text: `${col.num}. ${col.title}   |   ${col.path}   (Entidad: ${col.entity})`,
            bold: true,
            size: 24,
            color: '0F766E',
            font: 'Calibri',
          }),
        ],
      })
    );

    children.push(
      new Paragraph({
        keepNext: true,
        spacing: { before: 40, after: 80 },
        children: [
          new TextRun({
            text: col.desc,
            size: 19,
            color: '475569',
            font: 'Calibri',
          }),
        ],
      })
    );

    children.push(
      createStyledTable(
        ['Campo', 'Tipo de Dato', 'Obligatorio', 'Restricciones y Validación', 'Descripción'],
        col.fields,
        fieldColWidths,
        '0F766E'
      )
    );

    children.push(
      new Paragraph({
        spacing: { before: 60, after: 140 },
        shading: { fill: 'F1F5F9', type: ShadingType.CLEAR, color: 'auto' },
        children: [
          new TextRun({
            text: `Permisos Firestore: ${col.rules}`,
            italics: true,
            size: 17,
            color: '334155',
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  // Relaciones e Integridad Referencial
  children.push(
    new Paragraph({
      keepNext: true,
      spacing: { before: 240, after: 80 },
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1', space: 4 },
      },
      children: [
        new TextRun({
          text: 'RELACIONES E INTEGRIDAD REFERENCIAL',
          bold: true,
          size: 24,
          color: '1D4ED8',
          font: 'Calibri',
        }),
      ],
    })
  );

  children.push(
    createStyledTable(
      ['Colección Origen', 'Campo Relacional', 'Colección Destino', 'Cardinalidad', 'Validación en Reglas Firestore'],
      RELATIONS,
      [2700, 2000, 2600, 1700, 4824],
      '1D4ED8'
    )
  );

  return new Document({
    title: 'Diccionario de Datos Firebase Firestore — Repositorio Digital UPTM',
    creator: 'Repositorio Digital UPTM Kléber Ramírez',
    description: 'Diccionario de datos completo de todas las colecciones y subcolecciones en Firebase Firestore.',
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 12240,
              height: 15840,
              orientation: PageOrientation.LANDSCAPE,
            },
            margin: {
              top: 1008,
              right: 1008,
              bottom: 1008,
              left: 1008,
              header: 500,
              footer: 500,
            },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: 'Diccionario de Datos Firebase Firestore — Repositorio Digital UPTM Kléber Ramírez',
                    size: 16,
                    color: '64748B',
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
                children: [
                  new TextRun({
                    text: 'Página ',
                    size: 16,
                    color: '64748B',
                    font: 'Calibri',
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    size: 16,
                    color: '64748B',
                    font: 'Calibri',
                  }),
                  new TextRun({
                    text: ' de ',
                    size: 16,
                    color: '64748B',
                    font: 'Calibri',
                  }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    size: 16,
                    color: '64748B',
                    font: 'Calibri',
                  }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });
}

export async function downloadFirebaseDataDictionaryDocx(): Promise<void> {
  const doc = buildFirebaseDataDictionaryDocument();
  const blob = await Packer.toBlob(doc);
  const typedBlob = new Blob([blob], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
  const url = window.URL.createObjectURL(typedBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'diccionario_de_datos_firebase.docx';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => window.URL.revokeObjectURL(url), 1500);
}
