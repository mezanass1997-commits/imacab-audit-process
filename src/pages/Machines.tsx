import { ChevronRight, Download, Factory, FileSpreadsheet, ListPlus, Loader2, Pencil, Plus, Search, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Confirm, Empty, Modal, PageTitle, Toast } from '../components/ui';
import { ZONE_COLORS } from '../lib/constants';
import { db, uid } from '../lib/db';
import { useData } from '../lib/data';
import type { Machine, Zone } from '../lib/types';
import { applyMachinesImport, exportMachinesExcel, readMachinesExcel, type ImportPreview } from '../lib/machinesExcel';
import { saveFile, stamp } from '../lib/share';
import { cx, norm } from '../lib/utils';

export default function Machines() {
  const data = useData();
  const [zoneId, setZoneId] = useState('');
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState<Machine | null>(null);
  const [bulk, setBulk] = useState(false);
  const [zoneEdit, setZoneEdit] = useState<Zone | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 3000);
  };
  const doExport = async (template: boolean) => {
    const blob = await exportMachinesExcel(data.zones, data.machines, template);
    await saveFile(blob, template ? 'Modele_Machines.xlsx' : `Machines_${stamp()}.xlsx`);
  };
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    try {
      setPreview(await readMachinesExcel(f, data.zones, data.machines));
    } catch (err) {
      flash('Fichier illisible : ' + (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (data.loading) return <div className="py-20 text-center text-slate-400">Chargement…</div>;
  const open = new Map<string, number>();
  const total = new Map<string, number>();
  for (const e of data.ecarts) {
    if (!e.machineId) continue;
    total.set(e.machineId, (total.get(e.machineId) ?? 0) + 1);
    if (e.statut !== 'cloture') open.set(e.machineId, (open.get(e.machineId) ?? 0) + 1);
  }
  const zoneOpen = (zid: string) => data.ecarts.filter((e) => e.zoneId === zid && e.statut !== 'cloture').length;
  const list = data.machines.filter((m) => (!zoneId || m.zoneId === zoneId) && (!q || norm(m.name + ' ' + m.code).includes(norm(q))));

  return (
    <div>
      <PageTitle title="Zones & machines" sub={`${data.zones.length} zones · ${data.machines.length} machines`}
        right={
          <div className="flex shrink-0 gap-2">
            <button className="btn-secondary" aria-label="Ajout en masse" onClick={() => setBulk(true)}><ListPlus size={18} /><span className="hidden sm:inline">Ajout en masse</span></button>
            <button className="btn-primary" aria-label="Nouvelle machine" onClick={() => setEdit({ id: '', code: '', name: '', zoneId: zoneId || data.zones[0]?.id || '', active: true })}><Plus size={18} /><span className="hidden sm:inline">Machine</span></button>
          </div>
        } />

      <div className="mb-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {data.zones.map((z) => {
          const n = data.machines.filter((m) => m.zoneId === z.id).length;
          const o = zoneOpen(z.id);
          const on = zoneId === z.id;
          return (
            <button key={z.id} onClick={() => setZoneId(on ? '' : z.id)}
              className={cx('card relative p-3 text-left transition', on && 'ring-2')} style={on ? { borderColor: z.color, boxShadow: `0 0 0 2px ${z.color}` } : undefined}>
              <div className="flex items-center justify-between">
                <span className="text-lg font-extrabold" style={{ color: z.color }}>{z.code}</span>
                <span role="button" className="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-ink-800" onClick={(ev) => { ev.stopPropagation(); setZoneEdit(z); }} aria-label="Modifier la zone"><Pencil size={14} /></span>
              </div>
              {z.name !== z.code && <div className="truncate text-xs font-semibold text-slate-500">{z.name}</div>}
              <div className="mt-1 text-xs text-slate-500">{n} machine(s)</div>
              {o > 0 && <div className="text-xs font-bold text-amber-600">{o} écart(s) ouvert(s)</div>}
            </button>
          );
        })}
      </div>

      <div className="mb-3 grid grid-cols-3 gap-2">
        <button className="btn-secondary !min-h-[44px] !px-2 text-sm" disabled={busy} onClick={() => fileRef.current?.click()}>
          {busy ? <Loader2 size={17} className="animate-spin" /> : <Upload size={17} />}Importer Excel
        </button>
        <button className="btn-secondary !min-h-[44px] !px-2 text-sm" disabled={!data.machines.length} onClick={() => doExport(false)}>
          <Download size={17} />Exporter Excel
        </button>
        <button className="btn-secondary !min-h-[44px] !px-2 text-sm" onClick={() => doExport(true)}>
          <FileSpreadsheet size={17} />Modèle
        </button>
      </div>
      <input ref={fileRef} type="file" className="hidden"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />

      {zoneId && (
        <div className="mb-3 flex flex-wrap gap-2">
          <Link to={`/ecart/nouveau?zone=${zoneId}`} className="btn-secondary !min-h-[40px] text-sm">+ Écart sur la zone {data.zoneMap.get(zoneId)?.code}</Link>
        </div>
      )}

      <div className="relative mb-3">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input className="input !pl-10" placeholder="Rechercher une machine" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {list.length === 0 ? (
        <Empty icon={<Factory size={40} />} title="Aucune machine" text="Ajoutez les machines une par une ou en masse (une machine par ligne)."
          action={<button className="btn-primary" onClick={() => setBulk(true)}><ListPlus size={18} />Ajout en masse</button>} />
      ) : (
        <div className="card divide-y divide-slate-100 dark:divide-ink-800">
          {list.map((m) => {
            const z = data.zoneMap.get(m.zoneId);
            return (
              <Link key={m.id} to={`/machines/${m.id}`} className={cx('flex items-center gap-3 px-4 py-3', !m.active && 'opacity-50')}>
                <span className="w-12 shrink-0 rounded-md py-0.5 text-center text-xs font-bold text-white" style={{ background: z?.color ?? '#64748b' }}>{z?.code ?? '?'}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{m.name}</div>
                  {m.code && <div className="font-mono text-xs text-slate-400">{m.code}</div>}
                </div>
                <div className="shrink-0 text-right text-xs">
                  <div className="font-bold">{total.get(m.id) ?? 0} écart(s)</div>
                  {(open.get(m.id) ?? 0) > 0 && <div className="font-bold text-amber-600">{open.get(m.id)} ouvert(s)</div>}
                </div>
                <ChevronRight size={18} className="shrink-0 text-slate-400" />
              </Link>
            );
          })}
        </div>
      )}

      {edit && <MachineModal key={edit.id || 'new'} machine={edit} onClose={() => setEdit(null)} />}
      <BulkModal open={bulk} onClose={() => setBulk(false)} defaultZone={zoneId || data.zones[0]?.id || ''} />
      {preview && (
        <ImportModal preview={preview} onClose={() => setPreview(null)}
          onDone={(n) => { setPreview(null); flash(n); }} />
      )}
      <Toast msg={toast} />
      {zoneEdit && <ZoneModal key={zoneEdit.id} zone={zoneEdit} onClose={() => setZoneEdit(null)} />}
    </div>
  );
}

