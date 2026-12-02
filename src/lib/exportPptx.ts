import type PptxGenJSType from 'pptxgenjs';
import { catById, gravById, refById, statutById, GRAVITES } from './constants';
import { targetLabel, type AppData } from './data';
import { db } from './db';
import { isLate } from './filters';
import { blobToDataUrl } from './share';
import { computeStats } from './stats';
import type { Ecart } from './types';
import { fmtDate } from './utils';

const NAVY = '0F172A';
const BRAND = '1D64C9';
const SLATE = '64748B';
const LIGHT = 'F1F5F9';
const W = 13.333;
const H = 7.5;
const hex = (c: string) => c.replace('#', '').toUpperCase();

interface Img { data: string; w: number; h: number }

async function loadImage(blob: Blob): Promise<Img> {
  const data = await blobToDataUrl(blob);
  try {
    const bmp = await createImageBitmap(blob);
    return { data, w: bmp.width, h: bmp.height };
  } catch {
    return { data, w: 4, h: 3 };
  }
}

function fit(img: Img, x: number, y: number, bw: number, bh: number) {
  const r = Math.min(bw / img.w, bh / img.h);
  const w = img.w * r;
  const h = img.h * r;
  return { x: x + (bw - w) / 2, y: y + (bh - h) / 2, w, h };
}

export interface PptMeta {
  titre: string;
  periode: string;
  photos: boolean;
}

