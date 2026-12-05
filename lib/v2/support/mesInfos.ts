/**
 * « Mes infos » (5 decembre 2026, repris de l'ecran du meme nom d'INRO) : les infos que l'equipe YOROI
 * peut demander pour aider quelqu'un ou lui offrir Premium (parrainage a venir). L'identifiant RevenueCat
 * passe en premier : c'est lui qui permet d'accorder un Premium offert depuis le tableau RevenueCat.
 *
 * Ce fichier est PUR (aucun appel natif) et teste dans __tests__/unit/mesInfos.test.ts :
 *  - lignesMesInfos : les valeurs brutes vers les lignes affichees, dans l'ordre ;
 *  - texteMesInfos : le texte de « Tout copier » (« Libellé : valeur », une info par ligne) ;
 *  - blocMailMesInfos : le meme bloc, ajoute en bas du mail au support (app/settings/aide.tsx).
 * Une info introuvable n'a pas de ligne : aucune valeur n'est jamais inventee.
 * Aucune donnee de sante, de poids ni de seance ici : seulement l'etat de l'app et du telephone.
 * La lecture des vraies valeurs est dans lib/v2/support/lireMesInfos.ts.
 */
import { traduire, LOCALE } from '@/lib/i18n/tr';

export type TypeAbonnement = 'gratuit' | 'premium' | 'offert';

export type InfosBrutes = {
  /** identifiant client RevenueCat (Purchases.getAppUserID) */
  identifiant?: string | null;
  abonnement?: TypeAbonnement | null;
  /** fin de l'abonnement (ms), s'il y en a une */
  finAbonnement?: number | null;
  /** vrai si l'abonnement se renouvelle seul a cette date */
  renouvellement?: boolean | null;
  version?: string | null;
  build?: string | null;
  telephone?: string | null;
  /** « iOS », « iPadOS », « Android » */
  systeme?: string | null;
  versionSysteme?: string | null;
  langue?: string | null;
  /** pseudo des classements entre amis, seulement s'il est connecte */
  pseudo?: string | null;
  /** derniere sauvegarde en ligne chiffree (ms) */
  sauvegardeEnLigne?: number | null;
  /** derniere sauvegarde automatique rangee sur le telephone (ms) */
  sauvegardeLocale?: number | null;
  /** derniere copie hors du telephone : iCloud, Google Drive, partage (ms) */
  copieCloud?: number | null;
  unitePoids?: 'kg' | 'lb' | null;
  fuseau?: string | null;
  /** Apple Sante ou Health Connect */
  sante?: { nom: string; etat: 'connecte' | 'non_connecte' | 'indisponible' } | null;
  /** AAAA-MM-JJ (lib/v2/installation.ts) */
  premierLancement?: string | null;
  premierLancementEstime?: boolean | null;
};

export type CleInfo =
  | 'identifiant'
  | 'abonnement'
  | 'version'
  | 'telephone'
  | 'systeme'
  | 'langue'
  | 'pseudo'
  | 'sauvegardeEnLigne'
  | 'sauvegardeLocale'
  | 'copieCloud'
  | 'unitePoids'
  | 'fuseau'
  | 'sante'
  | 'premierLancement';

export type LigneInfo = { cle: CleInfo; libelle: string; valeur: string; mono?: boolean };

/** Texte propre ou null (vide, espaces, non texte) */
function propre(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const t = v.trim();
  return t ? t : null;
}

function horodatage(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null;
}

/** « 5 décembre 2026 » */
export function dateLisible(ms: number, locale: string = LOCALE): string {
  return new Date(ms).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
}

/** « 5 décembre 2026, 14:05 » */
export function dateHeureLisible(ms: number, locale: string = LOCALE): string {
  const d = new Date(ms);
  const h = d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  return `${dateLisible(ms, locale)}, ${h}`;
}

/** « 2026-03-14 » (jour local) vers un horodatage, null si illisible */
function jourVersMs(j: unknown): number | null {
  if (typeof j !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(j);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12);
  return Number.isFinite(d.getTime()) ? d.getTime() : null;
}

