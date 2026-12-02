import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { db } from './db';
import { catById } from './constants';
import type { Ecart, Machine, Zone } from './types';

export interface AppData {
  loading: boolean;
  zones: Zone[];
  machines: Machine[];
  ecarts: Ecart[];
  zoneMap: Map<string, Zone>;
  machineMap: Map<string, Machine>;
  auditeur: string;
}

export function useData(): AppData {
  const zones = useLiveQuery(() => db.zones.orderBy('order').toArray(), []);
  const machines = useLiveQuery(() => db.machines.toArray(), []);
  const ecarts = useLiveQuery(() => db.ecarts.orderBy('date').reverse().toArray(), []);
  const auditeur = useLiveQuery(async () => ((await db.settings.get('auditeur'))?.value as string) ?? '', []);
  return useMemo(() => {
    const z = zones ?? [];
    const m = (machines ?? []).slice().sort((a, b) => a.name.localeCompare(b.name, 'fr', { numeric: true }));
    const e = (ecarts ?? []).slice().sort((a, b) => (b.date + b.heure).localeCompare(a.date + a.heure) || b.createdAt - a.createdAt);
    return {
      loading: zones === undefined || machines === undefined || ecarts === undefined,
      zones: z,
      machines: m,
      ecarts: e,
      zoneMap: new Map(z.map((x) => [x.id, x])),
      machineMap: new Map(m.map((x) => [x.id, x])),
      auditeur: auditeur ?? '',
    };
  }, [zones, machines, ecarts, auditeur]);
}

export function targetLabel(e: Ecart, d: Pick<AppData, 'zoneMap' | 'machineMap'>) {
  const z = d.zoneMap.get(e.zoneId)?.code ?? '?';
  if (!e.machineId) return `Zone ${z}`;
  return d.machineMap.get(e.machineId)?.name ?? 'Machine supprimée';
}

export function searchText(e: Ecart, d: Pick<AppData, 'zoneMap' | 'machineMap'>) {
  return [e.ref, e.titre, e.description, e.action, e.responsable, e.auditeur, e.clause, targetLabel(e, d), catById(e.categoryId).name].join(' ');
}