export async function buildPptx(list: Ecart[], d: AppData, meta: PptMeta): Promise<Blob> {
  const PptxGenJS = (await import('pptxgenjs')).default;
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.author = 'IMACAB Audit Process';
  pptx.title = meta.titre;

  let logo: Img | null = null;
  try {
    logo = await loadImage(await (await fetch('./logo-imacab.png')).blob());
  } catch {
    /* optionnel */
  }

  const zonesInList = d.zones.filter((z) => list.some((e) => e.zoneId === z.id));
  const auditeurs = [...new Set(list.map((e) => e.auditeur).filter(Boolean))];

  // Gabarit commun
  pptx.defineSlideMaster({
    title: 'IAP',
    background: { color: 'FFFFFF' },
    objects: [
      { rect: { x: 0, y: H - 0.35, w: W, h: 0.35, fill: { color: NAVY } } },
      { text: { text: `IMACAB · ${meta.titre}`, options: { x: 0.4, y: H - 0.35, w: 9, h: 0.35, fontSize: 9, color: 'CBD5E1', fontFace: 'Calibri' } } },
    ],
    slideNumber: { x: W - 0.9, y: H - 0.33, w: 0.6, h: 0.3, fontSize: 9, color: 'FFFFFF', align: 'right' },
  });

  const header = (s: PptxGenJSType.Slide, title: string, sub?: string) => {
    s.addShape('rect', { x: 0, y: 0, w: W, h: 0.95, fill: { color: NAVY } });
    s.addText(title, { x: 0.4, y: 0.1, w: W - 2.6, h: 0.5, fontSize: 22, bold: true, color: 'FFFFFF', fontFace: 'Calibri' });
    if (sub) s.addText(sub, { x: 0.4, y: 0.55, w: W - 2.6, h: 0.32, fontSize: 12, color: '94A3B8', fontFace: 'Calibri' });
    if (logo) {
      s.addShape('roundRect', { x: W - 2.0, y: 0.17, w: 1.65, h: 0.6, fill: { color: 'FFFFFF' }, rectRadius: 0.08 });
      s.addImage({ data: logo.data, ...fit(logo, W - 1.95, 0.22, 1.55, 0.5) });
    }
  };

  // ── 1. Couverture ────────────────────────────────────────────────
  {
    const s = pptx.addSlide();
    s.background = { color: NAVY };
    s.addShape('rect', { x: 0, y: 0, w: 0.25, h: H, fill: { color: BRAND } });
    if (logo) {
      s.addShape('roundRect', { x: 0.8, y: 0.8, w: 2.6, h: 1.0, fill: { color: 'FFFFFF' }, rectRadius: 0.1 });
      s.addImage({ data: logo.data, ...fit(logo, 0.9, 0.88, 2.4, 0.84) });
    }
    s.addText('Audit interne', { x: 0.8, y: 2.3, w: 11, h: 0.6, fontSize: 20, color: '93C5FD', bold: true, fontFace: 'Calibri' });
    s.addText(meta.titre, { x: 0.8, y: 2.9, w: 11.5, h: 1.2, fontSize: 36, color: 'FFFFFF', bold: true, fontFace: 'Calibri', valign: 'top' });
    const lines = [
      `Périmètre : ${zonesInList.map((z) => z.code).join(' / ') || '—'}`,
      `Période : ${meta.periode}`,
      `Nombre de constats : ${list.length}`,
      auditeurs.length ? `Auditeur(s) : ${auditeurs.join(', ')}` : '',
    ].filter(Boolean);
    s.addText(lines.map((t) => ({ text: t, options: { breakLine: true } })), { x: 0.8, y: 4.4, w: 11, h: 1.8, fontSize: 16, color: 'CBD5E1', fontFace: 'Calibri', valign: 'top', paraSpaceAfter: 6 });
    s.addText(`Édité le ${new Date().toLocaleDateString('fr-FR')}`, { x: 0.8, y: H - 0.8, w: 6, h: 0.4, fontSize: 11, color: '64748B' });
  }

  // ── 2. Synthèse ──────────────────────────────────────────────────
  const st = computeStats(list, d);
  {
    const s = pptx.addSlide({ masterName: 'IAP' });
    header(s, 'Synthèse des constats', meta.periode);
    const kpis: [string, string, string][] = [
      ['Constats', String(st.total), BRAND],
      ['Majeurs', String(st.majeurs), 'DC2626'],
      ['Non clôturés', String(st.ouverts + st.enCours), 'F59E0B'],
      ['En retard', String(st.retard), '7F1D1D'],
      ['Taux de clôture', `${Math.round(st.tauxCloture)} %`, '059669'],
    ];
    const kw = (W - 0.8 - 4 * 0.2) / 5;
    kpis.forEach(([l, v, c], i) => {
      const x = 0.4 + i * (kw + 0.2);
      s.addShape('roundRect', { x, y: 1.2, w: kw, h: 1.1, fill: { color: LIGHT }, line: { color: 'E2E8F0' }, rectRadius: 0.1 });
      s.addShape('rect', { x, y: 1.2, w: 0.08, h: 1.1, fill: { color: c } });
      s.addText(l.toUpperCase(), { x: x + 0.2, y: 1.25, w: kw - 0.3, h: 0.35, fontSize: 10, bold: true, color: SLATE });
      s.addText(v, { x: x + 0.2, y: 1.6, w: kw - 0.3, h: 0.6, fontSize: 28, bold: true, color: c });
    });
    if (st.total) {
      s.addChart(
        'bar',
        GRAVITES.map((g) => ({ name: g.label, labels: st.byZone.map((z) => z.name), values: st.byZone.map((z) => z[g.id]) })),
        {
          x: 0.4, y: 2.55, w: 7.2, h: 4.4, barGrouping: 'stacked', chartColors: GRAVITES.map((g) => hex(g.color)),
          showLegend: true, legendPos: 'b', legendFontSize: 10, catAxisLabelFontSize: 11, valAxisLabelFontSize: 10,
          showTitle: true, title: 'Constats par zone et gravité', titleFontSize: 13, titleColor: NAVY, valGridLine: { color: 'E2E8F0', size: 0.5 },
        },
      );
      const refs = st.byRef.filter((r) => r.value);
      s.addChart('doughnut', [{ name: 'Référentiel', labels: refs.map((r) => `ISO ${r.id} ${r.name}`), values: refs.map((r) => r.value) }], {
        x: 7.8, y: 2.55, w: 5.1, h: 4.4, holeSize: 55, chartColors: refs.map((r) => hex(r.color)),
        showLegend: true, legendPos: 'b', legendFontSize: 10, showValue: true, dataLabelColor: 'FFFFFF', dataLabelFontSize: 11,
        showTitle: true, title: 'Répartition par référentiel', titleFontSize: 13, titleColor: NAVY,
      });
    }
  }

  // ── 3. Top machines + catégories ─────────────────────────────────
  if (st.byMachine.length || st.byCat.length) {
    const s = pptx.addSlide({ masterName: 'IAP' });
    header(s, 'Machines et thèmes les plus concernés');
    const th = { bold: true, color: 'FFFFFF', fill: { color: NAVY }, fontSize: 11 };
    const mrows = [
      [{ text: 'Machine', options: th }, { text: 'Zone', options: th }, { text: 'Constats', options: th }, { text: 'Non clôturés', options: th }],
      ...st.byMachine.slice(0, 12).map((m) => [m.name, m.zone, String(m.total), String(m.ouverts)].map((t) => ({ text: t, options: { fontSize: 11 } }))),
    ];
    s.addTable(mrows, { x: 0.4, y: 1.2, w: 6.2, colW: [2.6, 1, 1.2, 1.4], border: { type: 'solid', color: 'E2E8F0', pt: 0.75 }, fontFace: 'Calibri', autoPage: false });
    const crows = [
      [{ text: 'Catégorie', options: th }, { text: 'Réf.', options: th }, { text: 'Constats', options: th }],
      ...st.byCat.slice(0, 12).map((c) => [
        { text: c.name, options: { fontSize: 11 } },
        { text: `ISO ${catById(c.id).referentiel}`, options: { fontSize: 11 } },
        { text: String(c.value), options: { fontSize: 11, bold: true } },
      ]),
    ];
    s.addTable(crows, { x: 6.9, y: 1.2, w: 6.0, colW: [3.6, 1.2, 1.2], border: { type: 'solid', color: 'E2E8F0', pt: 0.75 }, fontFace: 'Calibri', autoPage: false });
  }

  // ── 4. Constats (groupés par zone) ───────────────────────────────
  let n = 0;
  for (const z of zonesInList) {
    const zl = list.filter((e) => e.zoneId === z.id).sort((a, b) => (a.machineId ? 1 : 0) - (b.machineId ? 1 : 0) || targetLabel(a, d).localeCompare(targetLabel(b, d)) || a.date.localeCompare(b.date));
    // Intercalaire
    const div = pptx.addSlide({ masterName: 'IAP' });
    div.addShape('rect', { x: 0, y: 0, w: W, h: H - 0.35, fill: { color: hex(z.color) } });
    div.addText(`Zone ${z.code}`, { x: 0.8, y: 2.4, w: 11, h: 1.2, fontSize: 48, bold: true, color: 'FFFFFF' });
    div.addText(`${zl.length} constat(s)${z.name !== z.code ? ' · ' + z.name : ''}`, { x: 0.8, y: 3.6, w: 11, h: 0.6, fontSize: 20, color: 'FFFFFF' });

    for (const e of zl) {
      n++;
      const s = pptx.addSlide({ masterName: 'IAP' });
      const g = gravById(e.gravite);
      const cat = catById(e.categoryId);
      header(s, `Constat N°${String(n).padStart(2, '0')} – ${targetLabel(e, d)}`, `${e.ref} · ${fmtDate(e.date)} · Zone ${z.code} · ${cat.name}`);
      // Pastilles
      s.addShape('roundRect', { x: 0.4, y: 1.15, w: 1.5, h: 0.4, fill: { color: hex(g.color) }, rectRadius: 0.08 });
      s.addText(g.label, { x: 0.4, y: 1.15, w: 1.5, h: 0.4, fontSize: 12, bold: true, color: 'FFFFFF', align: 'center' });
      const r = refById(e.referentiel);
      s.addShape('roundRect', { x: 2.0, y: 1.15, w: 2.6, h: 0.4, fill: { color: hex(r.color) }, rectRadius: 0.08 });
      s.addText(r.label, { x: 2.0, y: 1.15, w: 2.6, h: 0.4, fontSize: 12, bold: true, color: 'FFFFFF', align: 'center' });
      const stt = statutById(e.statut);
      s.addShape('roundRect', { x: 4.7, y: 1.15, w: 1.6, h: 0.4, fill: { color: hex(isLate(e) ? '#7f1d1d' : stt.color) }, rectRadius: 0.08 });
      s.addText(isLate(e) ? 'En retard' : stt.label, { x: 4.7, y: 1.15, w: 1.6, h: 0.4, fontSize: 12, bold: true, color: 'FFFFFF', align: 'center' });

      const photos = meta.photos ? e.photoIds.slice(0, 4) : [];
      const textW = photos.length ? 6.6 : W - 0.8;
      // Exigences
      s.addText('Exigences', { x: 0.4, y: 1.75, w: textW, h: 0.3, fontSize: 12, bold: true, color: BRAND });
      s.addText(e.clause || r.label, { x: 0.4, y: 2.05, w: textW, h: 0.5, fontSize: 12, color: NAVY, fill: { color: LIGHT }, margin: 6, valign: 'middle' });
      // Constat
      s.addText('Constat', { x: 0.4, y: 2.7, w: textW, h: 0.3, fontSize: 12, bold: true, color: BRAND });
      s.addText(
        [
          { text: e.titre, options: { bold: true, fontSize: 15, color: NAVY, breakLine: true } },
          ...(e.description ? [{ text: e.description, options: { fontSize: 12, color: '334155' } }] : []),
        ],
        { x: 0.4, y: 3.0, w: textW, h: 2.2, valign: 'top', margin: 4, fit: 'shrink' },
      );
      // Photos
      if (photos.length) {
        const imgs = (await Promise.all(photos.map((id) => db.photos.get(id)))).filter(Boolean);
        const loaded = await Promise.all(imgs.map((p) => loadImage(p!.blob)));
        const bx = 7.2, by = 1.15, bw = W - 0.4 - bx, bh = 4.1;
        const cells = loaded.length === 1 ? [[bx, by, bw, bh]]
          : loaded.length === 2 ? [[bx, by, bw / 2 - 0.05, bh], [bx + bw / 2 + 0.05, by, bw / 2 - 0.05, bh]]
          : [[bx, by, bw / 2 - 0.05, bh / 2 - 0.05], [bx + bw / 2 + 0.05, by, bw / 2 - 0.05, bh / 2 - 0.05], [bx, by + bh / 2 + 0.05, bw / 2 - 0.05, bh / 2 - 0.05], [bx + bw / 2 + 0.05, by + bh / 2 + 0.05, bw / 2 - 0.05, bh / 2 - 0.05]];
        loaded.forEach((img, i) => {
          const [x, y, w, h] = cells[i];
          s.addShape('rect', { x, y, w, h, fill: { color: LIGHT } });
          s.addImage({ data: img.data, ...fit(img, x, y, w, h) });
        });
      }
      // Actions
      const th = { bold: true, color: 'FFFFFF', fill: { color: NAVY }, fontSize: 11, valign: 'middle' as const };
      const type = e.actionType === 'correction' ? 'Correction' : e.actionType === 'corrective' ? 'Corrective' : '—';
      s.addTable(
        [
          [{ text: 'Actions de correction / actions correctives', options: th }, { text: 'Type', options: th }, { text: 'Resp.', options: th }, { text: 'Délai', options: th }],
          [
            { text: e.action || 'À définir', options: { fontSize: 11, italic: !e.action, color: e.action ? NAVY : 'B45309' } },
            { text: type, options: { fontSize: 11 } },
            { text: e.responsable || '—', options: { fontSize: 11 } },
            { text: e.delai ? fmtDate(e.delai) : '—', options: { fontSize: 11, bold: isLate(e), color: isLate(e) ? 'DC2626' : NAVY } },
          ],
        ],
        { x: 0.4, y: 5.45, w: W - 0.8, colW: [7.73, 1.6, 1.8, 1.4], border: { type: 'solid', color: 'CBD5E1', pt: 0.75 }, fontFace: 'Calibri', autoPage: false },
      );
    }
  }

  // ── 5. Plan d'actions ────────────────────────────────────────────
  const open = list.filter((e) => e.statut !== 'cloture').sort((a, b) => (a.delai || '9999').localeCompare(b.delai || '9999'));
  const per = 9;
  for (let i = 0; i < open.length; i += per) {
    const s = pptx.addSlide({ masterName: 'IAP' });
    header(s, "Plan d'actions – écarts non clôturés", open.length > per ? `Page ${i / per + 1} / ${Math.ceil(open.length / per)}` : undefined);
    const th = { bold: true, color: 'FFFFFF', fill: { color: NAVY }, fontSize: 10 };
    const rows = [
      ['Réf.', 'Zone / Machine', 'Constat', 'Gravité', 'Action', 'Resp.', 'Délai'].map((t) => ({ text: t, options: th })),
      ...open.slice(i, i + per).map((e) => [
        { text: e.ref, options: { fontSize: 9 } },
        { text: `${d.zoneMap.get(e.zoneId)?.code ?? ''} · ${targetLabel(e, d)}`, options: { fontSize: 9 } },
        { text: e.titre, options: { fontSize: 9 } },
        { text: gravById(e.gravite).label, options: { fontSize: 9, bold: true, color: hex(gravById(e.gravite).color) } },
        { text: e.action || 'À définir', options: { fontSize: 9, italic: !e.action } },
        { text: e.responsable || '—', options: { fontSize: 9 } },
        { text: e.delai ? fmtDate(e.delai) : '—', options: { fontSize: 9, bold: isLate(e), color: isLate(e) ? 'DC2626' : NAVY } },
      ]),
    ];
    s.addTable(rows, { x: 0.4, y: 1.2, w: W - 0.8, colW: [1.3, 2.0, 2.9, 1.0, 3.2, 1.2, 0.933], border: { type: 'solid', color: 'E2E8F0', pt: 0.75 }, fontFace: 'Calibri', autoPage: false });
  }

  // ── 6. Fin ───────────────────────────────────────────────────────
  {
    const s = pptx.addSlide();
    s.background = { color: NAVY };
    s.addText('Merci pour votre attention', { x: 0, y: 3.1, w: W, h: 1, fontSize: 36, bold: true, color: 'FFFFFF', align: 'center' });
  }

  return (await pptx.write({ outputType: 'blob' })) as Blob;
}
