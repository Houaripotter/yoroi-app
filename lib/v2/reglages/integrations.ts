/**
 * « Apps et appareils connectés » (12 décembre 2026, comme Hevy 3.5.0 : toutes les intégrations au même endroit).
 * Ce fichier dit, pour chaque ligne de la page (app/settings/integrations.tsx), si elle est connectée, à partir de
 * ce que l'app sait déjà. Rien n'est lu ici : l'écran passe ce qu'il a lu. Pur, testé dans
 * __tests__/unit/integrations.test.ts.
 */

export type EtatIntegration = 'connecte' | 'non_connecte' | 'inconnu';

export type IdIntegration = 'sante' | 'montre' | 'balance' | 'reprise' | 'fichiers' | 'cloud' | 'synchro' | 'amis' | 'inro';

/** Ce que l'écran a lu ; undefined : pas encore lu (l'état reste vide, sans clignoter) */
export type LecturesIntegrations = {
  /** mode de Apple Santé ou Health Connect ('live' : relié) */
  santeMode?: string | null;
  /** la montre : null quand le pont n'existe pas (Android, simulateur) */
  montre?: { jumelee: boolean; installee: boolean } | null;
  /** une routine reprise d'une autre app (Hevy, Strong...) existe */
  repriseFaite?: boolean;
  /** dossier iCloud Drive ou Google Drive choisi pour la copie automatique, ou copie iCloud réussie */
  cloud?: { dossier: boolean; succesICloud: number } | null;
  /** nombre d'appareils synchronisés */
  synchroNb?: number;
  /** session du compte (Amis, sauvegarde en ligne) ouverte */
  compte?: boolean;
  /** profil INRO trouvé sur le même compte */
  inro?: boolean;
};

const oui = (b: boolean | undefined): EtatIntegration => (b === undefined ? 'inconnu' : b ? 'connecte' : 'non_connecte');

/** L'état de chaque ligne. La balance et les fichiers (GPX, TCX) n'ont pas de lien durable : jamais « connecté ». */
export function etatIntegration(id: IdIntegration, l: LecturesIntegrations): EtatIntegration {
  switch (id) {
    case 'sante':
      return l.santeMode === undefined ? 'inconnu' : oui(l.santeMode === 'live');
    case 'montre':
      if (l.montre === undefined) return 'inconnu';
      return oui(!!l.montre && l.montre.jumelee && l.montre.installee);
    case 'reprise':
      return oui(l.repriseFaite);
    case 'cloud':
      if (l.cloud === undefined) return 'inconnu';
      return oui(!!l.cloud && (l.cloud.dossier || l.cloud.succesICloud > 0));
    case 'synchro':
      return l.synchroNb === undefined ? 'inconnu' : oui(l.synchroNb > 0);
    case 'amis':
      return oui(l.compte);
    case 'inro':
      // sans compte, INRO ne peut pas être relié
      if (l.compte === false) return 'non_connecte';
      return oui(l.inro);
    case 'balance':
    case 'fichiers':
    default:
      return 'inconnu';
  }
}

/** Combien de lignes sont connectées, parmi celles qui peuvent l'être */
export function compterConnectees(ids: readonly IdIntegration[], l: LecturesIntegrations): { connectees: number; total: number } {
  const reliables = ids.filter((id) => id !== 'balance' && id !== 'fichiers');
  return { connectees: reliables.filter((id) => etatIntegration(id, l) === 'connecte').length, total: reliables.length };
}
