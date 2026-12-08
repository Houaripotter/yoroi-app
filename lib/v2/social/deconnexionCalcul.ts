/**
 * 8 décembre 2026 (Houari : « on ne peut pas se déconnecter facilement du compte en ligne ») : la partie pure de
 * la déconnexion, testée (__tests__/unit/deconnexion.test.ts). Aucun import de react-native ici.
 *
 * Deux règles :
 *  - l'ordre : d'abord dire au serveur d'oublier ce téléphone (il faut encore la session pour ça), puis couper le
 *    temps réel, fermer la session, oublier ce qui appartient au compte, et enfin prévenir les écrans ;
 *  - une étape qui échoue ou traîne (pas de réseau) n'empêche jamais les suivantes : la session est fermée quoi qu'il arrive.
 *
 * Ce qui n'est JAMAIS effacé : le suivi sur le téléphone (SQLite : séances, pesées, photos, programmes), les
 * sauvegardes et leurs réglages, les interrupteurs. Se reconnecter avec le même compte retrouve tout.
 */

/** Ce qui appartient au compte et part avec la déconnexion, en plus de la file d'envoi des classements */
export const CLES_COMPTE_EN_PLUS = ['yoroi.groupes.filVu'] as const;

/** Ce qu'on ne touche jamais, même si une clé du compte y ressemble */
const PROTEGEES = [/^yoroi\.sauvegarde/i, /^yoroi\.classements\.actif$/, /sauvegarde|backup|seances|pesee|photo|programme/i];

export function estProtegee(cle: string): boolean {
  return PROTEGEES.some((r) => r.test(cle));
}

/** Les clés AsyncStorage à oublier : celles du compte, sans doublon, jamais une clé protégée */
export function clesAOublier(clesDuCompte: readonly string[]): string[] {
  const toutes = [...clesDuCompte, ...CLES_COMPTE_EN_PLUS];
  return [...new Set(toutes)].filter((k) => typeof k === 'string' && k.length > 0 && !estProtegee(k));
}

/** Les clés que Supabase utilise pour ranger une session dans AsyncStorage (« sb-<projet>-auth-token ») */
export function estCleSessionSupabase(cle: string): boolean {
  return /^sb-[A-Za-z0-9-]+-auth-token(-code-verifier)?$/.test(cle);
}

export interface EtapesDeconnexion {
  /** Le serveur oublie ce téléphone (notifications Amis, notifications du Chat) : AVANT la fermeture de la session */
  desinscrire: Array<() => Promise<void>>;
  /** Plus aucun abonnement temps réel */
  arreterTempsReel: () => Promise<void>;
  /** Ferme la session Supabase sur ce téléphone (le compte reste sur le serveur) */
  fermerSession: () => Promise<void>;
  /** Vide ce qui appartient au compte : caches en mémoire, clés AsyncStorage, coffre du Chat fermé */
  oublierLocal: () => Promise<void>;
  /** Les écrans repassent à « non connecté » */
  prevenirEcrans: () => void;
}

export interface ResultatDeconnexion {
  /** Vrai si la session a bien été fermée */
  ok: boolean;
  /** Les étapes qui ont échoué (sans gravité, sauf « session ») */
  echecs: string[];
}

/** Attend au plus ms millisecondes : sans réseau, la déconnexion ne reste jamais bloquée */
export function avecDelai<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resoudre, rejeter) => {
    const t = setTimeout(() => rejeter(new Error('delai')), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resoudre(v);
      },
      (e) => {
        clearTimeout(t);
        rejeter(e);
      },
    );
  });
}

/** Lance les étapes dans le bon ordre ; chaque échec est noté, rien n'arrête la suite */
export async function deconnecter(e: EtapesDeconnexion, delaiMs = 6000): Promise<ResultatDeconnexion> {
  const echecs: string[] = [];
  const essayer = async (nom: string, f: () => Promise<void>) => {
    try {
      await avecDelai(f(), delaiMs);
    } catch {
      echecs.push(nom);
    }
  };
  const desinscriptions = await Promise.allSettled(e.desinscrire.map((f) => avecDelai(f(), delaiMs)));
  if (desinscriptions.some((r) => r.status === 'rejected')) echecs.push('desinscrire');
  await essayer('temps_reel', e.arreterTempsReel);
  await essayer('session', e.fermerSession);
  await essayer('local', e.oublierLocal);
  try {
    e.prevenirEcrans();
  } catch {
    echecs.push('ecrans');
  }
  return { ok: !echecs.includes('session'), echecs };
}
