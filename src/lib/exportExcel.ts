import { catById, gravById, refById, statutById, GRAVITES, REFERENTIELS } from './constants';
import { targetLabel, type AppData } from './data';
import { isLate } from './filters';
import { computeStats } from './stats';
import type { Ecart } from './types';
import { fmtDate } from './utils';

const HEADER_FILL = { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FF0F172A' } };
const argb = (hex: string) => 'FF' + hex.replace('#', '').toUpperCase();
const thin = { style: 'thin' as const, color: { argb: 'FFCBD5E1' } };
const border = { top: thin, left: thin, bottom: thin, right: thin };

export async function buildExcel(list: Ecart[], d: AppData, meta: { titre: string; periode: string }): Promise<Blob> {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'IMACAB Audit Process';
  wb.created = new Date();

  let logoId: number | null = null;
  try {
    const buf = await (await fetch('./logo-imacab.png')).arrayBuffer();
    logoId = wb.addImage({ buffer: buf, extension: 'png' });
  } catch {
    /* logo optionnel */
  }

  const titleBlock = (ws: import('exceljs').Worksheet, title: string, cols: number) => {
    ws.mergeCells(1, 2, 1, cols);
    ws.mergeCells(2, 2, 2, cols);
    ws.getCell(1, 2).value = title;
    ws.getCell(1, 2).font = { bold: true, size: 16, color: { argb: 'FF0F172A' } };
    ws.getCell(2, 2).value = `${meta.titre} · ${meta.periode} · Export du ${new Date().toLocaleString('fr-FR')}`;
    ws.getCell(2, 2).font = { size: 10, color: { argb: 'FF64748B' } };
    ws.getRow(1).height = 28;
    if (logoId !== null) ws.addImage(logoId, { tl: { col: 0.1, row: 0.15 }, ext: { width: 90, height: 34 } });
  };

  const styleHeader = (row: import('exceljs').Row) => {
    row.eachCell((c) => {
      c.fill = HEADER_FILL;
      c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      c.border = border;
    });
    row.height = 30;
  };

  // ── Feuille 1 : Écarts ──────────────────────────────────────────
  const cols = [
    { h: 'Réf.', k: 'ref', w: 14 }, { h: 'Date', k: 'date', w: 11 }, { h: 'Zone', k: 'zone', w: 8 },
    { h: 'Machine / Zone', k: 'cible', w: 20 }, { h: 'Référentiel', k: 'ref2', w: 13 }, { h: 'Exigence', k: 'clause', w: 24 },
    { h: 'Catégorie', k: 'cat', w: 22 }, { h: 'Intitulé', k: 'titre', w: 36 }, { h: 'Preuves / description', k: 'desc', w: 46 },
    { h: 'Gravité', k: 'grav', w: 12 }, { h: 'Action', k: 'action', w: 42 }, { h: 'Type', k: 'type', w: 12 },
    { h: 'Responsable', k: 'resp', w: 16 }, { h: 'Délai', k: 'delai', w: 11 }, { h: 'Statut', k: 'statut', w: 12 },
    { h: 'Date clôture', k: 'clot', w: 12 }, { h: 'Efficacité', k: 'eff', w: 28 }, { h: 'Auditeur', k: 'aud', w: 16 }, { h: 'Photos', k: 'ph', w: 8 },
  ];
  const ws = wb.addWorksheet('Écarts', { views: [{ state: 'frozen', ySplit: 4 }] });
  ws.columns = cols.map((c) => ({ key: c.k, width: c.w }));
  titleBlock(ws, "Registre des écarts d'audit", cols.length);
  const hr = ws.getRow(4);
  cols.forEach((c, i) => (hr.getCell(i + 1).value = c.h));
  styleHeader(hr);
  for (const e of list) {
    const r = ws.addRow({
      ref: e.ref, date: fmtDate(e.date), zone: d.zoneMap.get(e.zoneId)?.code ?? '', cible: targetLabel(e, d),
      ref2: `ISO ${e.referentiel}`, clause: e.clause, cat: catById(e.categoryId).name, titre: e.titre, desc: e.description,
      grav: gravById(e.gravite).label, action: e.action, type: e.actionType === 'correction' ? 'Correction' : e.actionType === 'corrective' ? 'Corrective' : '',
      resp: e.responsable, delai: e.delai ? fmtDate(e.delai) : '', statut: statutById(e.statut).label + (isLate(e) ? ' (retard)' : ''),
      clot: e.dateCloture ? fmtDate(e.dateCloture) : '', eff: e.commentaireCloture, aud: e.auditeur, ph: e.photoIds.length || '',
    });
    r.eachCell({ includeEmpty: true }, (c) => {
      c.alignment = { vertical: 'top', wrapText: true };
      c.border = border;
    });
    const g = r.getCell('grav');
    g.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(gravById(e.gravite).color) } };
    g.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    const s = r.getCell('statut');
    s.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(isLate(e) ? '#7f1d1d' : statutById(e.statut).color) } };
    s.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    const z = d.zoneMap.get(e.zoneId);
    if (z) {
      r.getCell('zone').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(z.color) } };
      r.getCell('zone').font = { bold: true, color: { argb: 'FFFFFFFF' } };
    }
  }
  ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4 + list.length, column: cols.length } };

  // ── Feuille 2 : Synthèse ────────────────────────────────────────
  const st = computeStats(list, d);
  const sy = wb.addWorksheet('Synthèse');
  sy.columns = [{ width: 26 }, { width: 12 }, { width: 12 }, { width: 12 }, { width: 12 }, { width: 12 }, { width: 12 }, { width: 14 }];
  titleBlock(sy, 'Synthèse des écarts', 8);
  const kpis: [string, string | number][] = [
    ['Total écarts', st.total], ['Ouverts', st.ouverts], ['En cours', st.enCours], ['Clôturés', st.clotures],
    ['Majeurs', st.majeurs], ['En retard', st.retard], ['Taux de clôture', `${Math.round(st.tauxCloture)} %`],
  ];
  let row = 4;
  for (const [k, v] of kpis) {
    sy.getCell(row, 1).value = k;
    sy.getCell(row, 1).font = { bold: true };
    sy.getCell(row, 2).value = v;
    sy.getCell(row, 2).font = { bold: true, size: 12 };
    [1, 2].forEach((c) => (sy.getCell(row, c).border = border));
    row++;
  }
  row += 1;
  const zh = sy.getRow(row);
  ['Zone', 'Total', ...GRAVITES.map((g) => g.label), 'Non clôturés', ...REFERENTIELS.map((r) => `ISO ${r.id}`)].forEach((h, i) => (zh.getCell(i + 1).value = h));
  sy.columns = Array.from({ length: 10 }, (_, i) => ({ width: i === 0 ? 26 : 13 }));
  styleHeader(zh);
  row++;
  for (const z of st.byZone) {
    const zl = list.filter((e) => e.zoneId === z.id);
    const vals = [z.name, z.total, z.majeur, z.mineur, z.observation, z.ouverts, ...REFERENTIELS.map((r) => zl.filter((e) => e.referentiel === r.id).length)];
    const r = sy.getRow(row++);
    vals.forEach((v, i) => {
      const c = r.getCell(i + 1);
      c.value = v;
      c.border = border;
      c.alignment = { horizontal: i ? 'center' : 'left' };
    });
  }
  row += 1;
  const mh = sy.getRow(row);
  ['Machine', 'Zone', 'Total', 'Non clôturés', '% du total'].forEach((h, i) => (mh.getCell(i + 1).value = h));
  styleHeader(mh);
  row++;
  for (const m of st.byMachine) {
    const r = sy.getRow(row++);
    [m.name, m.zone, m.total, m.ouverts, `${Math.round(m.pct)} %`].forEach((v, i) => {
      const c = r.getCell(i + 1);
      c.value = v;
      c.border = border;
      c.alignment = { horizontal: i ? 'center' : 'left' };
    });
  }
  row += 1;
  const ch = sy.getRow(row);
  ['Catégorie', 'Total', 'Référentiel'].forEach((h, i) => (ch.getCell(i + 1).value = h));
  styleHeader(ch);
  row++;
  for (const c of st.byCat) {
    const r = sy.getRow(row++);
    [c.name, c.value, refById(catById(c.id).referentiel).label].forEach((v, i) => {
      const cell = r.getCell(i + 1);
      cell.value = v;
      cell.border = border;
    });
  }

  // ── Feuille 3 : Plan d'actions (non clôturés) ──────────────────
  const pa = wb.addWorksheet("Plan d'actions", { views: [{ state: 'frozen', ySplit: 4 }] });
  const pcols = [
    { h: 'Réf.', w: 14 }, { h: 'Zone', w: 8 }, { h: 'Machine / Zone', w: 20 }, { h: 'Constat', w: 40 }, { h: 'Gravité', w: 12 },
    { h: 'Action', w: 44 }, { h: 'Type', w: 12 }, { h: 'Responsable', w: 16 }, { h: 'Délai', w: 11 }, { h: 'Statut', w: 14 },
  ];
  pa.columns = pcols.map((c) => ({ width: c.w }));
  titleBlock(pa, "Plan d'actions – écarts non clôturés", pcols.length);
  const ph = pa.getRow(4);
  pcols.forEach((c, i) => (ph.getCell(i + 1).value = c.h));
  styleHeader(ph);
  const open = list.filter((e) => e.statut !== 'cloture').sort((a, b) => (a.delai || '9999').localeCompare(b.delai || '9999'));
  for (const e of open) {
    const r = pa.addRow([
      e.ref, d.zoneMap.get(e.zoneId)?.code ?? '', targetLabel(e, d), e.titre, gravById(e.gravite).label, e.action || '— à définir —',
      e.actionType === 'correction' ? 'Correction' : e.actionType === 'corrective' ? 'Corrective' : '', e.responsable,
      e.delai ? fmtDate(e.delai) : '', statutById(e.statut).label + (isLate(e) ? ' (retard)' : ''),
    ]);
    r.eachCell({ includeEmpty: true }, (c) => {
      c.alignment = { vertical: 'top', wrapText: true };
      c.border = border;
    });
    if (isLate(e)) r.getCell(9).font = { bold: true, color: { argb: 'FFDC2626' } };
    if (!e.action) r.getCell(6).font = { italic: true, color: { argb: 'FFF59E0B' } };
  }

  // Impression : paysage, ajusté à la largeur de la page
  for (const sheet of wb.worksheets) {
    sheet.pageSetup = { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 } };
    sheet.pageSetup.printTitlesRow = '4:4';
  }
  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
