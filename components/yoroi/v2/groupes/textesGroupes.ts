/**
 * Groupes, étapes 3, 4 et 5 (8 décembre 2026) : les textes des groupes (types, erreurs), traduits.
 */
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import type { ErreurGroupe, GenreGroupe } from '@/lib/v2/social/groupesLogique';

export function nomGenre(g: GenreGroupe | string): string {
  switch (g) {
    case 'club':
      return traduire('Club');
    case 'salle':
      return traduire('Salle');
    case 'equipe':
      return traduire('Équipe');
    case 'promo':
      return traduire('Promo');
    case 'service':
      return traduire('Service');
    case 'garde':
      return traduire('Garde');
    default:
      return traduire('Autre');
  }
}

export function texteMembres(n: number): string {
  return traduirePluriel(n, n > 1, '{0} membre', '{0} membres', n);
}

export function messageGroupe(mot: ErreurGroupe | string): string {
  switch (mot) {
    case 'non_connecte':
      return traduire('Ta connexion a expiré. Reconnecte toi.');
    case 'chat_requis':
      return traduire('Les groupes passent par le Chat. Ouvre d’abord ton compte Chat.');
    case 'profil_requis':
      return traduire('Choisis d’abord ton pseudo dans Amis.');
    case 'nom_reserve':
      return traduire('Ce nom est réservé. Choisis en un autre.');
    case 'description_reserve':
      return traduire('Cette description fait croire à un groupe officiel. Change la.');
    case 'ressemble_patient':
      return traduire('Ce texte ressemble à une info patient. Retire la.');
    case 'acces_bientot':
      return traduire('« Sur demande » arrive bientôt. Choisis Ouvert pour l’instant.');
    case 'trop_de_creations':
      return traduire('5 groupes créés aujourd’hui, c’est le maximum. Réessaie demain.');
    case 'trop_de_groupes_admin':
      return traduire('Tu gères déjà 20 groupes, c’est le maximum.');
    case 'trop_de_groupes':
      return traduire('Tu es déjà dans 100 groupes, c’est le maximum.');
    case 'code_inconnu':
      return traduire('Ce code ne marche pas. Vérifie les 8 caractères ou demande un nouveau code.');
    case 'code_expire':
      return traduire('Ce code a expiré. Demande un nouveau code à un admin du groupe.');
    case 'interdit':
      return traduire('Tu ne peux pas rejoindre ce groupe.');
    case 'groupe_complet':
      return traduire('Ce groupe est complet : 200 membres au maximum.');
    case 'trop_d_essais':
      return traduire('Trop d’essais. Réessaie dans une heure.');
    case 'nommer_admin':
      return traduire('Nomme d’abord un autre admin avant de partir.');
    case 'pas_membre':
      return traduire('Tu ne fais plus partie de ce groupe.');
    case 'pas_admin':
      return traduire('Seul un admin du groupe peut faire ça.');
    case 'donnees_invalides':
      return traduire('Quelque chose ne va pas dans ce que tu as écrit. Vérifie et réessaie.');
    // étapes 4 et 5 : la discussion et le fil du groupe
    case 'groupe_lie':
      return traduire('Ce groupe s’ouvre depuis sa page de groupe, avec son code de groupe.');
    case 'moderation_requise':
      return traduire('Le filtre n’a pas pu vérifier ta publication. Réessaie.');
    case 'contenu_refuse':
      return traduire('Le texte ou la photo ne respecte pas les règles. Change le et réessaie.');
    case 'filtre_indisponible':
      return traduire('Le filtre des photos ne répond pas. Réessaie dans un moment.');
    case 'trop_de_publications':
      return traduire('30 publications de groupe aujourd’hui, c’est le maximum. Réessaie demain.');
    case 'publication_inconnue':
      return traduire('Cette publication n’existe plus.');
    case 'photo_absente':
      return traduire('La photo n’est pas partie. Réessaie.');
    case 'photo_trop_lourde':
      return traduire('La photo est trop lourde. Essaie une autre.');
    case 'deja_publie':
      return traduire('C’est déjà publié.');
    case 'action_impossible':
      return traduire('Ce n’est pas possible ici.');
    case 'indisponible':
      return traduire('Les groupes arrivent bientôt.');
    case 'reseau':
      return traduire('Pas de réseau. Réessaie plus tard.');
    default:
      return traduire('Une erreur est survenue. Réessaie plus tard.');
  }
}
