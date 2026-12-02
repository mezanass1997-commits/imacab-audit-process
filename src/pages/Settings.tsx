import { Database, Download, Moon, Monitor, Sun, Trash2, Upload, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Confirm, PageTitle, Toast } from '../components/ui';
import { exportBackup, importBackup } from '../lib/backup';
import { DEFAULT_ZONES } from '../lib/constants';
import { db, setSetting } from '../lib/db';
import { useData } from '../lib/data';
import { saveFile, stamp } from '../lib/share';
import { cx } from '../lib/utils';

type Theme = 'system' | 'light' | 'dark';

function applyTheme(t: Theme) {
  localStorage.setItem('iap-theme', t);
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
}

export default function Settings() {
  const data = useData();
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('iap-theme') as Theme) || 'system');
  const [auditeur, setAuditeur] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [reset, setReset] = useState(false);
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [usage, setUsage] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setAuditeur(data.auditeur);
  }, [data.auditeur]);
  useEffect(() => {
    navigator.storage?.estimate?.().then((e) => e.usage !== undefined && setUsage(`${(e.usage / 1024 / 1024).toFixed(1)} Mo utilisés`));
  }, [data.ecarts.length]);
  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 2500);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <PageTitle title="Paramètres" />

      <section className="card p-4">
        <h2 className="mb-3 flex items-center gap-2 font-bold"><User size={18} />Auditeur par défaut</h2>
        <div className="flex gap-2">
          <input className="input" value={auditeur} onChange={(e) => setAuditeur(e.target.value)} placeholder="Nom de l'auditeur" />
          <button className="btn-primary shrink-0" onClick={async () => { await setSetting('auditeur', auditeur.trim()); flash('Enregistré ✓'); }}>OK</button>
        </div>
      </section>

      <section className="card p-4">
        <h2 className="mb-3 font-bold">Thème</h2>
        <div className="grid grid-cols-3 gap-2">
          {([['system', 'Système', Monitor], ['light', 'Clair', Sun], ['dark', 'Sombre', Moon]] as const).map(([k, l, Icon]) => (
            <button key={k} className={cx(theme === k ? 'chip-on' : 'chip-off', 'justify-center')} onClick={() => { setTheme(k); applyTheme(k); }}>
              <Icon size={16} />{l}
            </button>
          ))}
        </div>
      </section>

      <section className="card p-4">
        <h2 className="mb-1 flex items-center gap-2 font-bold"><Database size={18} />Données</h2>
        <p className="mb-3 text-sm text-slate-500">
          Données stockées uniquement sur cet appareil : {data.zones.length} zones, {data.machines.length} machines, {data.ecarts.length} écarts{usage && ` · ${usage}`}.
          Faites une sauvegarde régulière.
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          <button className="btn-secondary" onClick={async () => { await saveFile(await exportBackup(), `Sauvegarde_AuditProcess_${stamp()}.json`); flash('Sauvegarde générée ✓'); }}>
            <Download size={18} />Sauvegarder (JSON)
          </button>
          <button className="btn-secondary" onClick={() => fileRef.current?.click()}><Upload size={18} />Restaurer</button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { setRestoreFile(e.target.files?.[0] ?? null); e.target.value = ''; }} />
        <button className="btn-ghost mt-2 w-full !text-red-600" onClick={() => setReset(true)}><Trash2 size={18} />Réinitialiser toutes les données</button>
      </section>

      <p className="pt-2 text-center text-xs text-slate-400">IMACAB Audit Process v1.1.0</p>

      <Confirm open={!!restoreFile} onClose={() => setRestoreFile(null)} danger title="Restaurer la sauvegarde ?" confirmLabel="Restaurer"
        text="Toutes les données actuelles de cet appareil seront remplacées par celles de la sauvegarde."
        onConfirm={async () => {
          try {
            const r = await importBackup(restoreFile!);
            flash(`Restauré : ${r.ecarts} écarts, ${r.machines} machines ✓`);
          } catch (err) {
            flash((err as Error).message);
          }
        }} />
      <Confirm open={reset} onClose={() => setReset(false)} danger title="Tout réinitialiser ?" confirmLabel="Tout supprimer"
        text="Les machines, écarts et photos seront supprimés définitivement. Les 6 zones seront recréées."
        onConfirm={async () => {
          await db.transaction('rw', [db.zones, db.machines, db.ecarts, db.photos, db.settings], async () => {
            await Promise.all([db.zones.clear(), db.machines.clear(), db.ecarts.clear(), db.photos.clear(), db.settings.clear()]);
            await db.zones.bulkAdd(DEFAULT_ZONES);
          });
          flash('Données réinitialisées');
        }} />
      <Toast msg={toast} />
    </div>
  );
}
