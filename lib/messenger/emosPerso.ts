/**
 * lib/messenger/emosPerso.ts : les émoticônes perso
 *
 * 15 novembre 2026 (Houari) : comme à l'époque, chacun peut faire ses propres
 * émoticônes avec une image de son téléphone. L'image, réduite à 128 points,
 * part dans l'espace public « avatars », dans le dossier de la personne. La
 * table emoticones_perso garde le code (:pxabcdefgh:) et l'adresse : celui qui
 * reçoit le message retrouve l'image par son code (migration 20261115160000).
 */
import { useEffect, useState } from 'react';
import * as FileSystem from 'expo-file-system/legacy';
import { File } from 'expo-file-system';
import { SaveFormat, manipulateAsync } from 'expo-image-manipulator';
import { sb } from './client';

export type EmoPerso = { code: string; url: string };

const urls = new Map<string, string | null>();
const enAttente = new Set<string>();
const abonnes = new Set<() => void>();
let minuterie: ReturnType<typeof setTimeout> | null = null;

function prevenir() { abonnes.forEach((f) => f()); }

/** Les codes perso commencent par « px » suivis de 8 lettres */
export function estCodePerso(code: string): boolean {
  return /^px[a-z]{8}$/.test(code);
}

/** Demande les adresses des codes inconnus, par paquets, une fois */
function charger(code: string) {
  if (urls.has(code) || enAttente.has(code)) return;
  enAttente.add(code);
  if (minuterie) return;
  minuterie = setTimeout(async () => {
    minuterie = null;
    const codes = Array.from(enAttente);
    enAttente.clear();
    try {
      const { data } = await sb().from('emoticones_perso').select('code, url').in('code', codes);
      const trouves = new Map(((data as EmoPerso[]) ?? []).map((e) => [e.code, e.url]));
      codes.forEach((c) => urls.set(c, trouves.get(c) ?? null));
    } catch {
      // pas de réseau : on réessaiera au prochain affichage
    }
    prevenir();
  }, 60);
}

/** L'adresse de l'image d'un code perso (null tant qu'elle n'est pas connue) */
export function useUrlEmoPerso(code: string): string | null {
  const [, maj] = useState(0);
  useEffect(() => {
    const f = () => maj((n) => n + 1);
    abonnes.add(f);
    charger(code);
    return () => { abonnes.delete(f); };
  }, [code]);
  return urls.get(code) ?? null;
}

/** Mes émoticônes perso, la plus récente d'abord */
export async function mesEmosPerso(): Promise<EmoPerso[]> {
  const { data: u } = await sb().auth.getUser();
  if (!u.user) return [];
  const { data } = await sb().from('emoticones_perso').select('code, url').eq('membre', u.user.id).order('cree_le', { ascending: false });
  const l = (data as EmoPerso[]) ?? [];
  l.forEach((e) => urls.set(e.code, e.url));
  return l;
}

function nouveauCode(): string {
  const a = 'abcdefghijklmnopqrstuvwxyz';
  let c = 'px';
  for (let i = 0; i < 8; i++) c += a[Math.floor(Math.random() * a.length)];
  return c;
}

/** Crée une émoticône à partir d'une image du téléphone, déjà recadrée en carré */
export async function creerEmoPerso(uri: string): Promise<EmoPerso> {
  const { data: u } = await sb().auth.getUser();
  const id = u.user?.id;
  if (!id) throw new Error('non_connecte');
  const petit = await manipulateAsync(uri, [{ resize: { width: 128, height: 128 } }], { compress: 0.9, format: SaveFormat.PNG });
  let data: Uint8Array;
  try {
    data = await new File(petit.uri).bytes();
  } catch {
    const b64 = await FileSystem.readAsStringAsync(petit.uri, { encoding: FileSystem.EncodingType.Base64 });
    data = Uint8Array.from(globalThis.atob(b64), (ch) => ch.charCodeAt(0));
  }
  const code = nouveauCode();
  const chemin = `${id}/emo_${code}.png`;
  const { error } = await sb().storage.from('avatars').upload(chemin, data, { contentType: 'image/png', upsert: false });
  if (error) throw error;
  const url = sb().storage.from('avatars').getPublicUrl(chemin).data.publicUrl;
  const { error: e2 } = await sb().from('emoticones_perso').insert({ code, membre: id, url });
  if (e2) throw e2;
  urls.set(code, url);
  prevenir();
  return { code, url };
}

/** Retire une de mes émoticônes perso (les messages déjà envoyés montreront un petit carré vide) */
export async function retirerEmoPerso(code: string): Promise<void> {
  const { data: u } = await sb().auth.getUser();
  const id = u.user?.id;
  if (!id) return;
  await sb().from('emoticones_perso').delete().eq('code', code).eq('membre', id);
  await sb().storage.from('avatars').remove([`${id}/emo_${code}.png`]);
  urls.set(code, null);
  prevenir();
}
