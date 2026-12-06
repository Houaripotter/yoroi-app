/**
 * 7 décembre 2026 (Houari : « c'est trop compliqué d'ajouter des amis », « il faut que celui qui se fait ajouter valide ») :
 * les demandes d'amis. Recherche par pseudo, suggestions (tes contacts INRO qui ont YOROI, les amis de tes amis),
 * demande, réponse (accepter ou refuser), annulation. Toutes les écritures passent par le serveur.
 */
import { DeviceEventEmitter } from 'react-native';
import { rpc } from './compte';
import type { StatutDemande } from './compte';
import { CLASSEMENTS_CHANGED_EVENT } from './supabase';

/** Les demandes changent avec les amis : même événement que les classements (déjà écouté par l'onglet Amis) */
export const DEMANDES_AMIS_CHANGED_EVENT = CLASSEMENTS_CHANGED_EVENT;

export type RelationProfil = 'ami' | 'envoyee' | 'recue' | null;

export interface ProfilTrouve {
  id: string;
  pseudo: string;
  avatar: string;
  relation: RelationProfil;
}

export interface Suggestion {
  id: string;
  pseudo: string;
  avatar: string;
  raison: 'inro' | 'commun';
  communs: number;
}

export interface DemandeAmi {
  id: string;
  pseudo: string;
  avatar: string;
  sens: 'recue' | 'envoyee';
  date: string;
}

function changer(): void {
  DeviceEventEmitter.emit(CLASSEMENTS_CHANGED_EVENT);
}

/** Les pseudos qui commencent par ce texte (2 lettres au moins), avec l'état de la relation */
export async function chercherProfils(texte: string): Promise<ProfilTrouve[]> {
  const q = texte.trim().replace(/^@/, '');
  if (q.length < 2 || !/^[A-Za-z0-9_.]+$/.test(q)) return [];
  const r = await rpc<{ user_id: string; pseudo: string; avatar_key: string; statut: RelationProfil }[]>('yoroi_chercher_profils', { p_texte: q });
  return (r ?? []).map((x) => ({ id: x.user_id, pseudo: x.pseudo, avatar: x.avatar_key, relation: x.statut ?? null }));
}

export async function lireSuggestions(): Promise<Suggestion[]> {
  const r = await rpc<{ user_id: string; pseudo: string; avatar_key: string; raison: 'inro' | 'commun'; communs: number }[]>('yoroi_suggestions_amis');
  return (r ?? []).map((x) => ({ id: x.user_id, pseudo: x.pseudo, avatar: x.avatar_key, raison: x.raison, communs: x.communs ?? 0 }));
}

export async function lireDemandes(): Promise<DemandeAmi[]> {
  const r = await rpc<{ user_id: string; pseudo: string; avatar_key: string; sens: 'recue' | 'envoyee'; created_at: string }[]>('yoroi_mes_demandes_amis');
  return (r ?? []).map((x) => ({ id: x.user_id, pseudo: x.pseudo, avatar: x.avatar_key, sens: x.sens, date: x.created_at }));
}

export async function demanderAmi(id: string): Promise<StatutDemande> {
  const s = await rpc<StatutDemande>('yoroi_demander_ami', { p_autre: id });
  changer();
  return s;
}

export async function repondreAmi(id: string, accepter: boolean): Promise<void> {
  await rpc<null>('yoroi_repondre_ami', { p_autre: id, p_accepter: accepter });
  changer();
}

/** Retirer sa demande envoyée (même appel que retirer un ami : la ligne disparaît dans les deux sens) */
export async function annulerDemande(id: string): Promise<void> {
  await rpc<null>('remove_friend', { p_other: id });
  changer();
}
