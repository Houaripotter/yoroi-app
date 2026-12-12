/**
 * Ce qui se synchronise par element entre tes telephones (28 octobre 2026), cle par cle.
 *
 * `ancienne` : la cle partait deja dans l'ancienne synchro (valeur entiere, la plus recente gagne). Un telephone
 * pas encore a jour l'envoie toujours ainsi : elle est alors fusionnee sans rien retirer (./fusion.ts).
 * Les autres cles ne partent que vers un telephone qui connait le format par element : un ancien telephone
 * ne les recoit pas, et les recevra entieres le jour ou il sera mis a jour.
 *
 * `type` regroupe les cles pour l'ecran de synchro (« 3 partenaires, 12 entrees du carnet »).
 * `apres` : ce qu'il faut refaire ici quand la cle a change (ecrans prevenus, rappels reprogrammes).
 */
import { DeviceEventEmitter } from 'react-native';
import type { SpecForme } from './fusion';

export type TypeSynchro =
  | 'partenaires' | 'records' | 'charges' | 'photos' | 'carnet' | 'seances_enregistrees' | 'programmes'
  | 'scene' | 'objectifs' | 'eau' | 'rappels' | 'reglages' | 'donnees';

export interface SpecCle extends SpecForme {
  cle: string;
  type: TypeSynchro;
  ancienne?: boolean;
  /** evenements emis quand la valeur a change ici (sans contenu) */
  evenements?: readonly string[];
  apres?: () => Promise<void>;
  /** ce qui arrive pour cette cle est range dans une autre cle (photos : les fichiers ne voyagent pas) */
  recuDans?: string;
  /** cle remplie seulement par ce qui arrive, jamais envoyee */
  jamaisEnvoyee?: boolean;
}

/** Programme en cours : les numeros de seance de ce telephone (trainingId) ne partent pas */
function programmeSansSeancesLocales(brut: string): string {
  try {
    const o = JSON.parse(brut);
    if (!o || typeof o !== 'object' || !Array.isArray(o.faits)) return brut;
    return JSON.stringify({ ...o, faits: o.faits.map((f: Record<string, unknown>) => {
      if (!f || typeof f !== 'object') return f;
      const { trainingId: _t, ...reste } = f;
      return reste;
    }) });
  } catch {
    return brut;
  }
}

/** Programme recu : chaque jour fait retrouve le numero de seance de ce telephone s'il le connaissait */
function programmeAvecSeancesLocales(recu: string, local: string | null): string {
  try {
    const o = JSON.parse(recu);
    const l = local ? JSON.parse(local) : null;
    if (!o || !Array.isArray(o.faits) || !l || !Array.isArray(l.faits) || l.id !== o.id) return recu;
    const ici = new Map<string, unknown>();
    for (const f of l.faits) if (f && f.trainingId != null) ici.set(`${f.date}|${f.jourId}`, f.trainingId);
    return JSON.stringify({ ...o, faits: o.faits.map((f: Record<string, unknown>) => {
      const t = f ? ici.get(`${f.date}|${f.jourId}`) : undefined;
      return t != null ? { ...f, trainingId: t } : f;
    }) });
  } catch {
    return recu;
  }
}

/** Informations des photos prises sur tes autres telephones (sans le fichier) */
export const CLE_PHOTOS_AUTRES = '@yoroi_photos_autres_telephones_v1';

const emettre = (nom: string, charge?: unknown) => {
  try { DeviceEventEmitter.emit(nom, charge); } catch { /* sans ecran ouvert */ }
};

