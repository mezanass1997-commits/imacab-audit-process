import type { Category, Gravite, Referentiel, Statut, Zone } from './types';

export const ZONE_COLORS = ['#0891b2', '#ea580c', '#4f46e5', '#be123c', '#15803d', '#a16207', '#7c3aed', '#0369a1'];

export const DEFAULT_ZONES: Zone[] = ['IND', 'THS', 'DOM', 'PVC', 'MT', 'COR'].map((code, i) => ({
  id: `zone-${code.toLowerCase()}`,
  code,
  name: code,
  color: ZONE_COLORS[i % ZONE_COLORS.length],
  order: i,
}));

export const REFERENTIELS: { id: Referentiel; label: string; short: string; theme: string; color: string }[] = [
  { id: '9001', label: 'ISO 9001 – Qualité', short: 'Qualité', theme: 'SMQ', color: '#2b7de9' },
  { id: '45001', label: 'ISO 45001 – SST', short: 'SST', theme: 'SST', color: '#dc2626' },
  { id: '50001', label: 'ISO 50001 – Énergie', short: 'Énergie', theme: 'SMEn', color: '#f59e0b' },
  { id: '14001', label: 'ISO 14001 – Environnement', short: 'Environ.', theme: 'SME', color: '#15803d' },
];

export const GRAVITES: { id: Gravite; label: string; color: string; cls: string }[] = [
  { id: 'majeur', label: 'Majeur', color: '#dc2626', cls: 'bg-red-50 text-red-700 ring-1 ring-red-200 dark:bg-transparent dark:text-red-300 dark:ring-red-500/40' },
  { id: 'mineur', label: 'Mineur', color: '#f97316', cls: 'bg-orange-50 text-orange-700 ring-1 ring-orange-200 dark:bg-transparent dark:text-orange-300 dark:ring-orange-500/40' },
  { id: 'observation', label: 'Observation', color: '#64748b', cls: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200 dark:bg-transparent dark:text-slate-300 dark:ring-slate-500/40' },
];

export const STATUTS: { id: Statut; label: string; color: string; cls: string }[] = [
  { id: 'ouvert', label: 'Ouvert', color: '#dc2626', cls: 'bg-red-50 text-red-700 ring-1 ring-red-200 dark:bg-transparent dark:text-red-300 dark:ring-red-500/40' },
  { id: 'en_cours', label: 'En cours', color: '#f59e0b', cls: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200 dark:bg-transparent dark:text-amber-300 dark:ring-amber-500/40' },
  { id: 'cloture', label: 'Clôturé', color: '#059669', cls: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-transparent dark:text-emerald-300 dark:ring-emerald-500/40' },
];

// Catégories issues des constats des audits internes (2024 → 2026)
export const CATEGORIES: Category[] = [
  {
    id: 'cat-maitrise', name: 'Maîtrise opérationnelle', color: '#2b7de9', referentiel: '9001', clause: 'ISO 9001 §8.5.1',
    templates: ['Paramètres hors consigne', 'Fiche technique absente / non figée', "Démarrage sans demande d'essai", 'Autocontrôle non réalisé', 'Mode dégradé sans instruction temporaire', 'Spécification de contrôle absente'],
  },
  {
    id: 'cat-documents', name: 'Documents & enregistrements', color: '#0369a1', referentiel: '9001', clause: 'ISO 9001 §7.5',
    templates: ['Cahier machine incomplet', 'Check-list non renseignée', 'Document non maîtrisé par le SMQ', 'Document non à jour', 'Traçabilité incomplète'],
  },
  {
    id: 'cat-nc', name: 'Produit non conforme', color: '#be123c', referentiel: '9001', clause: 'ISO 9001 §8.7 / §10.2',
    templates: ['Produit NC sans étiquette', "Fiche d'anomalie non renseignée", 'Défaut spark non traité', 'Composant non agréé client', 'Risque de frottement / écrasement'],
  },
  {
    id: 'cat-metrologie', name: 'Métrologie / DMS', color: '#7c3aed', referentiel: '9001', clause: 'ISO 9001 §7.1.5 / ISO 50001 §6.6',
    templates: ['Équipement non étalonné', "Changement d'affectation non autorisé", "Mauvaises conditions d'utilisation", 'DMS non enregistré', 'Afficheur / capteur en panne'],
  },
  {
    id: 'cat-infra', name: 'Infrastructure / Maintenance', color: '#0d9488', referentiel: '9001', clause: 'ISO 9001 §7.1.3',
    templates: ['Équipement mal entretenu', "Fuite d'huile", 'Machine non nettoyée', 'Programme des arrêts non respecté', 'Organe de réglage défectueux'],
  },
  {
    id: 'cat-secu-machine', name: 'Sécurité machine', color: '#dc2626', referentiel: '45001', clause: 'ISO 45001 §8.1.2 – Code du travail art. 281/282',
    templates: ['Switch de sécurité désactivé', 'Porte de protection ouverte en activité', 'Protection endommagée', 'Accessoire de levage usé / non identifié', 'Risque de chute de charge'],
  },
  {
    id: 'cat-electrique', name: 'Sécurité électrique', color: '#9333ea', referentiel: '45001', clause: 'ISO 45001 §8.1.2 – Arrêté viziriel du 11/06/1949',
    templates: ['Coffret / armoire électrique ouvert', 'Câble électrique non protégé', 'Indice de protection IP non respecté', 'Habilitation électrique non démontrée'],
  },
  {
    id: 'cat-urgence', name: "Situations d'urgence / 5S", color: '#db2777', referentiel: '45001', clause: 'ISO 45001 §8.2 / ISO 9001 §7.1.4',
    templates: ['Extincteur inaccessible / règles APSAD', 'Passage piéton bloqué', 'Règles 5S non appliquées', 'Bac à sable / sciure absent', 'Risque de glissade'],
  },
  {
    id: 'cat-energie', name: 'Énergie (UES)', color: '#f59e0b', referentiel: '50001', clause: 'ISO 50001 §8.1',
    templates: ["Fuite d'air comprimé", "Fuite d'air comprimé récurrente", "Éclairage allumé pendant l'arrêt", 'Calorifuge absent / endommagé', 'Équipement en marche à vide', 'Température process hors consigne'],
  },
  {
    id: 'cat-dechets', name: 'Déchets', color: '#a16207', referentiel: '14001', clause: 'ISO 14001 §8.1',
    templates: ['Tri des déchets non respecté', 'Poubelle / bac manquant', 'Déchet dangereux non identifié', 'Emballage souillé réutilisé', 'Zone de stockage déchets non respectée'],
  },
  {
    id: 'cat-chimique', name: 'Produits chimiques / Rejets', color: '#15803d', referentiel: '14001', clause: 'ISO 14001 §8.1 / §8.2',
    templates: ['Stockage sans bac de rétention', 'Rejet dans les égouts', 'Émission atmosphérique non maîtrisée', 'Conditions de stockage non respectées', 'Fiche de données de sécurité absente'],
  },
  {
    id: 'cat-competence', name: 'Compétence / Sensibilisation', color: '#65a30d', referentiel: '9001', clause: 'ISO 9001 §7.2 / §7.3',
    templates: ['Personnel non sensibilisé', 'Qualification opérateur non démontrée', 'Prestataire non sensibilisé', 'Éco-gestes non appliqués'],
  },
  { id: 'cat-autre', name: 'Autre', color: '#64748b', referentiel: '9001', clause: '', templates: [] },
];

export const catById = (id: string) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
export const refById = (id: string) => REFERENTIELS.find((r) => r.id === id) ?? REFERENTIELS[0];
export const gravById = (id: string) => GRAVITES.find((g) => g.id === id) ?? GRAVITES[2];
export const statutById = (id: string) => STATUTS.find((s) => s.id === id) ?? STATUTS[0];
