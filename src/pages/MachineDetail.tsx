import { AlertOctagon, AlertTriangle, ArrowLeft, CheckCircle2, ClipboardPlus, Clock, ListChecks, Pencil } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EcartCard } from '../components/EcartCard';
import { Empty, Kpi, Progress } from '../components/ui';
import { useData } from '../lib/data';
import { computeStats } from '../lib/stats';
import { pct } from '../lib/utils';
import { MachineModal } from './Machines';

export default function MachineDetail() {
  const { id } = useParams();
  const data = useData();
  const nav = useNavigate();
  const [edit, setEdit] = useState(false);
  const [tab, setTab] = useState<'ouverts' | 'tous'>('ouverts');
  if (data.loading) return <div className="py-20 text-center text-slate-400">Chargement…</div>;
  const m = data.machineMap.get(id!);
  if (!m) return <Empty title="Machine introuvable" action={<Link to="/machines" className="btn-primary">Retour</Link>} />;
  const z = data.zoneMap.get(m.zoneId);
  const all = data.ecarts.filter((e) => e.machineId === m.id);
  const s = computeStats(all, data);
  const shown = tab === 'ouverts' ? all.filter((e) => e.statut !== 'cloture') : all;

  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <button className="btn-ghost !min-h-[44px] !px-2.5" onClick={() => nav(-1)} aria-label="Retour"><ArrowLeft size={22} /></button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-extrabold tracking-tight">{m.name}</h1>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span className="rounded-md px-2 py-0.5 text-xs font-bold text-white" style={{ background: z?.color }}>{z?.code}</span>
            {m.code && <span className="font-mono">{m.code}</span>}
            {!m.active && <span className="font-bold text-amber-600">Inactive</span>}
          </div>
        </div>
        <button className="btn-ghost !min-h-[44px] !px-2.5" onClick={() => setEdit(true)} aria-label="Modifier"><Pencil size={20} /></button>
        <Link to={`/ecart/nouveau?machine=${m.id}`} className="btn-primary shrink-0"><ClipboardPlus size={20} /><span className="hidden sm:inline">Écart</span></Link>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <Kpi label="Total écarts" value={s.total} icon={<ListChecks size={18} />} tone="blue" />
        <Kpi label="Non clôturés" value={s.ouverts + s.enCours} icon={<AlertTriangle size={18} />} tone="amber" />
        <Kpi label="Majeurs" value={s.majeurs} icon={<AlertOctagon size={18} />} tone="red" />
        <Kpi label="En retard" value={s.retard} icon={<Clock size={18} />} tone="red" />
      </div>

      {s.total > 0 && (
        <div className="mb-4 grid grid-cols-1 gap-3 lg:grid-cols-2 [&>*]:min-w-0">
          <section className="card p-4">
            <h2 className="mb-3 font-bold">Par catégorie</h2>
            <div className="space-y-2.5">
              {s.byCat.map((c) => (
                <div key={c.id}>
                  <div className="mb-1 flex justify-between text-sm"><span className="font-semibold">{c.name}</span><b>{c.value}</b></div>
                  <Progress value={(c.value / s.byCat[0].value) * 100} color={c.color} />
                </div>
              ))}
            </div>
          </section>
          <section className="card p-4">
            <h2 className="mb-3 font-bold">Par référentiel</h2>
            <div className="space-y-2.5">
              {s.byRef.map((r) => (
                <div key={r.id}>
                  <div className="mb-1 flex justify-between text-sm"><span className="font-semibold">{r.label}</span><b>{r.value}</b></div>
                  <Progress value={s.total ? (r.value / s.total) * 100 : 0} color={r.color} />
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-2 text-sm">
              <CheckCircle2 size={18} className="text-emerald-600" />Taux de clôture : <b>{pct(s.tauxCloture)}</b>
            </div>
          </section>
        </div>
      )}

      <div className="mb-3 flex gap-2">
        <button className={tab === 'ouverts' ? 'chip-on' : 'chip-off'} onClick={() => setTab('ouverts')}>Non clôturés ({s.ouverts + s.enCours})</button>
        <button className={tab === 'tous' ? 'chip-on' : 'chip-off'} onClick={() => setTab('tous')}>Historique ({s.total})</button>
      </div>
      {shown.length === 0 ? (
        <Empty icon={<CheckCircle2 size={40} />} title={tab === 'ouverts' ? 'Aucun écart ouvert' : 'Aucun écart'} />
      ) : (
        <div className="grid grid-cols-1 gap-2 lg:grid-cols-2 [&>*]:min-w-0">{shown.map((e) => <EcartCard key={e.id} e={e} data={data} />)}</div>
      )}
      {edit && <MachineModal machine={m} onClose={() => setEdit(false)} />}
    </div>
  );
}
