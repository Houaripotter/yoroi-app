/**
 * Petit message « À jour » apres un tirer pour actualiser (28 octobre 2026).
 * Fichier sans dependance (pas de react-native) : l'hote <ToastActualiser /> est monte une seule fois
 * dans app/_layout.tsx, n'importe quel ecran ou service peut afficher un message.
 */
export type ToneToast = 'ok' | 'erreur';
/** 6 décembre 2026 (règle 1 de la vidéo « app premium » : pouvoir annuler) : un bouton facultatif, « Annuler » le plus souvent */
export type ActionToast = { libelle: string; faire: () => void };
export type MessageToast = { id: number; texte: string; ton: ToneToast; action?: ActionToast };

let seq = 0;
let courant: MessageToast | null = null;
const ecouteurs = new Set<(m: MessageToast | null) => void>();

function diffuser() {
  ecouteurs.forEach((l) => {
    try {
      l(courant);
    } catch {
      // un ecouteur defaillant ne bloque pas les autres
    }
  });
}

/** Affiche un message court en bas de l'ecran ; le suivant remplace le precedent */
export function montrerToast(texte: string, ton: ToneToast = 'ok', action?: ActionToast): void {
  if (!texte) return;
  courant = { id: ++seq, texte, ton, ...(action ? { action } : {}) };
  diffuser();
}

/** Appelee par l'hote quand le message a fini de s'afficher */
export function effacerToast(id: number): void {
  if (courant?.id !== id) return;
  courant = null;
  diffuser();
}

export function ecouterToast(l: (m: MessageToast | null) => void): () => void {
  ecouteurs.add(l);
  return () => {
    ecouteurs.delete(l);
  };
}

export function toastCourant(): MessageToast | null {
  return courant;
}
