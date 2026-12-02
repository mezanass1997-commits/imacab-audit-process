export type Referentiel = '9001' | '45001' | '50001' | '14001';
export type Gravite = 'majeur' | 'mineur' | 'observation';
export type Statut = 'ouvert' | 'en_cours' | 'cloture';
export type ActionType = '' | 'correction' | 'corrective';

export interface Zone {
  id: string;
  code: string;
  name: string;
  color: string;
  order: number;
}

export interface Machine {
  id: string;
  code: string;
  name: string;
  zoneId: string;
  active: boolean;
  description?: string;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  referentiel: Referentiel;
  clause: string;
  templates: string[];
}

export interface Ecart {
  id: string;
  ref: string;
  date: string; // YYYY-MM-DD
  heure: string; // HH:mm
  zoneId: string;
  machineId: string | null; // null = écart sur la zone
  auditeur: string;
  referentiel: Referentiel;
  clause: string;
  categoryId: string;
  titre: string;
  description: string;
  gravite: Gravite;
  photoIds: string[];
  action: string;
  actionType: ActionType;
  responsable: string;
  delai: string; // YYYY-MM-DD ou ''
  statut: Statut;
  dateCloture: string;
  commentaireCloture: string;
  createdAt: number;
  updatedAt: number;
}

export interface Photo {
  id: string;
  blob: Blob;
  createdAt: number;
}

export interface Setting {
  key: string;
  value: unknown;
}
