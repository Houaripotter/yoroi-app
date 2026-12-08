/**
 * 8 décembre 2026 (Houari : « faire mieux qu'Instagram et TikTok ») : les gestes de l'espace Amis s'affichent
 * tout de suite (j'aime, suivre, accepter un ami, commenter), puis le serveur confirme.
 * S'il refuse, l'écran revient proprement en arrière et un message clair le dit.
 * Calculs purs, sans réseau ni composant : testés dans __tests__/unit/filOptimiste.test.ts.
 */

/** Le minimum d'une publication pour ces calculs */
export interface PubMin {
  id: string;
  author: string;
  likes: number;
  liked_by_me: boolean;
  followed_by_me?: boolean;
  comments: number;
}

/** Ce que le fil diffuse quand un j'aime change (au lieu de tout relire) */
export interface EvenementJaime {
  genre: 'jaime';
  id: string;
  aime: boolean;
}

export function estEvenementJaime(x: unknown): x is EvenementJaime {
  const e = x as Partial<EvenementJaime> | null | undefined;
  return !!e && e.genre === 'jaime' && typeof e.id === 'string' && typeof e.aime === 'boolean';
}

/** L'état du cœur après être passé à « aime » (vrai ou faux) : le compte suit, jamais sous zéro */
export function etatJaime(avant: { aime: boolean; nb: number }, aime: boolean): { aime: boolean; nb: number } {
  if (avant.aime === aime) return avant;
  return { aime, nb: Math.max(0, avant.nb + (aime ? 1 : -1)) };
}

/** La liste avec une publication passée à « aime ». Les autres gardent le même objet (les cartes ne se redessinent pas). */
export function appliquerJaime<T extends PubMin>(liste: T[], id: string, aime: boolean): T[] {
  let change = false;
  const r = liste.map((p) => {
    if (p.id !== id || p.liked_by_me === aime) return p;
    change = true;
    const e = etatJaime({ aime: p.liked_by_me, nb: p.likes }, aime);
    return { ...p, liked_by_me: e.aime, likes: e.nb };
  });
  return change ? r : liste;
}

/** Toutes les publications d'un auteur marquées « suivi » (ou plus suivi, pour revenir en arrière) */
export function marquerSuivi<T extends PubMin>(liste: T[], auteur: string, suivi: boolean): T[] {
  let change = false;
  const r = liste.map((p) => {
    if (p.author !== auteur || !!p.followed_by_me === suivi) return p;
    change = true;
    return { ...p, followed_by_me: suivi };
  });
  return change ? r : liste;
}

/** Les champs qui comptent pour l'affichage : si rien n'a changé, on garde l'ancien objet */
function pareil(a: Record<string, unknown>, b: Record<string, unknown>): boolean {
  const cles = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of cles) {
    const x = a[k];
    const y = b[k];
    if (x === y) continue;
    if (x && y && typeof x === 'object' && typeof y === 'object') {
      if (JSON.stringify(x) !== JSON.stringify(y)) return false;
      continue;
    }
    return false;
  }
  return true;
}

/**
 * Le fil relu remplace l'ancien, mais une publication inchangée garde son objet d'avant :
 * les cartes déjà affichées ne bougent pas, la photo ne clignote pas, la position de lecture reste.
 */
export function fusionnerFil<T extends { id: string }>(anciennes: T[] | null, nouvelles: T[]): T[] {
  if (!anciennes?.length) return nouvelles;
  const parId = new Map(anciennes.map((p) => [p.id, p]));
  let identique = anciennes.length === nouvelles.length;
  const r = nouvelles.map((n, i) => {
    const a = parId.get(n.id);
    const garde = a && pareil(a as unknown as Record<string, unknown>, n as unknown as Record<string, unknown>) ? a : n;
    if (garde !== anciennes[i]) identique = false;
    return garde;
  });
  return identique ? anciennes : r;
}

/**
 * Faire un geste tout de suite à l'écran, puis le confirmer.
 *  appliquer : met l'écran à jour ; serveur : l'appel ; annuler : remet l'écran comme avant.
 * Renvoie ce que le serveur a répondu, ou { erreur } après être revenu en arrière.
 */
export async function geste<T>(o: { appliquer: () => void; serveur: () => Promise<T>; annuler: () => void }): Promise<{ ok: true; valeur: T } | { ok: false; erreur: unknown }> {
  o.appliquer();
  try {
    return { ok: true, valeur: await o.serveur() };
  } catch (erreur) {
    o.annuler();
    return { ok: false, erreur };
  }
}

/**
 * Le j'aime d'une carte : chaque toucher change ce que la personne VEUT, tout de suite à l'écran.
 * Un seul appel part à la fois ; à son retour, si l'état du serveur n'est pas celui voulu (toucher pendant
 * l'envoi), on rebascule. En cas d'erreur, on revient au dernier état confirmé par le serveur.
 * Le serveur ne sait que basculer (toggle_like) : c'est pour ça qu'on compare au lieu d'envoyer chaque toucher.
 */
export class BasculeJaime {
  private confirme: boolean;
  private voulu: boolean;
  private enCours = false;

  constructor(
    aime: boolean,
    private basculer: () => Promise<boolean>,
    private afficher: (aime: boolean) => void,
    private echec: (e: unknown) => void,
  ) {
    this.confirme = aime;
    this.voulu = aime;
  }

  /** La publication a été relue : son état fait foi s'il n'y a rien en cours. Vrai si c'est pris en compte. */
  recaler(aime: boolean): boolean {
    if (this.enCours) return false;
    this.confirme = aime;
    this.voulu = aime;
    return true;
  }

  /** Le serveur a changé le j'aime par un autre chemin (une réaction l'ajoute) : on le prend tel quel */
  forcer(aime: boolean): boolean {
    if (this.enCours) return false;
    this.confirme = aime;
    this.voulu = aime;
    this.afficher(aime);
    return true;
  }

  get occupe(): boolean {
    return this.enCours;
  }

  get etat(): boolean {
    return this.voulu;
  }

  /** Vouloir aimer (vrai), ne plus aimer (faux), ou basculer (sans valeur) */
  async vouloir(aime?: boolean): Promise<void> {
    const cible = aime ?? !this.voulu;
    if (cible === this.voulu) return;
    this.voulu = cible;
    this.afficher(cible);
    if (this.enCours) return;
    this.enCours = true;
    try {
      let tours = 0;
      while (this.confirme !== this.voulu && tours < 4) {
        tours += 1;
        this.confirme = await this.basculer();
      }
      if (this.confirme !== this.voulu) {
        this.voulu = this.confirme;
        this.afficher(this.confirme);
      }
    } catch (e) {
      this.voulu = this.confirme;
      this.afficher(this.confirme);
      this.echec(e);
    } finally {
      this.enCours = false;
    }
  }
}
