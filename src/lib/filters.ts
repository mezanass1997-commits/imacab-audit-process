import { useEffect, useState } from 'react';
import type { Ecart } from './types';
import { addDays, isoDate, parseDate, today } from './utils';

export type Period = 'all' | 'today' | 'week' | 'month' | 'monthpick' | 'year' | 'custom';

export interface Filters {
  period: Period;
  month: string;
  from: string;
  to: string;
  zoneId: string;
  machineId: string; // '' = toutes, '__zone__' = écarts zone uniquement
  referentiel: string;
  categoryId: string;
  gravite: string;
  statut: string; // '' | ouvert | en_cours | cloture | non_cloture | retard
  q: string;
}

export const EMPTY_FILTERS: Filters = {
  period: 'all', month: '', from: '', to: '', zoneId: '', machineId: '',
  referentiel: '', categoryId: '', gravite: '', statut: '', q: '',
};

export const PERIODS: Record<Period, string> = {
  all: 'Tout',
  today: "Aujourd'hui",
  week: 'Cette semaine',
  month: 'Ce mois',
  monthpick: 'Mois…',
  year: 'Cette année',
  custom: 'Personnalisée',
};

export function periodRange(f: Filters): { from: string | null; to: string | null } {
  const t = today();
  switch (f.period) {
    case 'today':
      return { from: t, to: t };
    case 'week': {
      const dow = (parseDate(t).getDay() + 6) % 7;
      return { from: addDays(t, -dow), to: t };
    }
    case 'month':
      return { from: t.slice(0, 8) + '01', to: t };
    case 'monthpick': {
      const m = /^\d{4}-\d{2}$/.test(f.month) ? f.month : t.slice(0, 7);
      const [y, mo] = m.split('-').map(Number);
      return { from: `${m}-01`, to: isoDate(new Date(y, mo, 0)) };
    }
    case 'year':
      return { from: t.slice(0, 4) + '-01-01', to: t };
    case 'custom':
      return { from: f.from || null, to: f.to || null };
    default:
      return { from: null, to: null };
  }
}

export function isLate(e: Ecart, t = today()) {
  return e.statut !== 'cloture' && !!e.delai && e.delai < t;
}

export function applyFilters(list: Ecart[], f: Filters, search?: (e: Ecart) => string): Ecart[] {
  const r = periodRange(f);
  const q = f.q.trim().toLowerCase();
  return list.filter((e) => {
    if (r.from && e.date < r.from) return false;
    if (r.to && e.date > r.to) return false;
    if (f.zoneId && e.zoneId !== f.zoneId) return false;
    if (f.machineId === '__zone__' ? e.machineId !== null : f.machineId && e.machineId !== f.machineId) return false;
    if (f.referentiel && e.referentiel !== f.referentiel) return false;
    if (f.categoryId && e.categoryId !== f.categoryId) return false;
    if (f.gravite && e.gravite !== f.gravite) return false;
    if (f.statut) {
      if (f.statut === 'non_cloture') {
        if (e.statut === 'cloture') return false;
      } else if (f.statut === 'retard') {
        if (!isLate(e)) return false;
      } else if (e.statut !== f.statut) return false;
    }
    if (q && search && !search(e).toLowerCase().includes(q)) return false;
    return true;
  });
}

export function countActive(f: Filters) {
  return (['zoneId', 'machineId', 'referentiel', 'categoryId', 'gravite', 'statut'] as const).filter((k) => f[k]).length;
}

/** Filtres persistés dans la session (comme Gemba Walk). */
export function useStoredFilters(key: string, initial: Filters = EMPTY_FILTERS) {
  const [state, setState] = useState<Filters>(() => {
    try {
      const raw = sessionStorage.getItem(key);
      return raw ? { ...initial, ...JSON.parse(raw) } : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [key, state]);
  return [state, setState] as const;
}
