# Repositorio Digital UPTM — Código Fuente y Conexión a Firebase

Este paquete comprimido contiene todos los códigos fuentes ordenados exactamente como están en el proyecto actual, junto con la configuración de conexión a Firebase Firestore, reglas de seguridad, esquema de colecciones, servidor backend y documentación de usuario.

---

## 1. Estructura de Carpetas y Archivos

```text
repositorio_digital_uptm/
├── firebase-applet-config.json      # Credenciales públicas Web SDK de conexión a Firebase y Firestore Database ID
├── firebase-blueprint.json          # Esquema y definición de colecciones de Firestore
├── firestore.rules                  # Reglas de seguridad y control de acceso por roles (admin / editor / viewer)
├── firestore.rules.test.ts          # Pruebas unitarias de las reglas de Firestore
├── security_spec.md                 # Especificación de seguridad del sistema
├── server.ts                        # Servidor Express (API de respaldo, PDFs, bcrypt y middleware Vite)
├── index.html                       # Punto de entrada HTML
├── package.json                     # Dependencias y scripts de ejecución
├── vite.config.ts                   # Configuración de Vite + React + Tailwind CSS
├── tsconfig.json                    # Configuración de TypeScript
├── .env.example                     # Variables de entorno de referencia
├── data/                            # Respaldos JSON locales de referencia (carreras, proyectos, auditoría)
├── public/                          # Imágenes de manuales y documentos Word (.docx) pregenerados
│   ├── diccionario_de_datos_firebase.docx
│   ├── manual_de_usuario_admin_UPTM.docx
│   ├── manual_de_usuario_editor_UPTM.docx
│   ├── manual_de_usuario_viewer_UPTM.docx
│   ├── manual_img/                  # Ilustraciones del manual Admin
│   ├── manual_editor_img/           # Ilustraciones del manual Editor
│   └── manual_viewer_img/           # Ilustraciones del manual Viewer
└── src/
    ├── firebase.ts                  # Inicialización de Firebase App, Cloud Firestore y Google Auth
    ├── App.tsx                      # Rutas públicas (/, /project/:id, /login) y protegidas (/admin/*)
    ├── main.tsx                     # Arranque de la aplicación React
    ├── types.ts                     # Tipos e interfaces TypeScript
    ├── index.css                    # Estilos globales con Tailwind CSS
    ├── components/                  # Navbar, AdminLayout (menús Admin/Editor/Viewer) y ErrorBoundary
    ├── contexts/                    # AuthContext (Firebase Auth + RBAC) y SettingsContext
    ├── services/                    # firestoreService.ts (CRUD completo de todas las colecciones y PDFs en bloques)
    ├── pages/                       # Home, ProjectDetails, Login, AdminDashboard, ViewerDashboard, AdminProjects,
    │                                # AdminCareers, AdminUsers, AdminReports, AdminDatabase, AdminLogs,
    │                                # AdminSettings, AdminBackup
    └── utils/                       # Generadores Word (.docx) de diccionario y manuales (Admin, Editor, Viewer)
```

---

## 2. Conexión y Acceso a la Base de Datos Firebase

El proyecto ya incluye los archivos listos para conectarse directamente a la instancia de Firebase Firestore y Firebase Authentication:

| Parámetro | Valor Configurado |
| :--- | :--- |
| **Archivo de configuración** | `firebase-applet-config.json` |
| **Inicialización SDK** | `src/firebase.ts` |
| **Servicios CRUD Firestore** | `src/services/firestoreService.ts` |
| **Reglas de Seguridad** | `firestore.rules` |
| **Firebase Project ID** | `gen-lang-client-0027990034` |
| **Firestore Database ID** | `ai-studio-0dc564fd-0895-4798-8130-aec90ab51202` |
| **Auth Domain** | `gen-lang-client-0027990034.firebaseapp.com` |
| **Storage Bucket** | `gen-lang-client-0027990034.firebasestorage.app` |

### Enlaces directos a la Consola de Firebase
- **Base de Datos Cloud Firestore (Colecciones y Documentos):**
  https://console.firebase.google.com/project/gen-lang-client-0027990034/firestore/databases/ai-studio-0dc564fd-0895-4798-8130-aec90ab51202/data
- **Reglas de Seguridad de Firestore:**
  https://console.firebase.google.com/project/gen-lang-client-0027990034/firestore/databases/ai-studio-0dc564fd-0895-4798-8130-aec90ab51202/rules
- **Autenticación (Usuarios y Dominios Autorizados):**
  https://console.firebase.google.com/project/gen-lang-client-0027990034/authentication/settings

### Colecciones en Firebase Firestore
1. `/proyectos` — Trabajos especiales de grado, tesis y proyectos académicos (lectura pública).
2. `/carreras` — Catálogo de Carreras y PNF activos (lectura pública).
3. `/archivos_pdf` y subcolección `/archivos_pdf/{fileId}/partes` — Almacenamiento permanente en bloques de PDFs completos (lectura pública por ID).
4. `/users` — Perfiles y roles de acceso (`admin`, `editor`, `viewer`).
5. `/auditoria` — Bitácora inmutable de accesos al sistema.
6. `/autoridades` — Registro de autoridades universitarias (solo `admin`).

> **Importante al publicar en un dominio externo (ej. Vercel, Netlify, Firebase Hosting o servidor propio):**
> Para que el inicio de sesión con Google funcione en tu nuevo dominio, entra en **Firebase Console → Authentication → Settings → Authorized domains** y agrega el dominio donde alojes la aplicación (por ejemplo `tu-sitio.vercel.app` o `localhost`).

---

## 3. Cómo Instalar y Ejecutar el Proyecto

Requisitos previos: **Node.js 20 o superior** y **npm**.

```bash
# 1. Entrar en la carpeta descomprimida
cd repositorio_digital_uptm

# 2. Instalar dependencias
npm install

# 3. Iniciar en modo desarrollo (servidor Express + Vite en http://localhost:3000)
npm run dev

# 4. Compilar para producción
npm run build
```

Para ejecutar en producción después de compilar:
```bash
NODE_ENV=production npm start
```
