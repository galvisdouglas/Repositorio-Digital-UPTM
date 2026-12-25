export enum UserRole {
  ADMIN = 'admin',
  EDITOR = 'editor',
  VIEWER = 'viewer'
}

export interface UserProfile {
  id: string;
  email: string;
  fullName?: string;
  role: UserRole;
  createdAt: string;
  password?: string;
  passwordHash?: string;
  provenance?: string;
  careerId?: string;
}

export interface Career {
  id: string;
  name: string;
  description?: string;
  active: boolean;
}

export enum ProjectType {
  PROYECTO = 'Proyecto',
  TESIS = 'Tesis',
  TEG = 'TEG'
}

export enum AcademicLevel {
  TSU = 'TSU',
  LICENCIADO = 'Licenciado',
  MEDICO = 'Medico',
  INGENIERO = 'Ingeniero',
  DIPLOMADO = 'Diplomado',
  ESPECIALIDAD = 'Especialidad',
  MAESTRIA = 'Maestria',
  DOCTORADO = 'Doctorado',
  POST_DOCTORADO = 'Post Doctorado',
  ESTUDIOS_ABIERTOS = 'Estudios Abiertos'
}

export enum Provenance {
  EJIDO = 'Ejido: Municipio Campo Elías (Sede Central)',
  BAILADORES = 'Bailadores: Municipio Rivas Dávila',
  TUCANI = 'Tucaní: Municipio Caracciolo Parra y Olmedo',
  TOVAR = 'Tovar: Municipio Tovar',
  EL_VIGIA = 'El Vigía: Municipio Alberto Adriani',
  SANTA_CRUZ = 'Santa Cruz de Mora: Municipio Antonio Pinto Salinas',
  PUEBLOS_SUR = 'Pueblos del Sur: Canaguá y Chacantá (Municipio Arzobispo Chacón)',
  METROPOLITANO = 'Eje Metropolitano: Aulas en el municipio Libertador (Mérida)',
  PANAMERICANO = 'Eje Panamericano: Nueva Bolivia (Municipio Tulio Febres Cordero)',
  VALLE_MOCOTIES = 'Eje Valle del Mocotíes: Zea (Municipio Zea)',
  AULAS_SALUD = 'Aulas de Salud: Diversos hospitales y CDI',
  PADRE_NOGUERA = 'Padre Noguera',
  PREGONERO = 'Pregonero',
  MISION_SUCRE_APURE = 'Misión Sucre Apure',
  MISION_SUCRE_BARINAS = 'Misión Sucre Barinas',
  MISION_SUCRE_TACHIRA = 'Misión Sucre Táchira',
  MISION_SUCRE_MERIDA = 'Misión Sucre Mérida'
}

export interface Project {
  id: string;
  title: string;
  authors: string[];
  year: number;
  careerId: string;
  abstract: string;
  pdfUrl?: string;
  type: ProjectType;
  academicLevel: AcademicLevel;
  provenance: string;
  createdAt: any;
  updatedAt: any;
  uploadedBy: string;
  uploadedByName: string;
}

export enum AccountingType {
  INGRESO = 'ingreso',
  EGRESO = 'egreso'
}

export interface UserLog {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  role: UserRole;
  provenance: string;
  careerId: string;
  timestamp: any;
}

export interface AppSettings {
  id: string;
  title: string;
  subtitle: string;
  logoUrl?: string;
  updatedAt: any;
}

export interface Authority {
  id: string;
  gradoAcademico: string;
  cedula: string;
  nombres: string;
  cargo: string;
  createdAt?: string;
  updatedAt?: string;
}

