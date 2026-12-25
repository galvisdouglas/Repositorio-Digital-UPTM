/**
 * Security Rules Specification Test Suite — Repositorio Digital UPTM
 * Verifies all "Dirty Dozen" attack payloads defined in security_spec.md
 * return PERMISSION_DENIED under firestore.rules.
 */

export interface MockAuth {
  uid: string;
  email: string;
  email_verified: boolean;
}

export interface RulesTestCase {
  id: number;
  name: string;
  collection: string;
  docId?: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: MockAuth | null;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcedBy: string;
}

export const DIRTY_DOZEN_TESTS: RulesTestCase[] = [
  {
    id: 1,
    name: 'Shadow Field Injection on Project Create',
    collection: 'proyectos',
    docId: 'proj-shadow',
    operation: 'create',
    auth: { uid: 'editor1', email: 'editor@uptm.edu.ve', email_verified: true },
    payload: {
      title: 'Proyecto Malicioso',
      authors: ['Autor Uno'],
      year: 2025,
      careerId: 'pnf-informatica',
      abstract: 'Resumen válido',
      type: 'Proyecto',
      academicLevel: 'TSU',
      provenance: 'Ejido',
      uploadedBy: 'editor1',
      uploadedByName: 'Editor',
      isApproved: true
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isValidProject -> data.keys().hasOnly(...)'
  },
  {
    id: 2,
    name: 'Self-Assigned Admin Role on User Profile Create',
    collection: 'users',
    docId: 'attackerUid',
    operation: 'create',
    auth: { uid: 'attackerUid', email: 'attacker@gmail.com', email_verified: true },
    payload: {
      email: 'attacker@gmail.com',
      fullName: 'Atacante',
      role: 'admin'
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'users.create -> incoming().role == "viewer" for non-admins'
  },
  {
    id: 3,
    name: 'Role Privilege Escalation on User Self-Update',
    collection: 'users',
    docId: 'viewerUid',
    operation: 'update',
    auth: { uid: 'viewerUid', email: 'viewer@gmail.com', email_verified: true },
    payload: {
      role: 'admin'
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'users.update -> incoming().role == existing().role && affectedKeys().hasOnly(...)'
  },
  {
    id: 4,
    name: 'Email Spoofing Attack (Unverified Admin Email)',
    collection: 'autoridades',
    docId: 'auth-spoof',
    operation: 'update',
    auth: { uid: 'spoofUid', email: 'galvisdouglas@gmail.com', email_verified: false },
    payload: {
      gradoAcademico: 'Dr.',
      cedula: 'V-00000000',
      nombres: 'Spoofed Authority',
      cargo: 'Rector'
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isVerified() -> request.auth.token.email_verified == true'
  },
  {
    id: 5,
    name: 'PII Blanket Read on Another User Profile',
    collection: 'users',
    docId: 'victimUid',
    operation: 'get',
    auth: { uid: 'viewerUid', email: 'viewer@gmail.com', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'users.get -> isOwner(userId) || isAdmin()'
  },
  {
    id: 6,
    name: 'PII Blanket List on /users by Non-Admin',
    collection: 'users',
    operation: 'list',
    auth: { uid: 'editor1', email: 'editor@uptm.edu.ve', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'users.list -> isAdmin()'
  },
  {
    id: 7,
    name: 'Orphaned Project Create (Non-Existent careerId)',
    collection: 'proyectos',
    docId: 'proj-orphan',
    operation: 'create',
    auth: { uid: 'editor1', email: 'editor@uptm.edu.ve', email_verified: true },
    payload: {
      title: 'Proyecto Huérfano',
      authors: ['Autor Uno'],
      year: 2025,
      careerId: 'carrera-inexistente',
      abstract: 'Resumen válido',
      type: 'Proyecto',
      academicLevel: 'TSU',
      provenance: 'Ejido',
      uploadedBy: 'editor1',
      uploadedByName: 'Editor'
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'proyectos.create -> exists(/databases/$(database)/documents/carreras/$(incoming().careerId))'
  },
  {
    id: 8,
    name: 'Identity Spoofing on Project Create (uploadedBy != auth.uid)',
    collection: 'proyectos',
    docId: 'proj-spoof',
    operation: 'create',
    auth: { uid: 'editor1', email: 'editor@uptm.edu.ve', email_verified: true },
    payload: {
      title: 'Proyecto Suplantado',
      authors: ['Autor Uno'],
      year: 2025,
      careerId: 'pnf-informatica',
      abstract: 'Resumen válido',
      type: 'Proyecto',
      academicLevel: 'TSU',
      provenance: 'Ejido',
      uploadedBy: 'someoneElseUid',
      uploadedByName: 'Otro'
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'proyectos.create -> incoming().uploadedBy == request.auth.uid'
  },
  {
    id: 9,
    name: 'ID Poisoning Attack (Invalid Characters in Document ID)',
    collection: 'proyectos',
    docId: 'bad$id..with spaces',
    operation: 'create',
    auth: { uid: 'adminUid', email: 'galvisdouglas@gmail.com', email_verified: true },
    payload: { title: 'Bad ID' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isValidId(projectId)'
  },
  {
    id: 10,
    name: 'Value Poisoning on Project Update (Non-string Element in Authors)',
    collection: 'proyectos',
    docId: 'umpzk1o8s',
    operation: 'update',
    auth: { uid: 'editor1', email: 'editor@uptm.edu.ve', email_verified: true },
    payload: {
      authors: [12345]
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isValidProject(incoming()) -> data.authors[0] is string'
  },
  {
    id: 11,
    name: 'Temporal Forgery (Backdated createdAt Timestamp)',
    collection: 'carreras',
    docId: 'pnf-fake-time',
    operation: 'create',
    auth: { uid: 'adminUid', email: 'galvisdouglas@gmail.com', email_verified: true },
    payload: {
      name: 'PNF Test',
      description: 'Desc',
      active: true,
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z'
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'carreras.create -> incoming().createdAt == request.time'
  },
  {
    id: 12,
    name: 'Audit Log Tampering (Attempting Update on Immutable Audit Log)',
    collection: 'auditoria',
    docId: 'log-1',
    operation: 'update',
    auth: { uid: 'adminUid', email: 'galvisdouglas@gmail.com', email_verified: true },
    payload: {
      role: 'viewer'
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'auditoria.update -> allow update: if false'
  }
];