export function MachineModal({ machine, onClose }: { machine: Machine; onClose: () => void }) {
  const data = useData();
  const [m, setM] = useState<Machine>(machine);
  const [del, setDel] = useState(false);
  const [err, setErr] = useState('');
  const used = data.ecarts.filter((e) => e.machineId === m.id).length;

  const save = async () => {
    if (!m.name.trim()) return setErr('Le nom est obligatoire');
    if (!m.zoneId) return setErr('Choisir une zone');
    const dup = data.machines.find((x) => x.id !== m.id && norm(x.name) === norm(m.name) && x.zoneId === m.zoneId);
    if (dup) return setErr('Une machine porte déjà ce nom dans cette zone');
    const rec = { ...m, name: m.name.trim(), code: m.code.trim(), id: m.id || uid() };
    await db.transaction('rw', db.machines, db.ecarts, async () => {
      await db.machines.put(rec);
      // Si la machine change de zone, ses écarts suivent
      if (m.id) await db.ecarts.where('machineId').equals(m.id).modify({ zoneId: rec.zoneId });
    });
    setErr('');
    onClose();
  };

  return (
    <>
      <Modal open onClose={onClose} title={m.id ? 'Modifier la machine' : 'Nouvelle machine'}
        footer={<>
          {m.id && <button className="btn-danger" onClick={() => setDel(true)}>Supprimer</button>}
          <button className="btn-secondary flex-1" onClick={onClose}>Annuler</button>
          <button className="btn-primary flex-1" onClick={save}>Enregistrer</button>
        </>}>
        <div className="space-y-3">
          {err && <div className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{err}</div>}
          <div>
            <label className="label">Nom *</label>
            <input className="input" value={m.name} onChange={(e) => setM({ ...m, name: e.target.value })} placeholder="Ex. Gaineuse 1" autoFocus />
          </div>
          <div>
            <label className="label">Code / ID machine</label>
            <input className="input" value={m.code} onChange={(e) => setM({ ...m, code: e.target.value })} placeholder="Ex. G1" />
          </div>
          <div>
            <label className="label">Zone *</label>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {data.zones.map((z) => (
                <button key={z.id} onClick={() => setM({ ...m, zoneId: z.id })}
                  className={cx('min-h-[44px] rounded-xl border-2 font-extrabold', m.zoneId === z.id ? 'text-white' : 'border-slate-200 dark:border-ink-700')}
                  style={m.zoneId === z.id ? { background: z.color, borderColor: z.color } : { color: z.color }}>{z.code}</button>
              ))}
            </div>
          </div>
          <div>
            <label className="label">Description</label>
            <input className="input" value={m.description ?? ''} onChange={(e) => setM({ ...m, description: e.target.value })} />
          </div>
          <label className="flex items-center gap-3 font-semibold">
            <input type="checkbox" className="h-5 w-5" checked={m.active} onChange={(e) => setM({ ...m, active: e.target.checked })} />
            Machine active
          </label>
        </div>
      </Modal>
      <Confirm open={del} onClose={() => setDel(false)} danger title="Supprimer la machine ?" confirmLabel="Supprimer"
        text={used > 0 ? <>Cette machine a <b>{used} écart(s)</b>. Ils seront conservés et rattachés à la zone. Pour garder l'historique, préférez <b>désactiver</b> la machine.</> : 'Cette action est définitive.'}
        onConfirm={async () => {
          await db.transaction('rw', db.machines, db.ecarts, async () => {
            await db.ecarts.where('machineId').equals(m.id).modify({ machineId: null });
            await db.machines.delete(m.id);
          });
          onClose();
        }} />
    </>
  );
}

function BulkModal({ open, onClose, defaultZone }: { open: boolean; onClose: () => void; defaultZone: string }) {
  const data = useData();
  const [zone, setZone] = useState(defaultZone);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  if (!open) return null;
  const z = zone || defaultZone;
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

  const save = async () => {
    const existing = new Set(data.machines.filter((m) => m.zoneId === z).map((m) => norm(m.name)));
    const recs: Machine[] = [];
    for (const l of lines) {
      // Format accepté : "Nom" ou "Code ; Nom"
      const [a, b] = l.split(/[;\t]/).map((s) => s.trim());
      const name = b || a;
      const code = b ? a : '';
      if (existing.has(norm(name))) continue;
      existing.add(norm(name));
      recs.push({ id: uid(), code, name, zoneId: z, active: true });
    }
    await db.machines.bulkAdd(recs);
    setMsg(`${recs.length} machine(s) ajoutée(s)` + (lines.length - recs.length ? `, ${lines.length - recs.length} doublon(s) ignoré(s)` : ''));
    setText('');
  };

  return (
    <Modal open onClose={() => { setMsg(''); onClose(); }} title="Ajout de machines en masse"
      footer={<>
        <button className="btn-secondary flex-1" onClick={() => { setMsg(''); onClose(); }}>Fermer</button>
        <button className="btn-primary flex-1" disabled={!lines.length} onClick={save}>Ajouter {lines.length || ''}</button>
      </>}>
      <div className="space-y-3">
        {msg && <div className="rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">{msg}</div>}
        <div>
          <label className="label">Zone</label>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {data.zones.map((zz) => (
              <button key={zz.id} onClick={() => setZone(zz.id)}
                className={cx('min-h-[44px] rounded-xl border-2 font-extrabold', z === zz.id ? 'text-white' : 'border-slate-200 dark:border-ink-700')}
                style={z === zz.id ? { background: zz.color, borderColor: zz.color } : { color: zz.color }}>{zz.code}</button>
            ))}
          </div>
        </div>
        <div>
          <label className="label">Une machine par ligne <span className="font-normal text-slate-400">(ou « Code ; Nom »)</span></label>
          <textarea className="input min-h-[200px] font-mono text-sm" value={text} onChange={(e) => setText(e.target.value)}
            placeholder={'Gaineuse 1\nGaineuse 2\nMonosil 1\nTR1 ; Troester 1'} />
        </div>
      </div>
    </Modal>
  );
}

function ZoneModal({ zone, onClose }: { zone: Zone; onClose: () => void }) {
  const [z, setZ] = useState<Zone>(zone);
  return (
    <Modal open onClose={onClose} title={`Zone ${zone.code}`}
      footer={<>
        <button className="btn-secondary flex-1" onClick={onClose}>Annuler</button>
        <button className="btn-primary flex-1" onClick={async () => { await db.zones.put({ ...z, code: z.code.trim() || zone.code, name: z.name.trim() || z.code }); onClose(); }}>Enregistrer</button>
      </>}>
      <div className="space-y-3">
        <div>
          <label className="label">Code</label>
          <input className="input" value={z.code} onChange={(e) => setZ({ ...z, code: e.target.value.toUpperCase() })} />
        </div>
        <div>
          <label className="label">Libellé</label>
          <input className="input" value={z.name} onChange={(e) => setZ({ ...z, name: e.target.value })} placeholder="Ex. Énergie Moyenne Tension" />
        </div>
        <div>
          <label className="label">Couleur</label>
          <div className="flex flex-wrap gap-2">
            {ZONE_COLORS.map((c) => (
              <button key={c} onClick={() => setZ({ ...z, color: c })} className={cx('h-10 w-10 rounded-full', z.color === c && 'ring-4 ring-offset-2 ring-slate-400')} style={{ background: c }} aria-label={c} />
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}

function ImportModal({ preview: p, onClose, onDone }: { preview: ImportPreview; onClose: () => void; onDone: (msg: string) => void }) {
  const [saving, setSaving] = useState(false);
  const nothing = !p.toAdd.length && !p.toUpdate.length;
  const byZone = new Map<string, number>();
  p.toAdd.forEach((r) => byZone.set(r.zone, (byZone.get(r.zone) ?? 0) + 1));
  return (
    <Modal open onClose={onClose} title="Import des machines"
      footer={<>
        <button className="btn-secondary flex-1" onClick={onClose}>Annuler</button>
        <button className="btn-primary flex-1" disabled={nothing || saving} onClick={async () => {
          setSaving(true);
          await applyMachinesImport(p);
          onDone(`${p.toAdd.length} machine(s) ajoutée(s)` + (p.toUpdate.length ? `, ${p.toUpdate.length} mise(s) à jour` : '') + (p.newZones.length ? `, ${p.newZones.length} zone(s) créée(s)` : '') + ' ✓');
        }}>Importer</button>
      </>}>
      <div className="space-y-3 text-sm">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-emerald-50 p-2 dark:bg-emerald-500/10"><div className="text-xl font-extrabold text-emerald-700">{p.toAdd.length}</div>Nouvelles</div>
          <div className="rounded-xl bg-brand-50 p-2 dark:bg-brand-500/10"><div className="text-xl font-extrabold text-brand-700">{p.toUpdate.length}</div>Mises à jour</div>
          <div className="rounded-xl bg-slate-100 p-2 dark:bg-ink-800"><div className="text-xl font-extrabold text-slate-600">{p.duplicates}</div>Déjà présentes</div>
        </div>
        {p.newZones.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 font-semibold text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300">
            Nouvelles zones créées automatiquement : {p.newZones.join(', ')}
          </div>
        )}
        {p.errors.length > 0 && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-red-700 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300">
            {p.errors.slice(0, 8).map((e) => <div key={e}>• {e}</div>)}
            {p.errors.length > 8 && <div>… et {p.errors.length - 8} autre(s)</div>}
          </div>
        )}
        {p.toAdd.length > 0 && (
          <div>
            <div className="label">Machines à ajouter par zone</div>
            <div className="flex flex-wrap gap-1.5">
              {[...byZone.entries()].map(([z, n]) => <span key={z} className="rounded-md bg-slate-100 px-2 py-1 font-bold dark:bg-ink-800">{z} : {n}</span>)}
            </div>
            <div className="mt-2 max-h-56 overflow-y-auto rounded-xl border border-slate-200 dark:border-ink-700">
              <table className="w-full text-left">
                <thead className="sticky top-0 bg-ink-900 text-white"><tr><th className="px-3 py-1.5">ZONE</th><th className="px-3 py-1.5">MACHINE</th><th className="px-3 py-1.5">CODE</th></tr></thead>
                <tbody>
                  {p.toAdd.map((r) => (
                    <tr key={r.zone + r.machine} className="border-t border-slate-100 dark:border-ink-800">
                      <td className="px-3 py-1.5 font-bold">{r.zone}</td><td className="px-3 py-1.5">{r.machine}</td><td className="px-3 py-1.5 font-mono text-xs">{r.code}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        {nothing && !p.errors.length && <div className="text-center text-slate-500">Toutes les machines du fichier existent déjà.</div>}
      </div>
    </Modal>
  );
}
