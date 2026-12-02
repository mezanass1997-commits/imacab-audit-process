import { Filter, Search, X } from 'lucide-react';
import { useState } from 'react';
import { CATEGORIES, GRAVITES, REFERENTIELS, STATUTS, catById, gravById, refById } from '../lib/constants';
import type { AppData } from '../lib/data';
import { EMPTY_FILTERS, PERIODS, countActive, periodRange, type Filters, type Period } from '../lib/filters';
import { cx, fmtDate } from '../lib/utils';
import { Modal } from './ui';

const STATUT_OPTIONS = [
  ...STATUTS.map((s) => ({ id: s.id as string, label: s.label })),
  { id: 'non_cloture', label: 'Non clôturés' },
  { id: 'retard', label: 'En retard' },
];

export function periodLabel(f: Filters) {
  const r = periodRange(f);
  if (!r.from && !r.to) return 'Toute la période';
  if (r.from === r.to) return fmtDate(r.from!);
  return `${fmtDate(r.from ?? '')} → ${fmtDate(r.to ?? '')}`;
}

export function FiltersBar({ filters: f, onChange, data, showSearch, hide = [] }: {
  filters: Filters; onChange: (f: Filters) => void; data: AppData; showSearch?: boolean; hide?: (keyof Filters)[];
}) {
  const [open, setOpen] = useState(false);
  const set = (p: Partial<Filters>) => onChange({ ...f, ...p });
  const machines = data.machines.filter((m) => !f.zoneId || m.zoneId === f.zoneId);
  const n = countActive(f);

  const chips: { key: keyof Filters; label: string }[] = [];
  if (f.zoneId && !hide.includes('zoneId')) chips.push({ key: 'zoneId', label: `Zone ${data.zoneMap.get(f.zoneId)?.code ?? ''}` });
  if (f.machineId && !hide.includes('machineId')) chips.push({ key: 'machineId', label: f.machineId === '__zone__' ? 'Écarts zone uniquement' : data.machineMap.get(f.machineId)?.name ?? 'Machine' });
  if (f.referentiel) chips.push({ key: 'referentiel', label: refById(f.referentiel).label });
  if (f.categoryId) chips.push({ key: 'categoryId', label: catById(f.categoryId).name });
  if (f.gravite) chips.push({ key: 'gravite', label: gravById(f.gravite).label });
  if (f.statut) chips.push({ key: 'statut', label: STATUT_OPTIONS.find((s) => s.id === f.statut)?.label ?? '' });

  return (
    <div className="mb-4 space-y-2">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar">
        {(Object.keys(PERIODS) as Period[]).map((p) => (
          <button key={p} className={f.period === p ? 'chip-on' : 'chip-off'} onClick={() => set({ period: p })}>{PERIODS[p]}</button>
        ))}
      </div>
      {f.period === 'monthpick' && (
        <input type="month" className="input" value={f.month} onChange={(e) => set({ month: e.target.value })} />
      )}
      {f.period === 'custom' && (
        <div className="grid grid-cols-2 gap-2">
          <input type="date" className="input" value={f.from} onChange={(e) => set({ from: e.target.value })} aria-label="Du" />
          <input type="date" className="input" value={f.to} onChange={(e) => set({ to: e.target.value })} aria-label="Au" />
        </div>
      )}

      {/* Accès rapide zone + machine */}
      <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
        {!hide.includes('zoneId') ? (
          <select className="input !py-2.5" value={f.zoneId} onChange={(e) => set({ zoneId: e.target.value, machineId: '' })} aria-label="Zone">
            <option value="">Toutes les zones</option>
            {data.zones.map((z) => <option key={z.id} value={z.id}>{z.code}{z.name !== z.code ? ` – ${z.name}` : ''}</option>)}
          </select>
        ) : <div />}
        {!hide.includes('machineId') ? (
          <select className="input !py-2.5" value={f.machineId} onChange={(e) => set({ machineId: e.target.value })} aria-label="Machine">
            <option value="">Toutes les machines</option>
            <option value="__zone__">— Écarts zone uniquement —</option>
            {machines.map((m) => <option key={m.id} value={m.id}>{m.name}{!f.zoneId ? ` (${data.zoneMap.get(m.zoneId)?.code ?? ''})` : ''}</option>)}
          </select>
        ) : <div />}
        <button className={cx('btn-secondary !min-h-[46px] relative', n > 0 && '!border-brand-500 !text-brand-600')} onClick={() => setOpen(true)} aria-label="Plus de filtres">
          <Filter size={18} />
          {n > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand-600 px-1 text-[11px] font-bold text-white">{n}</span>}
        </button>
      </div>

      {showSearch && (
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input !pl-10" placeholder="Rechercher (réf., intitulé, responsable…)" value={f.q} onChange={(e) => set({ q: e.target.value })} />
        </div>
      )}

      {chips.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {chips.map((c) => (
            <button key={c.key} onClick={() => set({ [c.key]: '' } as Partial<Filters>)} className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700 dark:bg-brand-500/15 dark:text-brand-400">
              {c.label} <X size={13} />
            </button>
          ))}
          <button className="px-2 text-xs font-bold text-slate-500 underline" onClick={() => onChange({ ...EMPTY_FILTERS, period: f.period, month: f.month, from: f.from, to: f.to, q: f.q })}>Tout effacer</button>
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Filtres"
        footer={<>
          <button className="btn-secondary flex-1" onClick={() => onChange({ ...EMPTY_FILTERS, period: f.period, month: f.month, from: f.from, to: f.to })}>Réinitialiser</button>
          <button className="btn-primary flex-1" onClick={() => setOpen(false)}>Appliquer</button>
        </>}>
        <div className="space-y-4">
          <ChipGroup label="Référentiel" value={f.referentiel} onChange={(v) => set({ referentiel: v })} options={REFERENTIELS.map((r) => ({ id: r.id, label: r.label }))} />
          <ChipGroup label="Gravité" value={f.gravite} onChange={(v) => set({ gravite: v })} options={GRAVITES.map((g) => ({ id: g.id, label: g.label }))} />
          <ChipGroup label="Statut" value={f.statut} onChange={(v) => set({ statut: v })} options={STATUT_OPTIONS} />
          <div>
            <label className="label">Catégorie</label>
            <select className="input" value={f.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
              <option value="">Toutes</option>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function ChipGroup({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { id: string; label: string }[] }) {
  return (
    <div>
      <label className="label">{label}</label>
      <div className="flex flex-wrap gap-2">
        <button className={!value ? 'chip-on' : 'chip-off'} onClick={() => onChange('')}>Tous</button>
        {options.map((o) => (
          <button key={o.id} className={value === o.id ? 'chip-on' : 'chip-off'} onClick={() => onChange(value === o.id ? '' : o.id)}>{o.label}</button>
        ))}
      </div>
    </div>
  );
}
