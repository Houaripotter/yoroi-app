/**
 * components/messenger/habillage.ts : les habillages d'Yoroi Chat (13 novembre 2026)
 *
 * La maquette v9 validée par Houari (fenêtres façon années 2000), en trois
 * styles qu'on change d'un bouton dans la liste de contacts, comme sur la page
 * des maquettes (« Comparer les styles ») :
 *  - « Époque 2005 » : le verre bleu d'origine (par défaut) ;
 *  - « Version 2026 » : bulles, verre dépoli, photos rondes.
 * La palette lavande « YOROI v9 » reste dans le code mais n'est plus proposée.
 * Le choix est gardé dans le téléphone.
 *
 * M est la palette en cours : on la remplace en place, puis l'écran se
 * redessine. Les feuilles de style passent par vivants(), qui les recalcule
 * dès que l'habillage change.
 */
import { useEffect, useState } from 'react';
import { Platform, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { aTraduire } from '@/lib/i18n/marqueur';

export type HabillageId = 'epoque' | 'inro' | 'v2026';

type Palette = {
  /* commun à tous les écrans */
  fond1: string; fond2: string; fond3: string;
  carte: string; bord: string; surface: string; doux: string; teinte: string;
  encre: string; encre2: string; pale: string;
  accent: string; accent2: string;
  bulleMoi1: string; bulleMoi2: string; bulleLui: string;
  bouton1: string; bouton2: string; boutonTexte: string;
  rappelFond: string; rappelTexte: string; rappelBord: string;
  danger: string; ok: string;
  /* la fenêtre façon années 2000 (maquette v9) */
  barre1: string; barre2: string; barre3: string; barreTexte: string; barreBord: string;
  menu1: string; menu2: string; menuTexte: string;
  outils1: string; outils2: string; outilsTexte: string;
  panneau: string; sep: string; lien: string; horsLigne: string;
  cadre1: string; cadre2: string; cadreBord: string;
  xb1: string; xb2: string; xbBord: string; xbTexte: string;
  envoyer1: string; envoyer2: string; envoyerBord: string;
  chercher1: string; chercher2: string; chercherBord: string;
  taches1: string; taches2: string; tache1: string; tache2: string; tacheBord: string; tacheTexte: string;
  moiTexte: string;
};

const BASE_FENETRE = {
  envoyer1: '#6EA4EF', envoyer2: '#2C66C6', envoyerBord: '#2A5AA8',
  chercher1: '#7FD8B4', chercher2: '#3AA883', chercherBord: '#3F9B78',
  taches1: '#3F7FE0', taches2: '#2A5FC1', tache1: '#5D97EC', tache2: '#3A75D6', tacheBord: '#2357B3', tacheTexte: '#FFFFFF',
};

const PALETTES: Record<HabillageId, Palette> = {
  /* La maquette v9 validée : fenêtres lavande, cadres photo, texte Trebuchet */
  inro: {
    ...BASE_FENETRE,
    fond1: '#E7F5F6', fond2: '#FBFAFF', fond3: '#FFFFFF',
    carte: '#FFFFFF', bord: '#BFE0E3', surface: '#FFFFFF', doux: '#EAF5F6', teinte: '#DEF0F2',
    encre: '#14213D', encre2: '#5A6B86', pale: '#8A94A6',
    accent: '#45566C', accent2: '#6A8CFF',
    bulleMoi1: '#6EA4EF', bulleMoi2: '#2C66C6', bulleLui: '#FFFFFF',
    bouton1: '#6EA4EF', bouton2: '#2C66C6', boutonTexte: '#FFFFFF',
    rappelFond: '#FFF8C9', rappelTexte: '#14213D', rappelBord: '#E6D77A',
    danger: '#E04646', ok: '#3FB54A',
    barre1: '#FDFCFF', barre2: '#D4E8EA', barre3: '#B7D8DC', barreTexte: '#313D4C', barreBord: '#9DCDD2',
    menu1: '#FBFAFF', menu2: '#E2F0F2', menuTexte: '#27313D',
    outils1: '#FBFAFF', outils2: '#DEF0F2', outilsTexte: '#203A63',
    panneau: '#FFFFFF', sep: '#D3E0F2', lien: '#1E56B8', horsLigne: '#9AA3B2',
    cadre1: '#FFFFFF', cadre2: '#DEF0F2', cadreBord: '#A8B6C8',
    xb1: '#FFFFFF', xb2: '#DEF0F2', xbBord: '#A8B6C8', xbTexte: '#313D4C',
    moiTexte: '#1F2FA8',
  },
  /* Époque 2005 : le verre bleu d'origine */
  epoque: {
    ...BASE_FENETRE,
    fond1: '#DCE9F9', fond2: '#EEF4FC', fond3: '#FFFFFF',
    carte: '#FFFFFF', bord: '#9DB7DA', surface: '#FFFFFF', doux: '#EEF3FA', teinte: '#DCE8F8',
    encre: '#14213D', encre2: '#5A6B86', pale: '#8A94A6',
    accent: '#1B5FC1', accent2: '#3A8EF0',
    bulleMoi1: '#6EA4EF', bulleMoi2: '#2C66C6', bulleLui: '#FFFFFF',
    bouton1: '#6EA4EF', bouton2: '#2C66C6', boutonTexte: '#FFFFFF',
    rappelFond: '#FFF8C9', rappelTexte: '#14213D', rappelBord: '#E6D77A',
    danger: '#E04646', ok: '#3FB54A',
    // 14 novembre 2026 (Houari) : la barre de titre bleue des fenêtres des années 2000, titre en blanc
    barre1: '#6FA8F5', barre2: '#2F6FD6', barre3: '#1E56B8', barreTexte: '#FFFFFF', barreBord: '#17479E',
    menu1: '#F3F7FD', menu2: '#E2EBF8', menuTexte: '#1B2F57',
    outils1: '#FBFDFF', outils2: '#E3ECF9', outilsTexte: '#203A63',
    panneau: '#FFFFFF', sep: '#D3E0F2', lien: '#1B5FC1', horsLigne: '#9AA3B2',
    cadre1: '#FFFFFF', cadre2: '#E6EEFA', cadreBord: '#7F9FCB',
    xb1: '#FFFFFF', xb2: '#E3EDFA', xbBord: '#7F9FCB', xbTexte: '#14213D',
    chercher1: '#7FD48A', chercher2: '#3AA34A', chercherBord: '#2D8A3A',
    moiTexte: '#1F2FA8',
  },
  /* Version 2026 : la même messagerie si elle avait continué 20 ans (bulles, verre dépoli, photos rondes) */
  v2026: {
    // 14 novembre 2026 (Houari) : la Version 2026 passe dans les bleus, comme la messagerie de l'époque, plus de violet
    ...BASE_FENETRE,
    fond1: '#E3EEFC', fond2: '#EEF5FE', fond3: '#F7FBFF',
    carte: 'rgba(255,255,255,0.75)', bord: 'rgba(30,86,184,0.12)', surface: '#FFFFFF', doux: 'rgba(255,255,255,0.75)', teinte: '#DCEAFB',
    encre: '#10264D', encre2: '#5B6E8C', pale: '#8193AD',
    accent: '#2F6FD6', accent2: '#5A9BF2',
    bulleMoi1: '#5A9BF2', bulleMoi2: '#1E56B8', bulleLui: '#FFFFFF',
    bouton1: '#5A9BF2', bouton2: '#1E56B8', boutonTexte: '#FFFFFF',
    rappelFond: 'rgba(255,236,170,0.75)', rappelTexte: '#10264D', rappelBord: 'transparent',
    danger: '#E5484D', ok: '#3FB54A',
    barre1: 'rgba(255,255,255,0.6)', barre2: 'rgba(255,255,255,0.6)', barre3: 'rgba(255,255,255,0.6)', barreTexte: '#10264D', barreBord: 'transparent',
    menu1: 'transparent', menu2: 'transparent', menuTexte: '#10264D',
    outils1: 'transparent', outils2: 'transparent', outilsTexte: '#2B4470',
    panneau: 'transparent', sep: 'transparent', lien: '#1E56B8', horsLigne: '#9AA3B2',
    cadre1: '#FFFFFF', cadre2: '#FFFFFF', cadreBord: '#3FB54A',
    xb1: '#FFFFFF', xb2: '#FFFFFF', xbBord: 'rgba(30,86,184,0.15)', xbTexte: '#2B4470',
    envoyer1: '#5A9BF2', envoyer2: '#1E56B8', envoyerBord: 'transparent',
    taches1: 'rgba(255,255,255,0.5)', taches2: 'rgba(255,255,255,0.5)', tache1: '#FFFFFF', tache2: '#FFFFFF', tacheBord: 'rgba(30,86,184,0.1)', tacheTexte: '#2B4470',
    moiTexte: '#FFFFFF',
  },
};

/** 13 novembre 2026 (Houari) : l'utilisateur choisit entre Époque 2005 et Version 2026 */
export const HABILLAGES: { id: HabillageId; nom: string }[] = [
  { id: 'epoque', nom: aTraduire('Époque 2005') },
  { id: 'v2026', nom: 'Version 2026' },
];

/** La palette en cours, modifiée en place */
export const M: Palette = { ...PALETTES.epoque };

/** Les réglages de forme de l'habillage en cours */
export const H = {
  id: 'epoque' as HabillageId,
  /** fenêtres façon années 2000 (Époque et v9) ; faux en 2026 */
  retro: true,
  /** Version 2026 : bulles, photos rondes, verre dépoli */
  bulles: false,
  sombre: false,
  /** la police des fenêtres d'époque */
  police: Platform.select({ ios: 'Trebuchet MS', android: 'sans-serif', default: undefined }) as string | undefined,
  version: 0,
};

/** Arrondi : petit pour les fenêtres d'époque, franc en 2026 */
export function R(r: number): number {
  return H.bulles ? r : Math.min(r, 8);
}

/** La police du rétro, à étaler dans un style de texte */
export function P(): { fontFamily?: string } {
  return H.police ? { fontFamily: H.police } : {};
}

const CLE = 'inro_messenger_habillage';
const abonnes = new Set<() => void>();

function appliquer(id: HabillageId) {
  Object.assign(M, PALETTES[id]);
  H.id = id;
  H.retro = id !== 'v2026';
  H.bulles = id === 'v2026';
  H.sombre = false;
  H.police = id === 'v2026' ? undefined : Platform.select({ ios: 'Trebuchet MS', android: 'sans-serif', default: undefined });
  H.version += 1;
  abonnes.forEach((f) => f());
}

export function choisirHabillage(id: HabillageId) {
  appliquer(id);
  void AsyncStorage.setItem(CLE, id).catch(() => undefined);
}

export function habillageSuivant() {
  const i = HABILLAGES.findIndex((h) => h.id === H.id);
  choisirHabillage(HABILLAGES[(i + 1) % HABILLAGES.length].id);
}

let charge = false;
/** L'habillage en cours ; l'écran se redessine quand il change */
export function useHabillage(): HabillageId {
  const [id, setId] = useState<HabillageId>(H.id);
  useEffect(() => {
    const f = () => setId(H.id);
    abonnes.add(f);
    if (!charge) {
      charge = true;
      void AsyncStorage.getItem(CLE).then(async (v) => {
        // 14 novembre 2026 (Houari) : une fois, on repasse en « Époque 2005 », le style le plus proche de l'époque
        const CLE_RETOUR = 'inro_messenger_habillage_retour_epoque';
        if (v === 'v2026' && !(await AsyncStorage.getItem(CLE_RETOUR).catch(() => null))) {
          void AsyncStorage.setItem(CLE_RETOUR, '1').catch(() => undefined);
          choisirHabillage('epoque');
          return;
        }
        if (v === 'inro' && H.id !== 'epoque') appliquer('epoque');
        else if ((v === 'epoque' || v === 'v2026') && v !== H.id) appliquer(v);
      }).catch(() => undefined);
    }
    return () => { abonnes.delete(f); };
  }, []);
  return id;
}

/** Une feuille de style recalculée quand l'habillage change */
export function vivants<T extends StyleSheet.NamedStyles<T>>(fabrique: () => T): T {
  let version = -1;
  let cache = {} as T;
  return new Proxy({} as T, {
    get(_c, cle) {
      if (version !== H.version) { cache = StyleSheet.create(fabrique()); version = H.version; }
      return (cache as Record<string | symbol, unknown>)[cle];
    },
  });
}
