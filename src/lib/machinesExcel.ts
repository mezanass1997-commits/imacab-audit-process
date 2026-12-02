import { ZONE_COLORS } from './constants';
import { db, uid } from './db';
import type { Machine, Zone } from './types';
import { norm } from './utils';

const HEAD_FILL = { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FF0F172A' } };

/** Export (ou modèle vide) : tableau ZONE | MACHINE | CODE | ACTIVE */
export async function exportMachinesExcel(zones: Zone[], machines: Machine[], template = false): Promise<Blob> {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Machines', { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = [
    { header: 'ZONE', key: 'zone', width: 10 },
    { header: 'MACHINE', key: 'machine', width: 30 },
    { header: 'CODE', key: 'code', width: 14 },
    { header: 'ACTIVE', key: 'active', width: 10 },
  ];
  ws.getRow(1).eachCell((c) => {
    c.fill = HEAD_FILL;
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.alignment = { horizontal: 'center' };
  });
  const zmap = new Map(zones.map((z) => [z.id, z]));
  const rows = template
    ? [{ zone: zones[0]?.code ?? 'THS', machine: 'Gaineuse 1', code: 'G1', active: 'OUI' }]
    : machines
        .slice()
        .sort((a, b) => (zmap.get(a.zoneId)?.order ?? 0) - (zmap.get(b.zoneId)?.order ?? 0) || a.name.localeCompare(b.name, 'fr', { numeric: true }))
        .map((m) => ({ zone: zmap.get(m.zoneId)?.code ?? '', machine: m.name, code: m.code, active: m.active ? 'OUI' : 'NON' }));
  rows.forEach((r) => ws.addRow(r));
  ws.autoFilter = { from: 'A1', to: `D${Math.max(1, rows.length + 1)}` };
  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

export interface ImportRow { zone: string; machine: string; code: string; active: boolean }

export interface ImportPreview {
  rows: ImportRow[];
  newZones: string[];
  toAdd: ImportRow[];
  toUpdate: ImportRow[];
  duplicates: number;
  errors: string[];
}

const cellText = (v: unknown): string => {
  if (v == null) return '';
  if (typeof v === 'object') {
    const o = v as { text?: string; result?: unknown; richText?: { text: string }[] };
    if (o.richText) return o.richText.map((t) => t.text).join('');
    if (o.text !== undefined) return String(o.text);
    if (o.result !== undefined) return String(o.result);
  }
  return String(v);
};

/** Lit un fichier Excel : repère les colonnes ZONE et MACHINE (et CODE / ACTIVE si présentes) sur n'importe quelle feuille. */
export async function readMachinesExcel(file: File, zones: Zone[], machines: Machine[]): Promise<ImportPreview> {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await file.arrayBuffer());
  const errors: string[] = [];
  const rows: ImportRow[] = [];

  let found = false;
  for (const ws of wb.worksheets) {
    // Cherche la ligne d'en-tête dans les 10 premières lignes
    for (let r = 1; r <= Math.min(10, ws.rowCount) && !found; r++) {
      const cols: Record<string, number> = {};
      ws.getRow(r).eachCell((c, i) => {
        const h = norm(cellText(c.value)).trim();
        if (/^zones?$/.test(h)) cols.zone = i;
        else if (/^(machines?|nom|nom machine|equipement)$/.test(h)) cols.machine = i;
        else if (/^(code|id|id machine|code machine)$/.test(h)) cols.code = i;
        else if (/^(active?|actif|etat)$/.test(h)) cols.active = i;
      });
      if (cols.zone && cols.machine) {
        found = true;
        for (let k = r + 1; k <= ws.rowCount; k++) {
          const row = ws.getRow(k);
          const zone = cellText(row.getCell(cols.zone).value).trim().toUpperCase();
          const machine = cellText(row.getCell(cols.machine).value).trim();
          if (!zone && !machine) continue;
          if (!zone || !machine) {
            errors.push(`Ligne ${k} : ${!zone ? 'zone' : 'machine'} manquante`);
            continue;
          }
          const code = cols.code ? cellText(row.getCell(cols.code).value).trim() : '';
          const a = cols.active ? norm(cellText(row.getCell(cols.active).value)).trim() : '';
          rows.push({ zone, machine, code, active: !['non', 'no', '0', 'false', 'inactive', 'inactif'].includes(a) });
        }
      }
    }
    if (found) break;
  }
  if (!found) errors.unshift('Colonnes « ZONE » et « MACHINE » introuvables. La première ligne du tableau doit contenir ces en-têtes.');

  const zoneCodes = new Set(zones.map((z) => z.code.toUpperCase()));
  const newZones = [...new Set(rows.map((r) => r.zone).filter((z) => !zoneCodes.has(z)))];
  const zoneByCode = new Map(zones.map((z) => [z.code.toUpperCase(), z.id]));
  const existing = new Map(machines.map((m) => [`${m.zoneId}|${norm(m.name)}`, m]));
  const seen = new Set<string>();
  const toAdd: ImportRow[] = [];
  const toUpdate: ImportRow[] = [];
  let duplicates = 0;
  for (const r of rows) {
    const key = `${r.zone}|${norm(r.machine)}`;
    if (seen.has(key)) {
      duplicates++;
      continue;
    }
    seen.add(key);
    const zid = zoneByCode.get(r.zone);
    const m = zid ? existing.get(`${zid}|${norm(r.machine)}`) : undefined;
    if (!m) toAdd.push(r);
    else if ((r.code && r.code !== m.code) || r.active !== m.active) toUpdate.push(r);
    else duplicates++;
  }
  return { rows, newZones, toAdd, toUpdate, duplicates, errors };
}

export async function applyMachinesImport(p: ImportPreview) {
  await db.transaction('rw', db.zones, db.machines, async () => {
    const zones = await db.zones.toArray();
    let order = zones.reduce((a, z) => Math.max(a, z.order), -1);
    const byCode = new Map(zones.map((z) => [z.code.toUpperCase(), z.id]));
    for (const code of p.newZones) {
      const id = `zone-${code.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${uid().slice(0, 4)}`;
      order++;
      await db.zones.add({ id, code, name: code, color: ZONE_COLORS[order % ZONE_COLORS.length], order });
      byCode.set(code, id);
    }
    const machines = await db.machines.toArray();
    const existing = new Map(machines.map((m) => [`${m.zoneId}|${norm(m.name)}`, m]));
    await db.machines.bulkAdd(p.toAdd.map((r) => ({ id: uid(), name: r.machine, code: r.code, zoneId: byCode.get(r.zone)!, active: r.active })));
    for (const r of p.toUpdate) {
      const m = existing.get(`${byCode.get(r.zone)}|${norm(r.machine)}`);
      if (m) await db.machines.update(m.id, { code: r.code || m.code, active: r.active });
    }
  });
}
