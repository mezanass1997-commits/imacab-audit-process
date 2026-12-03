import { ArrowDownUp, ClipboardPlus, ListChecks } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EcartCard } from '../components/EcartCard';
import { FiltersBar, periodLabel } from '../components/FiltersBar';
import { Empty, PageTitle } from '../components/ui';
import { searchText, useData } from '../lib/data';
import { applyFilters, useStoredFilters } from '../lib/filters';
import type { Ecart } from '../lib/types';

const SORTS: Record<string, { label: string; fn: (a: Ecart, b: Ecart) => number }> = {
  recent: { label: 'Plus récents', fn: (a, b) => (b.date + b.heure).localeCompare(a.date + a.heure) },
  ancien: { label: 'Plus anciens', fn: (a, b) => (a.date + a.heure).localeCompare(b.date + b.heure) },
  gravite: { label: 'Gravité', fn: (a, b) => ['majeur', 'mineur', 'observation'].indexOf(a.gravite) - ['majeur', 'mineur', 'observation'].indexOf(b.gravite) },
  delai: { label: 'Délai', fn: (a, b) => (a.delai || '9999').localeCompare(b.delai || '9999') },
};

export default function Ecarts() {
  const data = useData();
  const [f, setF] = useStoredFilters('iap-list-filters');
  const [sort, setSort] = useState<keyof typeof SORTS>('recent');
  const [limit, setLimit] = useState(50);
  if (data.loading) return <div className="py-20 text-center text-slate-400">Chargement…</div>;
  const list = applyFilters(data.ecarts, f, (e) => searchText(e, data)).sort(SORTS[sort].fn);

  return (
    <div>
      <PageTitle title="Écarts" sub={<>{list.length} écart(s) · {periodLabel(f)}</>}
        right={<Link to="/ecart/nouveau" className="btn-primary shrink-0" aria-label="Nouvel écart"><ClipboardPlus size={20} /><span className="hidden sm:inline">Nouvel écart</span></Link>} />
      <FiltersBar filters={f} onChange={setF} data={data} showSearch />
      <div className="mb-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
        <ArrowDownUp size={16} className="shrink-0 text-slate-400" />
        {Object.entries(SORTS).map(([k, v]) => (
          <button key={k} className={sort === k ? 'chip-on !min-h-[34px]' : 'chip-off !min-h-[34px]'} onClick={() => setSort(k)}>{v.label}</button>
        ))}
      </div>
      {list.length === 0 ? (
        <Empty icon={<ListChecks size={40} />} title="Aucun écart" text="Modifiez les filtres ou saisissez un nouvel écart." />
      ) : (
        <div className="grid grid-cols-1 gap-2 lg:grid-cols-2 [&>*]:min-w-0">
          {list.slice(0, limit).map((e) => <EcartCard key={e.id} e={e} data={data} />)}
        </div>
      )}
      {list.length > limit && (
        <button className="btn-secondary mt-3 w-full" onClick={() => setLimit(limit + 50)}>Afficher plus ({list.length - limit} restants)</button>
      )}
    </div>
  );
}
