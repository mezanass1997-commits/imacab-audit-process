import { AlertOctagon, AlertTriangle, CheckCircle2, ClipboardPlus, Clock, Factory, ListChecks, MapPin } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { EcartCard } from '../components/EcartCard';
import { FiltersBar, periodLabel } from '../components/FiltersBar';
import { Empty, Kpi, PageTitle, Progress } from '../components/ui';
import { GRAVITES, STATUTS } from '../lib/constants';
import { searchText, useData } from '../lib/data';
import { applyFilters, isLate, useStoredFilters } from '../lib/filters';
import { computeStats } from '../lib/stats';
import { monthLabel, pct } from '../lib/utils';

const tooltipStyle = { borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 13 };

export default function Dashboard() {
  const data = useData();
  const nav = useNavigate();
  const [f, setF] = useStoredFilters('iap-dash-filters');
  if (data.loading) return <div className="py-20 text-center text-slate-400">Chargement…</div>;

  const list = applyFilters(data.ecarts, f, (e) => searchText(e, data));
  const s = computeStats(list, data);
  const machine = f.machineId && f.machineId !== '__zone__' ? data.machineMap.get(f.machineId) : undefined;
  const zone = f.zoneId ? data.zoneMap.get(f.zoneId) : undefined;
  const scope = machine ? machine.name : zone ? `Zone ${zone.code}` : 'Toutes les zones';
  const prioritaires = list
    .filter((e) => e.statut !== 'cloture' && (e.gravite === 'majeur' || isLate(e)))
    .slice(0, 5);
  const goList = (p: Partial<typeof f>) => {
    sessionStorage.setItem('iap-list-filters', JSON.stringify({ ...f, ...p }));
    nav('/ecarts');
  };

  return (
    <div>
      <PageTitle
        title="Tableau de bord"
        sub={<>{scope} · {periodLabel(f)}</>}
        right={<Link to="/ecart/nouveau" className="btn-primary shrink-0"><ClipboardPlus size={20} /><span className="sm:hidden">Écart</span><span className="hidden sm:inline">Nouvel écart</span></Link>}
      />
      <FiltersBar filters={f} onChange={setF} data={data} />

      {data.machines.length === 0 && (
        <div className="mb-4">
          <Empty icon={<Factory size={40} />} title="Bienvenue"
            text="Les zones IND, THS, DOM, PVC, MT et COR sont prêtes. Ajoutez vos machines pour commencer la saisie des écarts."
            action={<Link to="/machines" className="btn-primary">Ajouter les machines</Link>} />
        </div>
      )}

      <div className="mb-4 grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <Kpi label="Total écarts" value={s.total} icon={<ListChecks size={18} />} tone="blue" sub="Voir la liste" onClick={() => goList({})} />
        <Kpi label="Non clôturés" value={s.ouverts + s.enCours} icon={<AlertTriangle size={18} />} tone="amber"
          sub={`${s.ouverts} ouvert(s) · ${s.enCours} en cours`} onClick={() => goList({ statut: 'non_cloture' })} />
        <Kpi label="Majeurs" value={s.majeurs} icon={<AlertOctagon size={18} />} tone="red"
          sub={pct(s.total ? (s.majeurs / s.total) * 100 : 0) + ' du total'} onClick={() => goList({ gravite: 'majeur' })} />
        <Kpi label="En retard" value={s.retard} icon={<Clock size={18} />} tone="red" sub="délai dépassé" onClick={() => goList({ statut: 'retard' })} />
        <Kpi label="Taux de clôture" value={pct(s.tauxCloture)} icon={<CheckCircle2 size={18} />} tone={s.tauxCloture >= 80 ? 'green' : 'blue'}
          sub={<Progress value={s.tauxCloture} className="mt-1" />} />
        <Kpi label="Sans action" value={s.sansAction} icon={<AlertTriangle size={18} />} tone="amber" sub="écarts sans action définie" />
        <Kpi label="Zone la + concernée" value={<span className="block truncate text-lg">{s.topZone?.name ?? '—'}</span>} icon={<MapPin size={18} />}
          sub={s.topZone ? `${s.topZone.total} écart(s) · ${pct((s.topZone.total / s.total) * 100)}` : 'Aucun écart'}
          onClick={s.topZone ? () => setF({ ...f, zoneId: s.topZone!.id, machineId: '' }) : undefined} />
        <Kpi label="Machine la + concernée" value={<span className="block truncate text-lg">{s.topMachine?.name ?? '—'}</span>} icon={<Factory size={18} />} tone="red"
          sub={s.topMachine ? `${s.topMachine.total} écart(s) · ${pct(s.topMachine.pct)}` : 'Aucun écart machine'}
          onClick={s.topMachine ? () => nav(`/machines/${s.topMachine!.id}`) : undefined} />
      </div>

      {s.total === 0 ? (
        <Empty icon={<ListChecks size={40} />} title="Aucun écart" text="Aucun écart ne correspond aux filtres sélectionnés." />
      ) : (
        <>
          <div className="mb-3 grid grid-cols-1 gap-3 lg:grid-cols-2 [&>*]:min-w-0">
            {!zone && (
              <section className="card p-4">
                <h2 className="mb-3 font-bold">Écarts par zone</h2>
                <div className="h-64">
                  <ResponsiveContainer>
                    <BarChart data={s.byZone} margin={{ left: -20, right: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b833" />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fontWeight: 700 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#94a3b822' }} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      {GRAVITES.map((g, i) => (
                        <Bar key={g.id} dataKey={g.id} name={g.label} stackId="a" fill={g.color} radius={i === GRAVITES.length - 1 ? [6, 6, 0, 0] : 0}
                          onClick={(d: { id?: string }) => d.id && setF({ ...f, zoneId: d.id, machineId: '' })} className="cursor-pointer" />
                      ))}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            )}

            <section className="card p-4">
              <h2 className="mb-3 font-bold">Par référentiel</h2>
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="h-40 w-40 shrink-0 sm:h-48 sm:w-48">
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie data={s.byRef.filter((r) => r.value)} dataKey="value" nameKey="label" innerRadius="58%" outerRadius="98%" paddingAngle={2}>
                        {s.byRef.filter((r) => r.value).map((r) => <Cell key={r.id} fill={r.color} />)}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  {s.byRef.map((r) => (
                    <button key={r.id} className="flex w-full items-center gap-2 text-left text-sm" onClick={() => setF({ ...f, referentiel: f.referentiel === r.id ? '' : r.id })}>
                      <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: r.color }} />
                      <span className="flex-1 truncate font-semibold">ISO {r.id}<span className="hidden font-normal text-slate-500 sm:inline"> · {r.name}</span></span>
                      <span className="font-bold tabular-nums">{r.value}</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section className="card p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-bold">{machine ? 'Machine sélectionnée' : 'Top machines'}</h2>
                {s.zoneOnly > 0 && <span className="text-xs font-semibold text-slate-500">{s.zoneOnly} écart(s) sur zone</span>}
              </div>
              {s.byMachine.length === 0 ? (
                <div className="py-6 text-center text-sm text-slate-500">Aucun écart rattaché à une machine.</div>
              ) : (
                <div className="space-y-2.5">
                  {s.byMachine.slice(0, 10).map((m) => (
                    <Link key={m.id} to={`/machines/${m.id}`} className="block">
                      <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                        <span className="truncate font-semibold">{m.name} <span className="text-xs text-slate-400">{m.zone}</span></span>
                        <span className="shrink-0 tabular-nums"><b>{m.total}</b>{m.ouverts > 0 && <span className="text-xs text-amber-600"> · {m.ouverts} ouv.</span>}</span>
                      </div>
                      <Progress value={(m.total / s.byMachine[0].total) * 100} color="#dc2626" />
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="card p-4">
              <h2 className="mb-3 font-bold">Par catégorie</h2>
              <div className="space-y-2.5">
                {s.byCat.map((c) => (
                  <button key={c.id} className="block w-full text-left" onClick={() => setF({ ...f, categoryId: f.categoryId === c.id ? '' : c.id })}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                      <span className="truncate font-semibold">{c.name}</span>
                      <span className="shrink-0 tabular-nums"><b>{c.value}</b> <span className="text-xs text-slate-400">{pct((c.value / s.total) * 100)}</span></span>
                    </div>
                    <Progress value={(c.value / s.byCat[0].value) * 100} color={c.color} />
                  </button>
                ))}
              </div>
            </section>

            <section className="card p-4">
              <h2 className="mb-3 font-bold">Statut des écarts</h2>
              <div className="mb-3 flex h-4 overflow-hidden rounded-full bg-slate-200 dark:bg-ink-700">
                {STATUTS.map((st) => {
                  const v = st.id === 'ouvert' ? s.ouverts : st.id === 'en_cours' ? s.enCours : s.clotures;
                  return v ? <div key={st.id} style={{ width: `${(v / s.total) * 100}%`, background: st.color }} /> : null;
                })}
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                {STATUTS.map((st) => {
                  const v = st.id === 'ouvert' ? s.ouverts : st.id === 'en_cours' ? s.enCours : s.clotures;
                  return (
                    <button key={st.id} onClick={() => goList({ statut: st.id })} className="rounded-xl bg-slate-50 p-2 dark:bg-ink-850">
                      <div className="text-xl font-extrabold tabular-nums" style={{ color: st.color }}>{v}</div>
                      <div className="text-xs font-semibold text-slate-500">{st.label}</div>
                    </button>
                  );
                })}
              </div>
            </section>

            {s.byMonth.length > 1 && (
              <section className="card p-4">
                <h2 className="mb-3 font-bold">Évolution mensuelle</h2>
                <div className="h-56">
                  <ResponsiveContainer>
                    <ComposedChart data={s.byMonth.map((m) => ({ ...m, label: monthLabel(m.month) }))} margin={{ left: -20, right: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b833" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="total" name="Écarts" fill="#2b7de9" radius={[6, 6, 0, 0]} />
                      <Line dataKey="clotures" name="Clôturés" stroke="#059669" strokeWidth={2.5} dot={{ r: 3 }} />
                      <Line dataKey="majeurs" name="Majeurs" stroke="#dc2626" strokeWidth={2} strokeDasharray="4 3" dot={false} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </section>
            )}
          </div>

          {prioritaires.length > 0 && (
            <section className="mb-3">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-bold">Écarts prioritaires <span className="text-sm font-semibold text-slate-500">(majeurs ou en retard)</span></h2>
                <button className="text-sm font-bold text-brand-600" onClick={() => goList({ statut: 'non_cloture' })}>Tout voir</button>
              </div>
              <div className="grid grid-cols-1 gap-2 lg:grid-cols-2 [&>*]:min-w-0">
                {prioritaires.map((e) => <EcartCard key={e.id} e={e} data={data} />)}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
