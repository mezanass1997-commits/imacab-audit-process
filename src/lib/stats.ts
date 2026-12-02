import { CATEGORIES, GRAVITES, REFERENTIELS } from './constants';
import type { AppData } from './data';
import { isLate } from './filters';
import type { Ecart } from './types';
import { ratio } from './utils';

export function computeStats(list: Ecart[], d: AppData) {
  const total = list.length;
  const ouverts = list.filter((e) => e.statut === 'ouvert').length;
  const enCours = list.filter((e) => e.statut === 'en_cours').length;
  const clotures = list.filter((e) => e.statut === 'cloture').length;
  const majeurs = list.filter((e) => e.gravite === 'majeur').length;
  const retard = list.filter((e) => isLate(e)).length;
  const sansAction = list.filter((e) => e.statut !== 'cloture' && !e.action.trim()).length;

  const byZone = d.zones.map((z) => {
    const l = list.filter((e) => e.zoneId === z.id);
    return {
      id: z.id, name: z.code, color: z.color, total: l.length,
      majeur: l.filter((e) => e.gravite === 'majeur').length,
      mineur: l.filter((e) => e.gravite === 'mineur').length,
      observation: l.filter((e) => e.gravite === 'observation').length,
      ouverts: l.filter((e) => e.statut !== 'cloture').length,
    };
  });

  const machineCounts = new Map<string, number>();
  const machineOpen = new Map<string, number>();
  for (const e of list) {
    if (!e.machineId) continue;
    machineCounts.set(e.machineId, (machineCounts.get(e.machineId) ?? 0) + 1);
    if (e.statut !== 'cloture') machineOpen.set(e.machineId, (machineOpen.get(e.machineId) ?? 0) + 1);
  }
  const byMachine = [...machineCounts.entries()]
    .map(([id, n]) => {
      const m = d.machineMap.get(id);
      return { id, name: m?.name ?? '?', zone: d.zoneMap.get(m?.zoneId ?? '')?.code ?? '', total: n, ouverts: machineOpen.get(id) ?? 0, pct: ratio(n, total) };
    })
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));

  const zoneOnly = list.filter((e) => !e.machineId).length;

  const byRef = REFERENTIELS.map((r) => ({ id: r.id, name: r.short, label: r.label, color: r.color, value: list.filter((e) => e.referentiel === r.id).length }));
  const byCat = CATEGORIES.map((c) => ({ id: c.id, name: c.name, color: c.color, value: list.filter((e) => e.categoryId === c.id).length }))
    .filter((c) => c.value > 0)
    .sort((a, b) => b.value - a.value);
  const byGrav = GRAVITES.map((g) => ({ id: g.id, name: g.label, color: g.color, value: list.filter((e) => e.gravite === g.id).length }));

  const months = new Map<string, { month: string; total: number; clotures: number; majeurs: number }>();
  for (const e of list) {
    const m = e.date.slice(0, 7);
    const o = months.get(m) ?? { month: m, total: 0, clotures: 0, majeurs: 0 };
    o.total++;
    if (e.statut === 'cloture') o.clotures++;
    if (e.gravite === 'majeur') o.majeurs++;
    months.set(m, o);
  }
  const byMonth = [...months.values()].sort((a, b) => a.month.localeCompare(b.month)).slice(-12);

  const topZone = byZone.filter((z) => z.total > 0).sort((a, b) => b.total - a.total)[0];

  return {
    total, ouverts, enCours, clotures, majeurs, retard, sansAction, zoneOnly,
    tauxCloture: ratio(clotures, total),
    byZone, byMachine, byRef, byCat, byGrav, byMonth, topZone, topMachine: byMachine[0],
  };
}

export type Stats = ReturnType<typeof computeStats>;
