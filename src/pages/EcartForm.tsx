import { ArrowLeft, Camera, Check, ImagePlus, Save, Search, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PhotoThumb, PhotoViewer } from '../components/Photo';
import { Confirm, Toast } from '../components/ui';
import { CATEGORIES, GRAVITES, REFERENTIELS, STATUTS, catById } from '../lib/constants';
import { db, deleteEcart, nextRef, savePhoto, setSetting, uid } from '../lib/db';
import { useData } from '../lib/data';
import type { ActionType, Ecart, Gravite, Referentiel, Statut } from '../lib/types';
import { cx, norm, nowTime, today } from '../lib/utils';

type Draft = Omit<Ecart, 'id' | 'ref' | 'createdAt' | 'updatedAt'>;

const blank = (p: Partial<Draft> = {}): Draft => ({
  date: today(), heure: nowTime(), zoneId: '', machineId: null, auditeur: '',
  referentiel: '9001', clause: '', categoryId: '', titre: '', description: '', gravite: 'mineur',
  photoIds: [], action: '', actionType: '', responsable: '', delai: '', statut: 'ouvert',
  dateCloture: '', commentaireCloture: '', ...p,
});

function Section({ n, title, children, right }: { n?: number; title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <section className="card p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-bold">
          {n !== undefined && <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-600 text-xs font-extrabold text-white">{n}</span>}
          {title}
        </h2>
        {right}
      </div>
      {children}
    </section>
  );
}

export default function EcartForm() {
  const { id } = useParams();
  const isNew = !id || id === 'nouveau';
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const data = useData();

  const [d, setD] = useState<Draft | null>(isNew ? null : null);
  const [existing, setExisting] = useState<Ecart | null>(null);
  const [mq, setMq] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [viewer, setViewer] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const addedPhotos = useRef<string[]>([]);
  const removedPhotos = useRef<string[]>([]);
  const saved = useRef(false);
  const camRef = useRef<HTMLInputElement>(null);
  const galRef = useRef<HTMLInputElement>(null);

  // Initialisation
  useEffect(() => {
    if (data.loading) return;
    if (isNew) {
      if (d) return;
      const machineId = sp.get('machine');
      const m = machineId ? data.machineMap.get(machineId) : undefined;
      setD(blank({ auditeur: data.auditeur, zoneId: m?.zoneId ?? sp.get('zone') ?? '', machineId: m?.id ?? null }));
    } else if (!existing) {
      db.ecarts.get(id!).then((e) => {
        if (!e) return nav('/ecarts', { replace: true });
        setExisting(e);
        const { id: _i, ref: _r, createdAt: _c, updatedAt: _u, ...rest } = e;
        setD(rest);
      });
    }
  }, [data.loading, isNew, id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Nettoyage des photos ajoutées si on quitte sans enregistrer
  useEffect(() => () => {
    if (!saved.current && addedPhotos.current.length) db.photos.bulkDelete(addedPhotos.current);
  }, []);

  const machines = useMemo(() => {
    if (!d?.zoneId) return [];
    const q = norm(mq);
    return data.machines.filter((m) => m.zoneId === d.zoneId && (m.active || m.id === d.machineId) && (!q || norm(m.name + ' ' + m.code).includes(q)));
  }, [data.machines, d?.zoneId, d?.machineId, mq]);

  if (!d) return <div className="py-20 text-center text-slate-400">Chargement…</div>;

  const set = (p: Partial<Draft>) => setD((x) => (x ? { ...x, ...p } : x));
  const cat = d.categoryId ? catById(d.categoryId) : null;
  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 2200);
  };

  const pickCategory = (cid: string) => {
    const c = catById(cid);
    set({ categoryId: cid, referentiel: c.referentiel, clause: d.clause && d.categoryId === cid ? d.clause : c.clause });
  };

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const ids: string[] = [];
    for (const f of Array.from(files)) {
      const pid = await savePhoto(f);
      ids.push(pid);
      addedPhotos.current.push(pid);
    }
    setD((x) => (x ? { ...x, photoIds: [...x.photoIds, ...ids] } : x));
  };

  const removePhoto = (pid: string) => {
    removedPhotos.current.push(pid);
    set({ photoIds: d.photoIds.filter((p) => p !== pid) });
  };

  const validate = () => {
    const errs: string[] = [];
    if (!d.zoneId) errs.push('Choisir une zone');
    if (!d.categoryId) errs.push('Choisir une catégorie');
    if (!d.titre.trim()) errs.push("Saisir l'intitulé de l'écart");
    setErrors(errs);
    if (errs.length) window.scrollTo({ top: 0, behavior: 'smooth' });
    return errs.length === 0;
  };

  const save = async (again: boolean) => {
    if (!validate() || saving) return;
    setSaving(true);
    try {
      const now = Date.now();
      const clean: Draft = {
        ...d,
        titre: d.titre.trim(),
        dateCloture: d.statut === 'cloture' ? d.dateCloture || today() : '',
      };
      if (removedPhotos.current.length) await db.photos.bulkDelete(removedPhotos.current);
      if (d.auditeur && d.auditeur !== data.auditeur) await setSetting('auditeur', d.auditeur);
      if (existing) {
        await db.ecarts.put({ ...existing, ...clean, updatedAt: now });
      } else {
        await db.ecarts.add({ ...clean, id: uid(), ref: await nextRef(d.date), createdAt: now, updatedAt: now });
      }
      saved.current = true;
      if (again) {
        saved.current = false;
        addedPhotos.current = [];
        removedPhotos.current = [];
        setD(blank({ auditeur: d.auditeur, zoneId: d.zoneId, machineId: d.machineId, date: d.date }));
        setErrors([]);
        window.scrollTo({ top: 0 });
        flash('Écart enregistré ✓');
      } else {
        nav(-1);
      }
    } finally {
      setSaving(false);
    }
  };

  const quickStatus = async (s: Statut) => {
    set({ statut: s, dateCloture: s === 'cloture' ? d.dateCloture || today() : '' });
  };

  const zoneMachinesCount = d.zoneId ? data.machines.filter((m) => m.zoneId === d.zoneId).length : 0;
  let step = 0;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-3 flex items-center gap-2">
        <button className="btn-ghost !min-h-[44px] !px-2.5" onClick={() => nav(-1)} aria-label="Retour"><ArrowLeft size={22} /></button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-extrabold tracking-tight">{existing ? existing.ref : 'Nouvel écart'}</h1>
          {existing && <div className="text-xs text-slate-500">Créé le {new Date(existing.createdAt).toLocaleString('fr-FR')}</div>}
        </div>
        {existing && <button className="btn-ghost !min-h-[44px] !px-2.5 !text-red-600" onClick={() => setConfirmDel(true)} aria-label="Supprimer"><Trash2 size={20} /></button>}
      </div>

      {errors.length > 0 && (
        <div className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300">
          {errors.map((e) => <div key={e}>• {e}</div>)}
        </div>
      )}

      <div className="space-y-3">
        {/* 1. Cible */}
        <Section n={++step} title="Zone / Machine">
          <div className="mb-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {data.zones.map((z) => (
              <button key={z.id} onClick={() => set({ zoneId: z.id, machineId: null })}
                className={cx('min-h-[52px] rounded-xl border-2 text-base font-extrabold transition', d.zoneId === z.id ? 'text-white' : 'border-slate-200 bg-white dark:border-ink-700 dark:bg-ink-850')}
                style={d.zoneId === z.id ? { background: z.color, borderColor: z.color } : { color: z.color }}>
                {z.code}
              </button>
            ))}
          </div>
          {d.zoneId && (
            <>
              <div className="mb-2 flex items-center gap-2">
                <button className={!d.machineId ? 'chip-on' : 'chip-off'} onClick={() => set({ machineId: null })}>
                  Zone entière
                </button>
                {zoneMachinesCount > 6 && (
                  <div className="relative flex-1">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input className="input !py-2 !pl-9" placeholder="Chercher une machine" value={mq} onChange={(e) => setMq(e.target.value)} />
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {machines.map((m) => (
                  <button key={m.id} className={d.machineId === m.id ? 'chip-on' : 'chip-off'} onClick={() => set({ machineId: m.id })}>{m.name}</button>
                ))}
                {zoneMachinesCount === 0 && <div className="text-sm text-slate-500">Aucune machine dans cette zone — l'écart sera rattaché à la zone.</div>}
              </div>
            </>
          )}
        </Section>

        {/* 2. Constat */}
        <Section n={++step} title="Constat">
          <label className="label">Catégorie *</label>
          <div className="mb-3 flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button key={c.id} onClick={() => pickCategory(c.id)}
                className={cx('chip', d.categoryId === c.id ? 'text-white' : 'border-slate-300 bg-white text-slate-700 dark:border-ink-700 dark:bg-ink-850 dark:text-slate-300')}
                style={d.categoryId === c.id ? { background: c.color, borderColor: c.color } : undefined}>
                {d.categoryId !== c.id && <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />}
                {c.name}
              </button>
            ))}
          </div>
          {cat && cat.templates.length > 0 && (
            <>
              <label className="label">Constats types</label>
              <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar">
                {cat.templates.map((t) => (
                  <button key={t} className={d.titre === t ? 'chip-on' : 'chip-off'} onClick={() => set({ titre: t })}>{t}</button>
                ))}
              </div>
            </>
          )}
          <label className="label">Intitulé de l'écart *</label>
          <input className="input mb-3" value={d.titre} onChange={(e) => set({ titre: e.target.value })} placeholder="Ex. Fuite d'air comprimé au niveau du dérouleur" />
          <label className="label">Preuves / description</label>
          <textarea className="input min-h-[96px]" value={d.description} onChange={(e) => set({ description: e.target.value })}
            placeholder="Ce qui a été vu : OF, article, valeurs relevées, document vérifié…" />
        </Section>

        {/* 3. Référentiel & gravité */}
        <Section n={++step} title="Exigence & gravité">
          <label className="label">Référentiel</label>
          <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {REFERENTIELS.map((r) => (
              <button key={r.id} onClick={() => set({ referentiel: r.id as Referentiel })}
                className={cx('min-h-[52px] rounded-xl border-2 px-2 text-sm font-bold leading-tight transition', d.referentiel === r.id ? 'text-white' : 'border-slate-200 bg-white dark:border-ink-700 dark:bg-ink-850')}
                style={d.referentiel === r.id ? { background: r.color, borderColor: r.color } : undefined}>
                ISO {r.id}<div className="text-[11px] font-semibold opacity-80">{r.short}</div>
              </button>
            ))}
          </div>
          <label className="label">Exigence / clause</label>
          <input className="input mb-3" value={d.clause} onChange={(e) => set({ clause: e.target.value })} placeholder="Ex. ISO 45001 §8.1.2 – Code du travail art. 282" />
          <label className="label">Gravité</label>
          <div className="grid grid-cols-3 gap-2">
            {GRAVITES.map((g) => (
              <button key={g.id} onClick={() => set({ gravite: g.id as Gravite })}
                className={cx('min-h-[48px] rounded-xl border-2 font-bold transition', d.gravite === g.id ? 'text-white' : 'border-slate-200 bg-white dark:border-ink-700 dark:bg-ink-850')}
                style={d.gravite === g.id ? { background: g.color, borderColor: g.color } : { color: g.color }}>
                {g.label}
              </button>
            ))}
          </div>
        </Section>

        {/* 4. Photos */}
        <Section n={++step} title="Photos" right={<span className="text-sm text-slate-500">{d.photoIds.length}</span>}>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {d.photoIds.map((pid) => (
              <div key={pid} className="relative aspect-square">
                <PhotoThumb id={pid} className="h-full w-full" onClick={() => setViewer(pid)} />
                <button className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white" onClick={() => removePhoto(pid)} aria-label="Retirer"><X size={14} /></button>
              </div>
            ))}
            <button className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-slate-300 text-slate-500 dark:border-ink-700" onClick={() => camRef.current?.click()}>
              <span className="flex flex-col items-center gap-1 text-xs font-bold"><Camera size={24} />Caméra</span>
            </button>
            <button className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-slate-300 text-slate-500 dark:border-ink-700" onClick={() => galRef.current?.click()}>
              <span className="flex flex-col items-center gap-1 text-xs font-bold"><ImagePlus size={24} />Galerie</span>
            </button>
          </div>
          <input ref={camRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { onFiles(e.target.files); e.target.value = ''; }} />
          <input ref={galRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { onFiles(e.target.files); e.target.value = ''; }} />
        </Section>

        {/* 5. Action */}
        <Section n={++step} title="Action">
          <label className="label">Action de correction / corrective</label>
          <textarea className="input mb-3 min-h-[80px]" value={d.action} onChange={(e) => set({ action: e.target.value })} placeholder="Ex. Réparer la fuite et intégrer la détection des fuites dans l'audit Gemba" />
          <div className="mb-3 grid grid-cols-3 gap-2">
            {([['', 'Non défini'], ['correction', 'Correction'], ['corrective', 'Corrective']] as [ActionType, string][]).map(([v, l]) => (
              <button key={v} className={cx(d.actionType === v ? 'chip-on' : 'chip-off', 'justify-center')} onClick={() => set({ actionType: v })}>{l}</button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="label">Responsable</label>
              <input className="input" value={d.responsable} onChange={(e) => set({ responsable: e.target.value })} list="responsables" />
              <datalist id="responsables">
                {[...new Set(data.ecarts.map((e) => e.responsable).filter(Boolean))].map((r) => <option key={r} value={r} />)}
              </datalist>
            </div>
            <div>
              <label className="label">Délai</label>
              <input type="date" className="input" value={d.delai} onChange={(e) => set({ delai: e.target.value })} />
            </div>
          </div>
        </Section>

        {/* 6. Statut */}
        <Section n={++step} title="Statut">
          <div className="grid grid-cols-3 gap-2">
            {STATUTS.map((s) => (
              <button key={s.id} onClick={() => quickStatus(s.id)}
                className={cx('flex min-h-[48px] items-center justify-center gap-1 rounded-xl border-2 font-bold transition', d.statut === s.id ? 'text-white' : 'border-slate-200 bg-white dark:border-ink-700 dark:bg-ink-850')}
                style={d.statut === s.id ? { background: s.color, borderColor: s.color } : { color: s.color }}>
                {d.statut === s.id && <Check size={16} />}{s.label}
              </button>
            ))}
          </div>
          {d.statut === 'cloture' && (
            <div className="mt-3 grid gap-2 sm:grid-cols-[180px_1fr]">
              <div>
                <label className="label">Date de clôture</label>
                <input type="date" className="input" value={d.dateCloture} onChange={(e) => set({ dateCloture: e.target.value })} />
              </div>
              <div>
                <label className="label">Vérification de l'efficacité</label>
                <input className="input" value={d.commentaireCloture} onChange={(e) => set({ commentaireCloture: e.target.value })} placeholder="Preuve de clôture, vérification sur terrain…" />
              </div>
            </div>
          )}
        </Section>

        {/* 7. Infos audit */}
        <Section title="Informations d'audit">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <div>
              <label className="label">Date</label>
              <input type="date" className="input" value={d.date} onChange={(e) => set({ date: e.target.value })} />
            </div>
            <div>
              <label className="label">Heure</label>
              <input type="time" className="input" value={d.heure} onChange={(e) => set({ heure: e.target.value })} />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="label">Auditeur</label>
              <input className="input" value={d.auditeur} onChange={(e) => set({ auditeur: e.target.value })} placeholder="Nom de l'auditeur" />
            </div>
          </div>
        </Section>
      </div>

      <div style={{ bottom: window.matchMedia('(min-width: 1024px)').matches ? 0 : 'calc(4rem + env(safe-area-inset-bottom))' }} className="fixed inset-x-0 z-20 border-t border-slate-200 bg-white/95 p-3 backdrop-blur dark:border-ink-800 dark:bg-ink-900/95 lg:bottom-0 lg:left-64">
        <div className="mx-auto flex max-w-3xl gap-2">
          {!existing && (
            <button className="btn-secondary flex-1" disabled={saving} onClick={() => save(true)}>
              <Save size={18} />Enreg. + nouveau
            </button>
          )}
          <button className="btn-primary flex-1" disabled={saving} onClick={() => save(false)}>
            <Check size={18} />Enregistrer
          </button>
        </div>
      </div>
      <div className="h-24" />

      <PhotoViewer id={viewer} onClose={() => setViewer(null)} />
      <Toast msg={toast} />
      <Confirm open={confirmDel} onClose={() => setConfirmDel(false)} danger title="Supprimer l'écart ?"
        text={<>L'écart <b>{existing?.ref}</b> et ses photos seront supprimés définitivement.</>} confirmLabel="Supprimer"
        onConfirm={async () => { saved.current = true; await deleteEcart(existing!.id); nav(-1); }} />
    </div>
  );
}
