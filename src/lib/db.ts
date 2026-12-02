import Dexie, { type Table } from 'dexie';
import { DEFAULT_ZONES } from './constants';
import type { Ecart, Machine, Photo, Setting, Zone } from './types';

class AuditDB extends Dexie {
  zones!: Table<Zone, string>;
  machines!: Table<Machine, string>;
  ecarts!: Table<Ecart, string>;
  photos!: Table<Photo, string>;
  settings!: Table<Setting, string>;

  constructor() {
    super('imacab-audit-process');
    this.version(1).stores({
      zones: 'id, code, order',
      machines: 'id, code, name, zoneId, active',
      ecarts: 'id, ref, date, zoneId, machineId, referentiel, categoryId, gravite, statut, delai',
      photos: 'id',
      settings: 'key',
    });
    this.on('populate', async (tx) => {
      await tx.table('zones').bulkAdd(DEFAULT_ZONES);
      await tx.table('settings').bulkAdd([
        { key: 'auditeur', value: '' },
        { key: 'counter', value: 0 },
      ]);
    });
  }
}

export const db = new AuditDB();

export const uid = () =>
  (crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const s = await db.settings.get(key);
  return (s?.value as T) ?? fallback;
}

export async function setSetting(key: string, value: unknown) {
  await db.settings.put({ key, value });
}

/** Référence lisible : EC-2026-0001 (compteur par année). */
export async function nextRef(date: string): Promise<string> {
  const year = date.slice(0, 4);
  return db.transaction('rw', db.settings, async () => {
    const key = `counter-${year}`;
    const n = ((await getSetting<number>(key, 0)) || 0) + 1;
    await setSetting(key, n);
    return `EC-${year}-${String(n).padStart(4, '0')}`;
  });
}

export async function requestPersistence() {
  try {
    if (navigator.storage?.persist) return (await navigator.storage.persisted()) || (await navigator.storage.persist());
  } catch {
    /* ignore */
  }
  return false;
}

/** Compresse une photo (max 1600 px, JPEG 0.8) avant stockage. */
export async function compressImage(file: File, max = 1600, quality = 0.8): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * scale);
    const h = Math.round(bmp.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, w, h);
    return await new Promise<Blob>((res) => canvas.toBlob((b) => res(b ?? file), 'image/jpeg', quality));
  } catch {
    return file;
  }
}

export async function savePhoto(file: File): Promise<string> {
  const id = uid();
  await db.photos.add({ id, blob: await compressImage(file), createdAt: Date.now() });
  return id;
}

export async function deleteEcart(id: string) {
  await db.transaction('rw', db.ecarts, db.photos, async () => {
    const e = await db.ecarts.get(id);
    if (e?.photoIds.length) await db.photos.bulkDelete(e.photoIds);
    await db.ecarts.delete(id);
  });
}
