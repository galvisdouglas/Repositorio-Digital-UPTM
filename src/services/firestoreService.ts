import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  limit,
  serverTimestamp,
  writeBatch,
  Timestamp,
} from 'firebase/firestore';
import { db, auth, OperationType, handleFirestoreError } from '../firebase';
import {
  Project,
  Career,
  UserProfile,
  UserLog,
  Authority,
  ProjectType,
  AcademicLevel,
  UserRole,
} from '../types';

const MAX_PROJECTS = 500;
const MAX_CAREERS = 200;
const MAX_USERS = 200;
const MAX_LOGS = 200;
const MAX_AUTHORITIES = 200;

function toIsoString(val: unknown): string {
  if (!val) return '';
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'number' && !isNaN(val)) {
    const ms = val < 1e12 ? val * 1000 : val;
    const d = new Date(ms);
    return isNaN(d.getTime()) ? '' : d.toISOString();
  }
  if (typeof val === 'object' && val !== null) {
    if ('toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
      return (val as { toDate: () => Date }).toDate().toISOString();
    }
    const obj = val as { seconds?: number; _seconds?: number; nanoseconds?: number; _nanoseconds?: number };
    const secs = typeof obj.seconds === 'number' ? obj.seconds : typeof obj._seconds === 'number' ? obj._seconds : null;
    if (secs !== null) {
      const nanos = typeof obj.nanoseconds === 'number' ? obj.nanoseconds : typeof obj._nanoseconds === 'number' ? obj._nanoseconds : 0;
      const d = new Date(secs * 1000 + Math.floor(nanos / 1e6));
      return isNaN(d.getTime()) ? '' : d.toISOString();
    }
  }
  return String(val);
}

function sanitizeId(raw: string, fallbackPrefix = 'doc'): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 120);
  return cleaned || `${fallbackPrefix}-${Date.now()}`;
}

function clampString(val: unknown, maxLen: number, fallback = ''): string {
  const str = typeof val === 'string' ? val.trim() : val != null ? String(val).trim() : '';
  const result = str || fallback;
  return result.slice(0, maxLen);
}

function normalizeRole(role: unknown): UserRole {
  if (role === UserRole.ADMIN || role === 'admin') return UserRole.ADMIN;
  if (role === UserRole.EDITOR || role === 'editor') return UserRole.EDITOR;
  return UserRole.VIEWER;
}

function normalizeProjectType(type: unknown): ProjectType {
  if (type === ProjectType.TESIS || type === 'Tesis') return ProjectType.TESIS;
  if (type === ProjectType.TEG || type === 'TEG') return ProjectType.TEG;
  return ProjectType.PROYECTO;
}

function normalizeAuthors(authors: unknown): string[] {
  let list: string[] = [];
  if (Array.isArray(authors)) {
    list = authors
      .map((a) => clampString(a, 200))
      .filter((a) => a.length > 0);
  } else if (typeof authors === 'string') {
    list = authors
      .split(',')
      .map((a) => clampString(a, 200))
      .filter((a) => a.length > 0);
  }
  if (list.length === 0) {
    list = ['Autor no especificado'];
  }
  return list.slice(0, 20);
}