export const CLES_ELEMENTS: readonly SpecCle[] = [
  // ── deja dans l'ancienne synchro ──
  {
    cle: '@yoroi_sparring_partners', type: 'partenaires', ancienne: true, forme: 'liste',
    // photo et videos : des fichiers de ce telephone, jamais envoyes
    champsLocaux: ['photoUri', 'media'],
    sousListes: [{ champ: 'notes' }, { champ: 'missions' }],
    evenements: ['YOROI_PARTNERS_CHANGED'],
  },
  { cle: '@yoroi_personal_records', type: 'records', ancienne: true, forme: 'objet' },
  // charge d'une seance : son numero de seance est propre a ce telephone
  { cle: '@yoroi_training_loads', type: 'charges', ancienne: true, forme: 'liste', champsLocaux: ['trainingId'] },
  { cle: '@yoroi_photo_history', type: 'photos', ancienne: true, forme: 'liste' },

  // ── nouvelles cles (format par element seulement) ──
  // Photos de progression : la synchro ne transfere pas de fichier. Les informations de chaque photo (date, poids,
  // pose, notes) partent sans le chemin du fichier, et arrivent a part, dans une cle que l'ecran des photos ne lit
  // pas : aucune vignette vide n'apparait, et rien ne se perd le jour ou les fichiers voyageront.
  { cle: '@yoroi_photos_v2', type: 'photos', forme: 'liste', champsLocaux: ['file_uri', 'base64'], recuDans: CLE_PHOTOS_AUTRES },
  { cle: CLE_PHOTOS_AUTRES, type: 'photos', forme: 'liste', jamaisEnvoyee: true },
  // le carnet est range sans @ (lib/carnetService.ts) : l'ancienne liste '@yoroi_benchmarks_v2' ne trouvait rien
  { cle: 'yoroi_benchmarks_v2', type: 'carnet', forme: 'liste', sousListes: [{ champ: 'entries' }], evenements: ['YOROI_DATA_CHANGED'] },
  { cle: 'yoroi_skills_v2', type: 'carnet', forme: 'liste', sousListes: [{ champ: 'notes' }], evenements: ['YOROI_DATA_CHANGED'] },
  // Mes seances (lib/v2/seance/mesSeances.ts, MES_SEANCES_EVENT)
  { cle: 'yoroi_mes_seances_v1', type: 'seances_enregistrees', forme: 'liste', evenements: ['YOROI_MES_SEANCES_CHANGED'] },
  // Tes programmes construits (lib/v2/programmes/monProgramme.ts) : le registre est rempli de nouveau
  {
    cle: 'yoroi_programmes_perso_v1', type: 'programmes', forme: 'liste',
    apres: async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        await (require('@/lib/v2/programmes/monProgramme') as typeof import('@/lib/v2/programmes/monProgramme')).chargerProgrammesPerso();
      } catch { /* relu a la prochaine ouverture */ }
      emettre('YOROI_PROGRAMME_CHANGED');
    },
  },
  {
    cle: 'yoroi_programme_actif_v1', type: 'programmes', forme: 'valeur',
    nettoyerValeur: programmeSansSeancesLocales, completerValeur: programmeAvecSeancesLocales,
    evenements: ['YOROI_PROGRAMME_CHANGED'],
  },
  { cle: 'yoroi_programmes_favoris_v1', type: 'programmes', forme: 'liste', evenements: ['YOROI_PROGRAMME_CHANGED'] },
  { cle: 'yoroi_materiel_v1', type: 'programmes', forme: 'valeur', evenements: ['YOROI_PROGRAMME_CHANGED'] },
  { cle: 'yoroi_salle_machines_v1', type: 'programmes', forme: 'valeur', evenements: ['YOROI_PROGRAMME_CHANGED'] },
  // Scene, personnage, objectifs de l'onboarding, blocs de l'accueil (lib/v2/espace.ts) : champ par champ
  {
    cle: 'yoroi_espace_v1', type: 'scene', forme: 'objet',
    apres: async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const espace = require('@/lib/v2/espace') as typeof import('@/lib/v2/espace');
        emettre(espace.ESPACE_CHANGED_EVENT, await espace.getEspace());
      } catch { /* relu a la prochaine ouverture */ }
    },
  },
  // 2 novembre 2026 : la valeur est un objet ({ gagnees, essai, essayees }). Declaree en liste, elle ne se lisait pas
  // et ne partait jamais. Le cache en memoire est relu (fusion avec ce qui est deja gagne ici, rien ne se perd).
  {
    cle: '@yoroi_scenes_gagnees_v1', type: 'scene', forme: 'objet', evenements: ['yoroi:scenes_gagnees'],
    apres: async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        await (require('@/lib/v2/dojo/recompensesScenes') as typeof import('@/lib/v2/dojo/recompensesScenes')).chargerScenesGagnees();
      } catch { /* relu a la prochaine ouverture */ }
    },
  },
  // 2 novembre 2026 : ton Dojo (XP, coffres, reprise de ton rang, sceaux deja fetes) partage entre tes appareils
  // (lib/v2/dojo/partageDojo.ts). Une ligne par element, rien n'est jamais retire.
  {
    cle: 'yoroi_dojo_partage_v1', type: 'scene', forme: 'liste', idChamp: 'k',
    apres: async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        await (require('@/lib/v2/armure') as typeof import('@/lib/v2/armure')).appliquerPartageDojo();
      } catch { /* applique au prochain echange */ }
    },
  },
  // Objectifs
  { cle: '@yoroi_user_goals', type: 'objectifs', forme: 'liste' },
  { cle: '@yoroi_v2_sante_ring_goals', type: 'objectifs', forme: 'objet' },
  { cle: '@yoroi_hydration_goal', type: 'objectifs', forme: 'valeur', evenements: ['HYDRATION_GOAL_CHANGED'] },
  // Eau : un total par jour, le plus recent gagne pour chaque jour
  { cle: '@yoroi_hydration_history', type: 'eau', forme: 'liste', idChamp: 'date' },
  // Rappels : seulement les reglages, les notifications sont reprogrammees sur ce telephone
  {
    cle: '@yoroi_notification_settings', type: 'rappels', forme: 'objet',
    apres: async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        await (require('@/lib/notificationService') as typeof import('@/lib/notificationService')).notificationService.initialize();
      } catch { /* reprogrammees au prochain lancement */ }
    },
  },
  { cle: '@yoroi_smart_reminders_settings', type: 'rappels', forme: 'objet' },
  // Revue du 30 octobre 2026 : les reglages de la seance en direct, jusque la gardes sur un seul appareil
  // cran de la machine ou de la poulie, par exercice (lib/v2/seances/reglagesMachine.ts) : champ par champ
  { cle: 'yoroi_reglages_machine_v1', type: 'reglages', forme: 'objet' },
  // 3 novembre 2026 : kilos ou plaques, par exercice (lib/v2/seances/plaques.ts) : champ par champ, comme le cran
  { cle: 'yoroi_unite_charge_v1', type: 'reglages', forme: 'objet' },
  // 31 octobre 2026 : le cardio de fin de seance choisi par jour du programme, et ta derniere pente et vitesse (lib/v2/seances/cardioChoix.ts)
  {
    cle: 'yoroi_cardio_choix_v1', type: 'programmes', forme: 'objet',
    evenements: ['YOROI_PROGRAMME_CHANGED'],
    apres: async () => {
      try {
        await (require('@/lib/v2/seances/cardioJour') as typeof import('@/lib/v2/seances/cardioJour')).hydraterChoix();
      } catch { /* relu a la prochaine ouverture */ }
    },
  },
  { cle: 'yoroi_cardio_reglages_v1', type: 'reglages', forme: 'objet' },
  // 1er novembre 2026 : les « Non merci » aux suggestions d'habitude de fin de séance (lib/v2/seances/habitudesFin.ts)
  { cle: 'yoroi_habitudes_fin_v1', type: 'reglages', forme: 'objet' },
  // exercices ecartes (lib/v2/seances/exercicesEcartes.ts) : un par nom, « Remettre » laisse une pierre tombale
  {
    cle: 'yoroi_exercices_ecartes_v1', type: 'programmes', forme: 'liste', idChamp: 'nom',
    evenements: ['YOROI_PROGRAMME_CHANGED'],
    apres: async () => {
      try {
        // la copie en memoire lue par les seances des programmes (perso.ts) est relue
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        await (require('@/lib/v2/seances/exercicesEcartes') as typeof import('@/lib/v2/seances/exercicesEcartes')).chargerEcartes();
      } catch { /* relue a la prochaine ouverture */ }
    },
  },
  // interrupteur du minuteur de repos (lib/v2/seances/minuteurRepos.ts) : '0' ou '1'
  { cle: 'yoroi_minuteur_repos_v1', type: 'reglages', forme: 'valeur' },
  // 31 octobre 2026 : interrupteur Sonnerie de fin de repos (lib/v2/seances/alarmeRepos.ts) : '0' ou '1'
  { cle: 'yoroi_sonnerie_fin_repos_v1', type: 'reglages', forme: 'valeur' },
  // 31 octobre 2026 : tes machines ajoutees depuis « Changer d'exercice » (lib/v2/seances/machinesPerso.ts), une par nom
  {
    cle: 'yoroi_machines_perso_v1', type: 'programmes', forme: 'liste', idChamp: 'nom',
    apres: async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        await (require('@/lib/v2/seances/machinesPerso') as typeof import('@/lib/v2/seances/machinesPerso')).chargerMachinesPerso();
      } catch { /* relues a la prochaine ouverture */ }
    },
  },
  // 1er novembre 2026 (AQ) : les mesures importees que les colonnes de YOROI ne gardent pas (lib/v2/mesures/), une par id
  { cle: 'yoroi_mesures_brutes_v1', type: 'donnees', forme: 'liste', idChamp: 'id', evenements: ['YOROI_DATA_CHANGED'] },
  // 1er novembre 2026 (AT) : contexte de chaque pesee (heure, appareil, moment, a jeun) et pesees de seance (lib/v2/mesures/contextePesee.ts)
  { cle: 'yoroi_contexte_pesees_v1', type: 'donnees', forme: 'liste', idChamp: 'id', evenements: ['YOROI_DATA_CHANGED'] },
  // 1er novembre 2026 (AT) : poignet, cheville, genou, fessiers, taille la plus etroite, biceps contracte (lib/v2/mesures/mensurationsPlus.ts)
  { cle: 'yoroi_mensurations_plus_v1', type: 'donnees', forme: 'liste', idChamp: 'id', evenements: ['YOROI_DATA_CHANGED'] },
  // 1er novembre 2026 (AU) : forme du matin, biomarqueurs, plis cutanes (lib/v2/mesures/), une entree par id
  { cle: 'yoroi_forme_matin_v1', type: 'donnees', forme: 'liste', idChamp: 'id', evenements: ['YOROI_DATA_CHANGED'] },
  { cle: 'yoroi_biomarqueurs_v1', type: 'donnees', forme: 'liste', idChamp: 'id', evenements: ['YOROI_DATA_CHANGED'] },
  { cle: 'yoroi_plis_v1', type: 'donnees', forme: 'liste', idChamp: 'id', evenements: ['YOROI_DATA_CHANGED'] },
  // 1er novembre 2026 (AU) : « Ce que tu suis », niveau d'affichage du corps (lib/v2/mesures/niveauSuivi.ts)
  { cle: 'yoroi_niveau_suivi_v1', type: 'reglages', forme: 'objet', evenements: ['YOROI_NIVEAU_SUIVI'] },
  // 31 octobre 2026 : supersets gardes dans le programme (lib/v2/programmes/enchainements.ts), un jour a la fois
  {
    cle: 'yoroi_enchainements_v1', type: 'programmes', forme: 'objet',
    evenements: ['YOROI_PROGRAMME_CHANGED'],
    apres: async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        await (require('@/lib/v2/programmes/enchainements') as typeof import('@/lib/v2/programmes/enchainements')).chargerEnchainements();
      } catch { /* relus a la prochaine ouverture */ }
    },
  },
  // 12 décembre 2026 (Hevy 3.5.0) : l'ordre des exercices gardé pour un jour du programme (lib/v2/programmes/ordreGarde.ts)
  {
    cle: 'yoroi_ordre_exos_v1', type: 'programmes', forme: 'objet',
    evenements: ['YOROI_PROGRAMME_CHANGED'],
    apres: async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        await (require('@/lib/v2/programmes/ordreGarde') as typeof import('@/lib/v2/programmes/ordreGarde')).chargerOrdres();
      } catch { /* relu a la prochaine ouverture */ }
    },
  },
];

/**
 * Revue du 30 octobre 2026 : evenement emis apres un enregistrement qui n'a pas d'autre evenement (cran, exercice
 * ecarte, minuteur). lib/peerSyncService.ts l'ecoute : l'envoi part 4 s apres vers les appareils appaires relies.
 */
export const EVENEMENT_A_SYNCHRONISER = 'YOROI_SYNCHRO_A_ENVOYER';

export function signalerASynchroniser(): void {
  try { DeviceEventEmitter.emit(EVENEMENT_A_SYNCHRONISER); } catch { /* sans synchro */ }
}

export const SPEC_PAR_CLE = new Map(CLES_ELEMENTS.map((s) => [s.cle, s]));

/** Cles de l'ancienne synchro desormais fusionnees par element */
export const CLES_ANCIENNES_PAR_ELEMENT = new Set(CLES_ELEMENTS.filter((s) => s.ancienne).map((s) => s.cle));
