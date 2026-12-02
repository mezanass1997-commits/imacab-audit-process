import { FileSpreadsheet, Loader2, Presentation } from 'lucide-react';
import { useState } from 'react';
import { FiltersBar, periodLabel } from '../components/FiltersBar';
import { PageTitle, Toast } from '../components/ui';
import { searchText, useData } from '../lib/data';
import { applyFilters, useStoredFilters } from '../lib/filters';
import { saveFile, stamp } from '../lib/share';

export default function Export() {
  const data = useData();
  const [f, setF] = useStoredFilters('iap-export-filters');
  const [titre, setTitre] = useState(() => localStorage.getItem('iap-export-title') || `Audit interne process production ${new Date().getFullYear()}`);
  const [photos, setPhotos] = useState(true);
  const [busy, setBusy] = useState<'' | 'xlsx' | 'pptx'>('');
  const [toast, setToast] = useState<string | null>(null);
  if (data.loading) return <div className="py-20 text-center text-slate-400">Chargement…</div>;
  const list = applyFilters(data.ecarts, f, (e) => searchText(e, data));
  const nPhotos = list.reduce((a, e) => a + Math.min(4, e.photoIds.length), 0);

  const run = async (kind: 'xlsx' | 'pptx') => {
    setBusy(kind);
    localStorage.setItem('iap-export-title', titre);
    try {
      const meta = { titre, periode: periodLabel(f), photos };
      const slug = titre.replace(/[^\w-]+/g, '_').slice(0, 40);
      if (kind === 'xlsx') {
        const { buildExcel } = await import('../lib/exportExcel');
        await saveFile(await buildExcel(list, data, meta), `Ecarts_${slug}_${stamp()}.xlsx`);
      } else {
        const { buildPptx } = await import('../lib/exportPptx');
        await saveFile(await buildPptx(list, data, meta), `Constats_${slug}_${stamp()}.pptx`);
      }
      setToast('Fichier généré ✓');
    } catch (err) {
      console.error(err);
      setToast("Erreur lors de l'export : " + (err as Error).message);
    } finally {
      setBusy('');
      setTimeout(() => setToast(null), 3000);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="Export" sub="Excel (registre + synthèse + plan d'actions) ou PowerPoint (présentation des constats)" />
      <FiltersBar filters={f} onChange={setF} data={data} />

      <section className="card mb-3 p-4">
        <label className="label">Titre de l'audit</label>
        <input className="input mb-3" value={titre} onChange={(e) => setTitre(e.target.value)} placeholder="Ex. Audit interne PS-10 N°01-2026 Energie BT" />
        <div className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-ink-850">
          <b className="text-lg">{list.length}</b> écart(s) sélectionné(s) · {periodLabel(f)}
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2">
        <section className="card flex flex-col p-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="rounded-lg bg-emerald-50 p-2 text-emerald-700 dark:bg-emerald-500/15"><FileSpreadsheet size={22} /></span>
            <h2 className="font-bold">Excel</h2>
          </div>
          <ul className="mb-4 flex-1 list-disc pl-5 text-sm text-slate-600 dark:text-slate-300">
            <li>Registre complet des écarts (filtrable)</li>
            <li>Synthèse par zone, machine, catégorie</li>
            <li>Plan d'actions des écarts non clôturés</li>
          </ul>
          <button className="btn-success w-full" disabled={!list.length || !!busy} onClick={() => run('xlsx')}>
            {busy === 'xlsx' ? <Loader2 className="animate-spin" size={18} /> : <FileSpreadsheet size={18} />}Exporter Excel
          </button>
        </section>
        <section className="card flex flex-col p-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="rounded-lg bg-orange-50 p-2 text-orange-700 dark:bg-orange-500/15"><Presentation size={22} /></span>
            <h2 className="font-bold">PowerPoint</h2>
          </div>
          <ul className="mb-3 flex-1 list-disc pl-5 text-sm text-slate-600 dark:text-slate-300">
            <li>Page de garde + synthèse avec graphiques</li>
            <li>Une diapo par constat : exigence, preuves, photos, actions</li>
            <li>Plan d'actions et diapo de clôture</li>
          </ul>
          <label className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" className="h-5 w-5" checked={photos} onChange={(e) => setPhotos(e.target.checked)} />
            Inclure les photos ({nPhotos})
          </label>
          <button className="btn-primary w-full !bg-orange-600 hover:!bg-orange-700" disabled={!list.length || !!busy} onClick={() => run('pptx')}>
            {busy === 'pptx' ? <Loader2 className="animate-spin" size={18} /> : <Presentation size={18} />}Exporter PowerPoint
          </button>
        </section>
      </div>
      <Toast msg={toast} />
    </div>
  );
}