export const careerService = {
  async getAll(): Promise<Career[]> {
    const path = 'carreras';
    try {
      const q = query(collection(db, path), limit(MAX_CAREERS));
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          description: String(data.description || ''),
          active: Boolean(data.active ?? true),
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async add(career: Omit<Career, 'id'>): Promise<Career> {
    const path = 'carreras';
    try {
      const payload = {
        name: clampString(career.name, 200, 'Carrera sin nombre'),
        description: clampString(career.description, 1000, ''),
        active: Boolean(career.active ?? true),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      const docRef = await addDoc(collection(db, path), payload);
      return {
        id: docRef.id,
        name: payload.name,
        description: payload.description,
        active: payload.active,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async update(id: string, career: Partial<Career>): Promise<void> {
    const path = `carreras/${id}`;
    try {
      const payload: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (career.name !== undefined) payload.name = clampString(career.name, 200, 'Carrera sin nombre');
      if (career.description !== undefined) payload.description = clampString(career.description, 1000, '');
      if (career.active !== undefined) payload.active = Boolean(career.active);

      await updateDoc(doc(db, 'carreras', id), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async delete(id: string): Promise<void> {
    const path = `carreras/${id}`;
    try {
      await deleteDoc(doc(db, 'carreras', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async removeDuplicates(): Promise<{
    removedCareers: number;
    uniqueCareers: number;
    remappedProjects: number;
    remappedUsers: number;
  }> {
    try {
      const [allCareers, allProjects, allUsers] = await Promise.all([
        careerService.getAll(),
        projectService.getAll(),
        userService.getAll().catch(() => [] as UserProfile[]),
      ]);

      const referencedCounts = new Map<string, number>();
      for (const p of allProjects) {
        if (p.careerId) {
          referencedCounts.set(p.careerId, (referencedCounts.get(p.careerId) || 0) + 10);
        }
      }
      for (const u of allUsers) {
        if (u.careerId) {
          referencedCounts.set(u.careerId, (referencedCounts.get(u.careerId) || 0) + 1);
        }
      }

      const groups = new Map<string, Career[]>();
      for (const c of allCareers) {
        const key = c.name.trim().toLowerCase();
        if (!key) continue;
        const list = groups.get(key) || [];
        list.push(c);
        groups.set(key, list);
      }

      const duplicateToCanonical = new Map<string, string>();
      const idsToDelete: string[] = [];

      for (const [, group] of groups.entries()) {
        if (group.length <= 1) continue;
        const sorted = [...group].sort((a, b) => {
          const refDiff = (referencedCounts.get(b.id) || 0) - (referencedCounts.get(a.id) || 0);
          if (refDiff !== 0) return refDiff;
          return a.id.localeCompare(b.id);
        });
        const canonical = sorted[0];
        for (const dup of sorted.slice(1)) {
          duplicateToCanonical.set(dup.id, canonical.id);
          idsToDelete.push(dup.id);
        }
      }

      let remappedProjects = 0;
      for (const p of allProjects) {
        const canonicalId = duplicateToCanonical.get(p.careerId);
        if (canonicalId && canonicalId !== p.careerId) {
          await projectService.update(p.id, { careerId: canonicalId });
          remappedProjects++;
        }
      }

      let remappedUsers = 0;
      for (const u of allUsers) {
        const canonicalId = u.careerId ? duplicateToCanonical.get(u.careerId) : undefined;
        if (canonicalId && canonicalId !== u.careerId) {
          await userService.update(u.id, { careerId: canonicalId });
          remappedUsers++;
        }
      }

      if (idsToDelete.length > 0) {
        const chunkSize = 400;
        for (let i = 0; i < idsToDelete.length; i += chunkSize) {
          const batch = writeBatch(db);
          for (const dupId of idsToDelete.slice(i, i + chunkSize)) {
            batch.delete(doc(db, 'carreras', dupId));
          }
          await batch.commit();
        }
      }

      return {
        removedCareers: idsToDelete.length,
        uniqueCareers: groups.size,
        remappedProjects,
        remappedUsers,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'carreras');
    }
  },
};

export const projectService = {
  async getAll(filters?: { year?: number; careerId?: string }): Promise<Project[]> {
    const path = 'proyectos';
    try {
      const q = query(collection(db, path), limit(MAX_PROJECTS));
      const snap = await getDocs(q);
      let projects: Project[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          authors: Array.isArray(data.authors) ? data.authors.map(String) : [],
          year: Number(data.year) || new Date().getFullYear(),
          careerId: String(data.careerId || ''),
          abstract: String(data.abstract || ''),
          pdfUrl: data.pdfUrl ? String(data.pdfUrl) : '',
          type: normalizeProjectType(data.type),
          academicLevel: (data.academicLevel as AcademicLevel) || AcademicLevel.TSU,
          provenance: String(data.provenance || ''),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
          uploadedBy: String(data.uploadedBy || ''),
          uploadedByName: String(data.uploadedByName || 'Sistema'),
        };
      });

      if (filters?.year) {
        projects = projects.filter((p) => p.year === filters.year);
      }
      if (filters?.careerId) {
        projects = projects.filter((p) => p.careerId === filters.careerId);
      }

      return projects.sort((a, b) => (b.year || 0) - (a.year || 0));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async getById(id: string): Promise<Project | null> {
    const path = `proyectos/${id}`;
    try {
      const snap = await getDoc(doc(db, 'proyectos', id));
      if (!snap.exists()) return null;
      const data = snap.data();
      return {
        id: snap.id,
        title: String(data.title || ''),
        authors: Array.isArray(data.authors) ? data.authors.map(String) : [],
        year: Number(data.year) || new Date().getFullYear(),
        careerId: String(data.careerId || ''),
        abstract: String(data.abstract || ''),
        pdfUrl: data.pdfUrl ? String(data.pdfUrl) : '',
        type: normalizeProjectType(data.type),
        academicLevel: (data.academicLevel as AcademicLevel) || AcademicLevel.TSU,
        provenance: String(data.provenance || ''),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
        uploadedBy: String(data.uploadedBy || ''),
        uploadedByName: String(data.uploadedByName || 'Sistema'),
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async add(
    project: Omit<Project, 'id' | 'createdAt' | 'updatedAt' | 'uploadedBy' | 'uploadedByName'> & {
      uploadedBy: string;
      uploadedByName: string;
    }
  ): Promise<{ id: string }> {
    const path = 'proyectos';
    try {
      const uid = auth.currentUser?.uid || project.uploadedBy;
      const yearNum = Math.min(2100, Math.max(1900, Math.trunc(Number(project.year) || new Date().getFullYear())));
      const payload: Record<string, unknown> = {
        title: clampString(project.title, 500, 'Proyecto sin título'),
        authors: normalizeAuthors(project.authors),
        year: yearNum,
        careerId: sanitizeId(project.careerId),
        abstract: clampString(project.abstract, 10000, 'Sin resumen'),
        type: normalizeProjectType(project.type),
        academicLevel: clampString(project.academicLevel, 100, AcademicLevel.TSU),
        provenance: clampString(project.provenance, 200, 'Ejido: Municipio Campo Elías (Sede Central)'),
        uploadedBy: sanitizeId(uid),
        uploadedByName: clampString(
          project.uploadedByName || auth.currentUser?.displayName || auth.currentUser?.email,
          200,
          'Administrador'
        ),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (project.pdfUrl && String(project.pdfUrl).trim()) {
        payload.pdfUrl = clampString(project.pdfUrl, 2000);
      }

      const docRef = await addDoc(collection(db, path), payload);
      return { id: docRef.id };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async update(id: string, project: Partial<Project>): Promise<void> {
    const path = `proyectos/${id}`;
    try {
      const payload: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (project.title !== undefined) payload.title = clampString(project.title, 500, 'Proyecto sin título');
      if (project.authors !== undefined) payload.authors = normalizeAuthors(project.authors);
      if (project.year !== undefined) {
        payload.year = Math.min(2100, Math.max(1900, Math.trunc(Number(project.year) || new Date().getFullYear())));
      }
      if (project.careerId !== undefined) payload.careerId = sanitizeId(project.careerId);
      if (project.abstract !== undefined) payload.abstract = clampString(project.abstract, 10000, 'Sin resumen');
      if (project.type !== undefined) payload.type = normalizeProjectType(project.type);
      if (project.academicLevel !== undefined) payload.academicLevel = clampString(project.academicLevel, 100, AcademicLevel.TSU);
      if (project.provenance !== undefined) payload.provenance = clampString(project.provenance, 200, 'Ejido');
      if (project.pdfUrl !== undefined) payload.pdfUrl = clampString(project.pdfUrl, 2000, '');

      await updateDoc(doc(db, 'proyectos', id), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async delete(id: string): Promise<void> {
    const path = `proyectos/${id}`;
    try {
      await deleteDoc(doc(db, 'proyectos', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },
};

async function hashPasswordOnServer(rawPassword: string): Promise<string> {
  const res = await fetch('/api/security/hash-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ password: rawPassword }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.passwordHash) {
    throw new Error(data.error || 'No se pudo cifrar la clave en el servidor.');
  }
  return clampString(data.passwordHash, 200);
}

export const userService = {
  async getById(uid: string): Promise<UserProfile | null> {
    const path = `users/${uid}`;
    try {
      const snap = await getDoc(doc(db, 'users', uid));
      if (!snap.exists()) return null;
      const data = snap.data();
      return {
        id: snap.id,
        email: String(data.email || ''),
        fullName: String(data.fullName || ''),
        role: normalizeRole(data.role),
        provenance: data.provenance ? String(data.provenance) : '',
        careerId: data.careerId ? String(data.careerId) : '',
        passwordHash: data.passwordHash ? String(data.passwordHash) : undefined,
        createdAt: toIsoString(data.createdAt),
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async createWithUid(
    uid: string,
    user: Omit<UserProfile, 'id' | 'createdAt' | 'password'>
  ): Promise<UserProfile> {
    const path = `users/${uid}`;
    try {
      const payload = {
        email: clampString(user.email, 254),
        fullName: clampString(user.fullName || user.email, 200, 'Usuario UPTM'),
        role: normalizeRole(user.role),
        provenance: clampString(user.provenance, 200, ''),
        careerId: clampString(user.careerId, 128, ''),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'users', uid), payload);
      return {
        id: uid,
        email: payload.email,
        fullName: payload.fullName,
        role: payload.role,
        provenance: payload.provenance,
        careerId: payload.careerId,
        createdAt: new Date().toISOString(),
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async getAll(): Promise<UserProfile[]> {
    if (!auth.currentUser) return [];
    const path = 'users';
    try {
      const q = query(collection(db, path), limit(MAX_USERS));
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          email: String(data.email || ''),
          fullName: String(data.fullName || ''),
          role: normalizeRole(data.role),
          provenance: data.provenance ? String(data.provenance) : '',
          careerId: data.careerId ? String(data.careerId) : '',
          passwordHash: data.passwordHash ? String(data.passwordHash) : undefined,
          createdAt: toIsoString(data.createdAt),
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async add(user: Omit<UserProfile, 'id' | 'createdAt'> & { password?: string }): Promise<UserProfile> {
    const path = 'users';
    let passwordHash: string | undefined;
    if (user.password && user.password.trim().length > 0) {
      passwordHash = await hashPasswordOnServer(user.password);
    }

    try {
      const payload: Record<string, unknown> = {
        email: clampString(user.email, 254),
        fullName: clampString(user.fullName || user.email, 200, 'Usuario UPTM'),
        role: normalizeRole(user.role),
        provenance: clampString(user.provenance, 200, ''),
        careerId: clampString(user.careerId, 128, ''),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (passwordHash) {
        payload.passwordHash = passwordHash;
      }

      const docRef = await addDoc(collection(db, path), payload);
      return {
        id: docRef.id,
        email: String(payload.email),
        fullName: String(payload.fullName),
        role: payload.role as UserRole,
        provenance: String(payload.provenance),
        careerId: String(payload.careerId),
        passwordHash,
        createdAt: new Date().toISOString(),
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async update(id: string, user: Partial<UserProfile> & { password?: string }): Promise<void> {
    const path = `users/${id}`;
    let passwordHash: string | undefined;
    if (user.password && user.password.trim().length > 0) {
      passwordHash = await hashPasswordOnServer(user.password);
    }

    try {
      const ref = doc(db, 'users', id);
      const existingSnap = await getDoc(ref);
      const allowedKeys = new Set([
        'email',
        'fullName',
        'role',
        'provenance',
        'careerId',
        'passwordHash',
        'createdAt',
        'updatedAt',
      ]);

      const existingData = existingSnap.exists() ? existingSnap.data() : null;
      const isCleanExisting =
        existingData !== null &&
        Object.keys(existingData).every((k) => allowedKeys.has(k)) &&
        existingData.createdAt instanceof Timestamp &&
        typeof existingData.email === 'string' &&
        existingData.email.trim().length >= 3 &&
        typeof existingData.fullName === 'string' &&
        existingData.fullName.trim().length >= 1 &&
        (existingData.role === 'admin' || existingData.role === 'editor' || existingData.role === 'viewer') &&
        (existingData.provenance === undefined || typeof existingData.provenance === 'string') &&
        (existingData.careerId === undefined || typeof existingData.careerId === 'string') &&
        (existingData.passwordHash === undefined || typeof existingData.passwordHash === 'string');

      if (isCleanExisting) {
        const payload: Record<string, unknown> = {
          updatedAt: serverTimestamp(),
        };
        if (user.email !== undefined) payload.email = clampString(user.email, 254);
        if (user.fullName !== undefined) payload.fullName = clampString(user.fullName, 200, 'Usuario UPTM');
        if (user.role !== undefined) payload.role = normalizeRole(user.role);
        if (user.provenance !== undefined) payload.provenance = clampString(user.provenance, 200, '');
        if (user.careerId !== undefined) payload.careerId = clampString(user.careerId, 128, '');
        if (passwordHash) payload.passwordHash = passwordHash;

        await updateDoc(ref, payload);
      } else {
        const normalizedPayload: Record<string, unknown> = {
          email: clampString(
            user.email !== undefined ? user.email : existingData?.email,
            254,
            'usuario@uptm.edu.ve'
          ),
          fullName: clampString(
            user.fullName !== undefined ? user.fullName : existingData?.fullName,
            200,
            'Usuario UPTM'
          ),
          role: normalizeRole(user.role !== undefined ? user.role : existingData?.role),
          provenance: clampString(
            user.provenance !== undefined ? user.provenance : existingData?.provenance,
            200,
            ''
          ),
          careerId: clampString(
            user.careerId !== undefined ? user.careerId : existingData?.careerId,
            128,
            ''
          ),
          createdAt:
            existingData?.createdAt instanceof Timestamp
              ? existingData.createdAt
              : serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        const preservedHash =
          passwordHash ||
          (typeof existingData?.passwordHash === 'string' && existingData.passwordHash.trim()
            ? clampString(existingData.passwordHash, 200)
            : undefined);
        if (preservedHash) {
          normalizedPayload.passwordHash = preservedHash;
        }

        await setDoc(ref, normalizedPayload);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async delete(id: string): Promise<void> {
    const path = `users/${id}`;
    try {
      await deleteDoc(doc(db, 'users', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },
};

export const logService = {
  async getAll(): Promise<UserLog[]> {
    if (!auth.currentUser) return [];
    const path = 'auditoria';
    try {
      const q = query(collection(db, path), limit(MAX_LOGS));
      const snap = await getDocs(q);
      const logs: UserLog[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: String(data.userId || ''),
          fullName: String(data.fullName || ''),
          email: String(data.email || ''),
          role: normalizeRole(data.role),
          provenance: String(data.provenance || 'N/A'),
          careerId: String(data.careerId || 'N/A'),
          timestamp: toIsoString(data.timestamp),
        };
      });
      return logs.sort(
        (a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime()
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async add(log: Omit<UserLog, 'id' | 'timestamp'>): Promise<void> {
    if (!auth.currentUser) return;
    const path = 'auditoria';
    try {
      const payload = {
        userId: sanitizeId(log.userId || auth.currentUser.uid),
        fullName: clampString(log.fullName || auth.currentUser.displayName || auth.currentUser.email, 200, 'Usuario'),
        email: clampString(log.email || auth.currentUser.email, 254),
        role: normalizeRole(log.role),
        provenance: clampString(log.provenance, 200, 'N/A'),
        careerId: clampString(log.careerId, 128, 'N/A'),
        timestamp: serverTimestamp(),
      };
      await addDoc(collection(db, path), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },
};

export const authorityService = {
  async getAll(): Promise<Authority[]> {
    if (!auth.currentUser) return [];
    const path = 'autoridades';
    try {
      const q = query(collection(db, path), limit(MAX_AUTHORITIES));
      const snap = await getDocs(q);
      const list: Authority[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          gradoAcademico: String(data.gradoAcademico || ''),
          cedula: String(data.cedula || ''),
          nombres: String(data.nombres || ''),
          cargo: String(data.cargo || ''),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        };
      });
      return list.sort((a, b) => a.nombres.localeCompare(b.nombres, 'es'));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async add(authority: Omit<Authority, 'id' | 'createdAt' | 'updatedAt'>): Promise<Authority> {
    const path = 'autoridades';
    try {
      const payload = {
        gradoAcademico: clampString(authority.gradoAcademico, 100),
        cedula: clampString(authority.cedula, 30),
        nombres: clampString(authority.nombres, 200),
        cargo: clampString(authority.cargo, 150),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      const docRef = await addDoc(collection(db, path), payload);
      return {
        id: docRef.id,
        gradoAcademico: payload.gradoAcademico,
        cedula: payload.cedula,
        nombres: payload.nombres,
        cargo: payload.cargo,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async update(
    id: string,
    authority: Partial<Omit<Authority, 'id' | 'createdAt' | 'updatedAt'>>
  ): Promise<void> {
    const path = `autoridades/${id}`;
    try {
      const payload: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (authority.gradoAcademico !== undefined) {
        payload.gradoAcademico = clampString(authority.gradoAcademico, 100);
      }
      if (authority.cedula !== undefined) {
        payload.cedula = clampString(authority.cedula, 30);
      }
      if (authority.nombres !== undefined) {
        payload.nombres = clampString(authority.nombres, 200);
      }
      if (authority.cargo !== undefined) {
        payload.cargo = clampString(authority.cargo, 150);
      }
      await updateDoc(doc(db, 'autoridades', id), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async delete(id: string): Promise<void> {
    const path = `autoridades/${id}`;
    try {
      await deleteDoc(doc(db, 'autoridades', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },
};

export interface LocalJsonSnapshot {
  carreras: Array<Record<string, unknown>>;
  proyectos: Array<Record<string, unknown>>;
  auditoria: Array<Record<string, unknown>>;
}

export interface MigrationReport {
  careersImported: number;
  careersSkipped: number;
  projectsImported: number;
  projectsSkipped: number;
  usersImported: number;
  usersSkipped: number;
  logsImported: number;
  authoritiesImported: number;
  authoritiesSkipped: number;
}

export interface FullBackupPayload {
  backupVersion: string;
  exportedAt: string;
  source: string;
  counts: {
    carreras: number;
    proyectos: number;
    users: number;
    auditoria: number;
    autoridades: number;
  };
  carreras: Career[];
  proyectos: Project[];
  users: UserProfile[];
  auditoria: UserLog[];
  autoridades: Authority[];
}

export const migrationService = {
  async fetchLocalJson(): Promise<LocalJsonSnapshot> {
    const res = await fetch('/api/migration/local-json', { credentials: 'include' });
    if (!res.ok) {
      throw new Error('No se pudieron leer los archivos JSON internos del servidor.');
    }
    return await res.json();
  },

  async exportFullBackup(): Promise<FullBackupPayload> {
    if (!auth.currentUser) {
      throw new Error('Debes iniciar sesión como administrador para generar un respaldo completo.');
    }

    try {
      const [careersSnap, projectsSnap, usersSnap, logsSnap, authoritiesSnap] = await Promise.all([
        getDocs(collection(db, 'carreras')),
        getDocs(collection(db, 'proyectos')),
        getDocs(collection(db, 'users')),
        getDocs(collection(db, 'auditoria')),
        getDocs(collection(db, 'autoridades')),
      ]);

      const carreras: Career[] = careersSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          description: String(data.description || ''),
          active: Boolean(data.active ?? true),
        };
      });

      const proyectos: Project[] = projectsSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          authors: Array.isArray(data.authors) ? data.authors.map(String) : [],
          year: Number(data.year) || new Date().getFullYear(),
          careerId: String(data.careerId || ''),
          abstract: String(data.abstract || ''),
          pdfUrl: data.pdfUrl ? String(data.pdfUrl) : '',
          type: normalizeProjectType(data.type),
          academicLevel: (data.academicLevel as AcademicLevel) || AcademicLevel.TSU,
          provenance: String(data.provenance || ''),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
          uploadedBy: String(data.uploadedBy || ''),
          uploadedByName: String(data.uploadedByName || 'Sistema'),
        };
      });

      const users: UserProfile[] = usersSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          email: String(data.email || ''),
          fullName: String(data.fullName || ''),
          role: normalizeRole(data.role),
          provenance: data.provenance ? String(data.provenance) : '',
          careerId: data.careerId ? String(data.careerId) : '',
          ...(data.passwordHash ? { passwordHash: String(data.passwordHash) } : {}),
          createdAt: toIsoString(data.createdAt),
        };
      });

      const auditoria: UserLog[] = logsSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: String(data.userId || ''),
          fullName: String(data.fullName || ''),
          email: String(data.email || ''),
          role: normalizeRole(data.role),
          provenance: String(data.provenance || 'N/A'),
          careerId: String(data.careerId || 'N/A'),
          timestamp: toIsoString(data.timestamp),
        };
      });

      const autoridades: Authority[] = authoritiesSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          gradoAcademico: String(data.gradoAcademico || ''),
          cedula: String(data.cedula || ''),
          nombres: String(data.nombres || ''),
          cargo: String(data.cargo || ''),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        };
      });

      return {
        backupVersion: '3.2',
        exportedAt: new Date().toISOString(),
        source: 'firebase-firestore',
        counts: {
          carreras: carreras.length,
          proyectos: proyectos.length,
          users: users.length,
          auditoria: auditoria.length,
          autoridades: autoridades.length,
        },
        carreras,
        proyectos,
        users,
        auditoria,
        autoridades,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'backup-export');
    }
  },

  async importDatasetToFirestore(dataset: {
    carreras?: Array<Record<string, unknown>>;
    careers?: Array<Record<string, unknown>>;
    proyectos?: Array<Record<string, unknown>>;
    projects?: Array<Record<string, unknown>>;
    users?: Array<Record<string, unknown>>;
    auditoria?: Array<Record<string, unknown>>;
    autoridades?: Array<Record<string, unknown>>;
  }): Promise<MigrationReport> {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('Debes iniciar sesión con Google como administrador para migrar datos.');
    }

    const report: MigrationReport = {
      careersImported: 0,
      careersSkipped: 0,
      projectsImported: 0,
      projectsSkipped: 0,
      usersImported: 0,
      usersSkipped: 0,
      logsImported: 0,
      authoritiesImported: 0,
      authoritiesSkipped: 0,
    };

    const careersInput = dataset.carreras || dataset.careers || [];
    const projectsInput = dataset.proyectos || dataset.projects || [];
    const usersInput = dataset.users || [];
    const logsInput = dataset.auditoria || [];
    const authoritiesInput = dataset.autoridades || [];

    // 1. Careers first (so referential integrity exists(/carreras/{careerId}) succeeds for projects)
    const existingCareers = await careerService.getAll();
    const knownCareerIds = new Set(existingCareers.map((c) => c.id));

    if (careersInput.length > 0) {
      const batch = writeBatch(db);
      let batchCount = 0;

      for (const raw of careersInput) {
        const careerId = sanitizeId(String(raw.id || raw.name || ''), 'pnf');
        if (knownCareerIds.has(careerId)) {
          report.careersSkipped++;
          continue;
        }
        batch.set(doc(db, 'carreras', careerId), {
          name: clampString(raw.name, 200, 'PNF UPTM'),
          description: clampString(raw.description, 1000, ''),
          active: raw.active !== false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        knownCareerIds.add(careerId);
        report.careersImported++;
        batchCount++;
      }

      if (batchCount > 0) {
        try {
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, 'carreras');
        }
      }
    }

    // 2. Projects (after careers are committed)
    const existingProjects = await projectService.getAll();
    const knownProjectIds = new Set(existingProjects.map((p) => p.id));
    const fallbackCareerId = Array.from(knownCareerIds)[0] || '';

    if (projectsInput.length > 0) {
      const chunkSize = 400;
      for (let i = 0; i < projectsInput.length; i += chunkSize) {
        const chunk = projectsInput.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        let batchCount = 0;

        for (const raw of chunk) {
          const projectId = sanitizeId(String(raw.id || `proj-${Date.now()}-${i}`), 'proj');
          if (knownProjectIds.has(projectId)) {
            report.projectsSkipped++;
            continue;
          }
          const rawCareerId = sanitizeId(String(raw.careerId || ''), '');
          const resolvedCareerId = knownCareerIds.has(rawCareerId) ? rawCareerId : fallbackCareerId;
          if (!resolvedCareerId) {
            report.projectsSkipped++;
            continue;
          }

          const yearNum = Math.min(
            2100,
            Math.max(1900, Math.trunc(Number(raw.year) || new Date().getFullYear()))
          );
          const payload: Record<string, unknown> = {
            title: clampString(raw.title, 500, 'Proyecto sin título'),
            authors: normalizeAuthors(raw.authors),
            year: yearNum,
            careerId: resolvedCareerId,
            abstract: clampString(raw.abstract, 10000, 'Sin resumen registrado.'),
            type: normalizeProjectType(raw.type),
            academicLevel: clampString(raw.academicLevel, 100, AcademicLevel.TSU),
            provenance: clampString(raw.provenance, 200, 'Ejido: Municipio Campo Elías (Sede Central)'),
            uploadedBy: sanitizeId(currentUser.uid),
            uploadedByName: clampString(
              raw.uploadedByName || currentUser.displayName || currentUser.email,
              200,
              'Administrador'
            ),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };

          if (raw.pdfUrl && String(raw.pdfUrl).trim()) {
            payload.pdfUrl = clampString(raw.pdfUrl, 2000);
          }

          batch.set(doc(db, 'proyectos', projectId), payload);
          knownProjectIds.add(projectId);
          report.projectsImported++;
          batchCount++;
        }

        if (batchCount > 0) {
          try {
            await batch.commit();
          } catch (error) {
            handleFirestoreError(error, OperationType.WRITE, 'proyectos');
          }
        }
      }
    }

    // 3. Users (skip already existing user IDs or emails)
    if (usersInput.length > 0) {
      const existingUsers = await userService.getAll().catch(() => [] as UserProfile[]);
      const knownUserIds = new Set(existingUsers.map((u) => u.id));
      const knownUserEmails = new Set(existingUsers.map((u) => (u.email || '').trim().toLowerCase()));
      const chunkSize = 400;

      for (let i = 0; i < usersInput.length; i += chunkSize) {
        const chunk = usersInput.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        let batchCount = 0;

        for (const raw of chunk) {
          const email = clampString(raw.email, 254).toLowerCase();
          if (!email || email.length < 3 || !email.includes('@')) {
            report.usersSkipped++;
            continue;
          }
          const userId = sanitizeId(String(raw.id || `usr-${Date.now()}-${i}-${batchCount}`), 'usr');
          if (knownUserIds.has(userId) || knownUserEmails.has(email)) {
            report.usersSkipped++;
            continue;
          }

          const payload: Record<string, unknown> = {
            email,
            fullName: clampString(raw.fullName || email, 200, 'Usuario UPTM'),
            role: normalizeRole(raw.role),
            provenance: clampString(raw.provenance, 200, ''),
            careerId: clampString(raw.careerId, 128, ''),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };

          if (typeof raw.passwordHash === 'string' && raw.passwordHash.trim()) {
            payload.passwordHash = clampString(raw.passwordHash, 200);
          }

          batch.set(doc(db, 'users', userId), payload);
          knownUserIds.add(userId);
          knownUserEmails.add(email);
          report.usersImported++;
          batchCount++;
        }

        if (batchCount > 0) {
          try {
            await batch.commit();
          } catch (error) {
            handleFirestoreError(error, OperationType.WRITE, 'users');
          }
        }
      }
    }

    // 4. Audit logs (append-only, skip already existing IDs)
    if (logsInput.length > 0) {
      const existingLogs = await logService.getAll();
      const knownLogIds = new Set(existingLogs.map((l) => l.id));
      const chunkSize = 400;

      for (let i = 0; i < logsInput.length; i += chunkSize) {
        const chunk = logsInput.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        let batchCount = 0;

        for (const raw of chunk) {
          const logId = sanitizeId(String(raw.id || `log-${Date.now()}-${i}-${batchCount}`), 'log');
          if (knownLogIds.has(logId)) continue;
          batch.set(doc(db, 'auditoria', logId), {
            userId: sanitizeId(String(raw.userId || currentUser.uid), 'usr'),
            fullName: clampString(raw.fullName, 200, 'Usuario'),
            email: clampString(raw.email, 254, currentUser.email || 'admin@uptm.edu.ve'),
            role: normalizeRole(raw.role),
            provenance: clampString(raw.provenance, 200, 'N/A'),
            careerId: clampString(raw.careerId, 128, 'N/A'),
            timestamp: serverTimestamp(),
          });
          knownLogIds.add(logId);
          report.logsImported++;
          batchCount++;
        }

        if (batchCount > 0) {
          try {
            await batch.commit();
          } catch (error) {
            handleFirestoreError(error, OperationType.WRITE, 'auditoria');
          }
        }
      }
    }

    // 6. Authorities (skip already existing IDs or cedulas)
    if (authoritiesInput.length > 0) {
      const existingAuthorities = await authorityService.getAll().catch(() => [] as Authority[]);
      const knownAuthIds = new Set(existingAuthorities.map((a) => a.id));
      const knownCedulas = new Set(existingAuthorities.map((a) => a.cedula.trim().toLowerCase()));
      const chunkSize = 400;

      for (let i = 0; i < authoritiesInput.length; i += chunkSize) {
        const chunk = authoritiesInput.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        let batchCount = 0;

        for (const raw of chunk) {
          const cedula = clampString(raw.cedula, 30);
          if (!cedula || cedula.length < 3) {
            report.authoritiesSkipped++;
            continue;
          }
          const authorityId = sanitizeId(String(raw.id || `auth-${Date.now()}-${i}-${batchCount}`), 'auth');
          if (knownAuthIds.has(authorityId) || knownCedulas.has(cedula.toLowerCase())) {
            report.authoritiesSkipped++;
            continue;
          }

          batch.set(doc(db, 'autoridades', authorityId), {
            gradoAcademico: clampString(raw.gradoAcademico, 100, 'Prof.'),
            cedula,
            nombres: clampString(raw.nombres, 200, 'Autoridad UPTM'),
            cargo: clampString(raw.cargo, 150, 'Autoridad'),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          knownAuthIds.add(authorityId);
          knownCedulas.add(cedula.toLowerCase());
          report.authoritiesImported++;
          batchCount++;
        }

        if (batchCount > 0) {
          try {
            await batch.commit();
          } catch (error) {
            handleFirestoreError(error, OperationType.WRITE, 'autoridades');
          }
        }
      }
    }

    return report;
  },
};

export interface PdfFileRecord {
  id: string;
  filename: string;
  contentType: string;
  totalSize: number;
  totalChunks: number;
  uploadedBy: string;
  createdAt: string;
}

export interface PdfChunkRecord {
  id: string;
  fileId: string;
  filename: string;
  index: number;
  base64Chars: number;
  uploadedBy: string;
  createdAt: string;
}

export const pdfFileService = {
  async getAll(): Promise<PdfFileRecord[]> {
    const path = 'archivos_pdf';
    try {
      const snap = await getDocs(query(collection(db, path), limit(200)));
      const records: PdfFileRecord[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          filename: String(data.filename || 'documento.pdf'),
          contentType: String(data.contentType || 'application/pdf'),
          totalSize: Number(data.totalSize) || 0,
          totalChunks: Number(data.totalChunks) || 0,
          uploadedBy: String(data.uploadedBy || ''),
          createdAt: toIsoString(data.createdAt),
        };
      });
      return records.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async getChunksForFiles(files: PdfFileRecord[]): Promise<PdfChunkRecord[]> {
    const results: PdfChunkRecord[] = [];
    for (const file of files) {
      const subPath = `archivos_pdf/${file.id}/partes`;
      try {
        const snap = await getDocs(query(collection(db, 'archivos_pdf', file.id, 'partes'), limit(150)));
        snap.docs.forEach((d) => {
          const data = d.data();
          results.push({
            id: d.id,
            fileId: file.id,
            filename: file.filename,
            index: Number(data.index) || 0,
            base64Chars: typeof data.data === 'string' ? data.data.length : 0,
            uploadedBy: String(data.uploadedBy || ''),
            createdAt: toIsoString(data.createdAt),
          });
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, subPath);
      }
    }
    return results.sort((a, b) => a.fileId.localeCompare(b.fileId) || a.index - b.index);
  },

  async delete(fileId: string): Promise<void> {
    const path = `archivos_pdf/${fileId}`;
    try {
      const partsSnap = await getDocs(query(collection(db, 'archivos_pdf', fileId, 'partes'), limit(150)));
      await Promise.all(partsSnap.docs.map((d) => deleteDoc(d.ref)));
      await deleteDoc(doc(db, 'archivos_pdf', fileId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },
};

