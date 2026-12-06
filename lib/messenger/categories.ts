/**
 * lib/messenger/categories.ts : les catégories de la liste de contacts (14 novembre 2026)
 *
 * Comme à l'époque : Collègues, Promo, Famille... On les crée, on les renomme,
 * on les supprime, et on y range ses contacts (appui long sur un contact,
 * puis « Déplacer vers… »).
 *
 * La catégorie d'un contact est gardée dans la base (contacts.categorie,
 * 40 caractères au plus). La liste des catégories, elle, est gardée dans le
 * téléphone : ainsi une catégorie encore vide existe quand même.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { sb } from './client';

export const CATEGORIE_DEFAUT = 'Contacts';
export const LONGUEUR_MAX = 40;

const cle = (moi: string) => `inro_messenger_categories_${moi}`;

/** Un nom propre : sans espaces en trop, 40 caractères au plus */
export function nettoyer(nom: string): string {
  return nom.replace(/\s+/g, ' ').trim().slice(0, LONGUEUR_MAX);
}

export async function lireCategories(moi: string): Promise<string[]> {
  try {
    const v = await AsyncStorage.getItem(cle(moi));
    const l = v ? (JSON.parse(v) as unknown) : [];
    return Array.isArray(l) ? l.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export async function garderCategories(moi: string, liste: string[]): Promise<void> {
  await AsyncStorage.setItem(cle(moi), JSON.stringify(Array.from(new Set(liste)))).catch(() => undefined);
}

/** Toutes les catégories à afficher : celles du téléphone, puis celles des contacts, sans doublon */
export function fusionner(locales: string[], desContacts: string[]): string[] {
  const vues = new Set<string>();
  const res: string[] = [];
  [...locales, ...desContacts].forEach((c) => { if (c && !vues.has(c)) { vues.add(c); res.push(c); } });
  return res;
}

/** Range un contact dans une catégorie (seulement dans MA liste) */
export async function deplacerContact(contact: string, categorie: string): Promise<void> {
  const { error } = await sb().from('contacts').update({ categorie: nettoyer(categorie) || CATEGORIE_DEFAUT }).eq('contact', contact);
  if (error) throw error;
}

/** Renomme une catégorie pour tous les contacts qui y sont */
export async function renommerDansLaBase(ancien: string, nouveau: string): Promise<void> {
  const { error } = await sb().from('contacts').update({ categorie: nettoyer(nouveau) || CATEGORIE_DEFAUT }).eq('categorie', ancien);
  if (error) throw error;
}
