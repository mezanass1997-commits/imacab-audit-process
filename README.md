# IMACAB Audit Process

Application mobile (Android / PWA) de saisie et de suivi des **écarts d'audit interne** par **zone** et par **machine**,
sur le même modèle que *IMACAB Gemba Walk*.

## Fonctionnalités

- **Zones** : IND, THS, DOM, PVC, MT, COR (code, libellé et couleur modifiables).
- **Machines** : ajout unitaire ou en masse (une machine par ligne, ou `Code ; Nom`), activation / désactivation.
- **Saisie d'écart** sur une zone entière ou sur une machine :
  - catégorie avec constats types issus des audits 2024 → 2026 (énergie, sécurité machine, électrique, déchets…),
  - référentiel ISO 9001 / 45001 / 50001 / 14001 et clause d'exigence pré-remplie,
  - gravité (Majeur / Mineur / Observation), preuves, photos (caméra ou galerie),
  - action, type (correction / corrective), responsable et délai,
  - statut Ouvert → En cours → Clôturé, avec date de clôture et vérification de l'efficacité.
- **Tableau de bord** filtrable par période, zone, **machine**, référentiel, catégorie, gravité et statut :
  KPIs (total, non clôturés, majeurs, en retard, taux de clôture, sans action), graphiques par zone, référentiel,
  catégorie, top machines, évolution mensuelle, écarts prioritaires.
- **Fiche machine** : statistiques et historique des écarts de la machine.
- **Export Excel** : registre des écarts, synthèse (zones, machines, catégories), plan d'actions.
- **Export PowerPoint** : page de garde, synthèse avec graphiques, une diapo par constat
  (exigence, constat, photos, actions), plan d'actions.
- **Sauvegarde / restauration** JSON (photos incluses). Fonctionne hors ligne : les données restent sur l'appareil (IndexedDB).

## Stack

React 18 · TypeScript · Vite · Tailwind CSS · Dexie (IndexedDB) · Recharts · ExcelJS · PptxGenJS · Capacitor 6 (Android) · PWA.

## Développement

```bash
npm install
npm run dev
```

## APK Android

Chaque push sur `main` lance le workflow **Build APK** (GitHub Actions) ;
l'APK est téléchargeable dans l'onglet *Actions* → dernier run → *Artifacts*.

En local (Android Studio / SDK installés) :

```bash
npm run build
npx cap add android   # première fois seulement
npx cap sync android
cd android && ./gradlew assembleDebug
```

**Lien direct vers le dernier APK :**
https://github.com/mezanass1997-commits/imacab-audit-process/raw/apk/IMACAB-Audit-Process.apk

## iPhone (iOS)

L'application est publiée comme **PWA** sur GitHub Pages :
https://mezanass1997-commits.github.io/imacab-audit-process/

Sur iPhone : ouvrir le lien dans **Safari** → bouton **Partager** → **Sur l'écran d'accueil**.
L'app s'ouvre alors en plein écran, fonctionne hors ligne et garde ses données sur l'appareil.
