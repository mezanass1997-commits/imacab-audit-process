import { db } from './db';
import { blobToDataUrl } from './share';

export async function exportBackup(): Promise<Blob> {
  const [zones, machines, ecarts, settings, photos] = await Promise.all([
    db.zones.toArray(), db.machines.toArray(), db.ecarts.toArray(), db.settings.toArray(), db.photos.toArray(),
  ]);
  const ph = await Promise.all(photos.map(async (p) => ({ id: p.id, createdAt: p.createdAt, data: await blobToDataUrl(p.blob) })));
  const json = JSON.stringify({ app: 'imacab-audit-process', version: 1, exportedAt: new Date().toISOString(), zones, machines, ecarts, settings, photos: ph });
  return new Blob([json], { type: 'application/json' });
}

export async function importBackup(file: File) {
  const data = JSON.parse(await file.text());
  if (data.app !== 'imacab-audit-process') throw new Error("Ce fichier n'est pas une sauvegarde IMACAB Audit Process.");
  const photos = await Promise.all(
    (data.photos ?? []).map(async (p: { id: string; createdAt: number; data: string }) => ({ id: p.id, createdAt: p.createdAt, blob: await (await fetch(p.data)).blob() })),
  );
  await db.transaction('rw', [db.zones, db.machines, db.ecarts, db.settings, db.photos], async () => {
    await Promise.all([db.zones.clear(), db.machines.clear(), db.ecarts.clear(), db.settings.clear(), db.photos.clear()]);
    await db.zones.bulkAdd(data.zones ?? []);
    await db.machines.bulkAdd(data.machines ?? []);
    await db.ecarts.bulkAdd(data.ecarts ?? []);
    await db.settings.bulkAdd(data.settings ?? []);
    await db.photos.bulkAdd(photos);
  });
  return { ecarts: (data.ecarts ?? []).length, machines: (data.machines ?? []).length };
}