function valeurAbonnement(b: InfosBrutes, locale: string): string | null {
  const fin = horodatage(b.finAbonnement);
  const date = fin ? dateLisible(fin, locale) : null;
  switch (b.abonnement) {
    case 'gratuit':
      return traduire('Gratuit');
    case 'premium':
      if (!date) return traduire('Premium');
      return b.renouvellement ? traduire('Premium, renouvelé le {0}', date) : traduire('Premium, jusqu’au {0}', date);
    case 'offert':
      return date ? traduire('Premium offert, jusqu’au {0}', date) : traduire('Premium offert');
    default:
      return null;
  }
}

/** Les lignes a afficher, dans l'ordre. Une info absente n'a pas de ligne. */
export function lignesMesInfos(b: InfosBrutes, locale: string = LOCALE): LigneInfo[] {
  const out: LigneInfo[] = [];
  const ajouter = (cle: CleInfo, libelle: string, valeur: string | null, mono?: boolean) => {
    if (valeur) out.push(mono ? { cle, libelle, valeur, mono } : { cle, libelle, valeur });
  };

  ajouter('identifiant', traduire('Ton identifiant'), propre(b.identifiant), true);
  ajouter('abonnement', traduire('Abonnement'), valeurAbonnement(b, locale));

  const version = propre(b.version);
  const build = propre(b.build);
  ajouter('version', traduire('Version de l’app'), version ? (build ? `${version} (${build})` : version) : null);

  ajouter('telephone', traduire('Téléphone'), propre(b.telephone));
  const sys = propre(b.systeme);
  const vSys = propre(b.versionSysteme);
  ajouter('systeme', traduire('Système'), sys ? (vSys ? `${sys} ${vSys}` : sys) : null);
  ajouter('langue', traduire('Langue de l’app'), propre(b.langue));
  ajouter('pseudo', traduire('Pseudo des classements'), propre(b.pseudo));

  const enLigne = horodatage(b.sauvegardeEnLigne);
  ajouter('sauvegardeEnLigne', traduire('Dernière sauvegarde en ligne'), enLigne ? dateHeureLisible(enLigne, locale) : null);
  const surTel = horodatage(b.sauvegardeLocale);
  ajouter('sauvegardeLocale', traduire('Dernière sauvegarde sur le téléphone'), surTel ? dateHeureLisible(surTel, locale) : null);
  const cloud = horodatage(b.copieCloud);
  ajouter('copieCloud', traduire('Dernière copie dans ton cloud'), cloud ? dateHeureLisible(cloud, locale) : null);

  ajouter('unitePoids', traduire('Unité de poids'), b.unitePoids === 'kg' || b.unitePoids === 'lb' ? b.unitePoids : null);
  ajouter('fuseau', traduire('Fuseau horaire'), propre(b.fuseau));

  const nomSante = propre(b.sante?.nom);
  if (nomSante && b.sante) {
    const etat = b.sante.etat === 'connecte' ? traduire('Connecté') : b.sante.etat === 'non_connecte' ? traduire('Non connecté') : b.sante.etat === 'indisponible' ? traduire('Indisponible sur cet appareil') : null;
    ajouter('sante', nomSante, etat);
  }

  const premier = jourVersMs(b.premierLancement);
  if (premier) {
    const d = dateLisible(premier, locale);
    ajouter('premierLancement', traduire('Premier lancement'), b.premierLancementEstime ? traduire('{0}, estimé', d) : d);
  }
  return out;
}

/** « Libellé : valeur », une info par ligne, avec « YOROI, mes infos » en tete (sauf entete: false) */
export function texteMesInfos(lignes: readonly LigneInfo[], opts: { entete?: boolean } = {}): string {
  const corps = lignes.map((l) => `${l.libelle} : ${l.valeur}`);
  return (opts.entete === false ? corps : [traduire('YOROI, mes infos'), ...corps]).join('\n');
}

/** Le bloc ajoute en bas du mail au support, sous une ligne simple, ou '' sans aucune info */
export function blocMailMesInfos(lignes: readonly LigneInfo[]): string {
  if (!lignes.length) return '';
  return `\n\n\n${traduire('Infos pour l’équipe :')}\n${texteMesInfos(lignes, { entete: false })}`;
}
