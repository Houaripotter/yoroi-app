/**
 * lib/messenger/types.ts : les données de la messagerie, telles qu'elles sont
 * dans la base (supabase/migrations/20261113000000_messenger.sql).
 */

export type StatutId =
  | 'en_ligne' | 'occupe' | 'de_retour' | 'absent' | 'au_telephone' | 'parti_manger'
  | 'en_garde' | 'au_dechoc' | 'pause_cafe' | 'hors_ligne';

export type Profil = {
  id: string;
  pseudo: string;
  message_perso: string;
  /** 14 novembre 2026 : ce que j'écoute, écrit à la main (vide si rien) */
  ecoute?: string;
  image_perso: string;
  statut: StatutId;
  /** 15 novembre 2026 : rempli seulement pour mon propre profil */
  code_ami?: string;
  qui_peut_ajouter: 'tous' | 'code' | 'personne';
  qui_peut_wizzer: 'contacts' | 'personne';
  /** « personne » : j'apparais toujours hors ligne */
  qui_peut_voir?: 'tous' | 'personne';
  /** au bout de combien de temps mes messages s'effacent */
  duree_messages?: '24h' | '72h' | '7j' | 'toujours';
  vu_le: string;
  /** 15 novembre 2026 : la scène choisie (bandeau), vue par les contacts */
  scene?: string | null;
};

export type TypeMessage = 'texte' | 'wizz' | 'dispo' | 'reponse_dispo' | 'fiche' | 'systeme' | 'alerte_materiel' | 'dessin' | 'jeu' | 'photo' | 'fichier' | 'vocal';

/** Une ligne de « Quoi de neuf » */
export type Nouvelle = { id: string; qui: string; quoi: 'message_perso' | 'image_perso' | 'arrivee_groupe'; detail: string; conversation_id: string | null; cree_le: string };

export type Message = {
  id: string;
  conversation_id: string;
  auteur: string | null;
  type: TypeMessage;
  corps: string;
  donnees: Record<string, unknown>;
  repond_a: string | null;
  epingle: boolean;
  risque_patient: boolean;
  cree_le: string;
  expire_le: string;
  /** 17 novembre 2026 : message chiffré de bout en bout, rangé seulement sur ce téléphone */
  chiffre?: boolean;
  /** 17 novembre 2026 : pas encore parti (pas de réseau), il repartira tout seul */
  enAttenteEnvoi?: boolean;
  /** 18 novembre 2026 : corrigé par son auteur (affiché « Modifié ») */
  modifie_le?: string | null;
};

export type Conversation = {
  id: string;
  type: 'direct' | 'groupe';
  titre: string | null;
  /** 8 décembre 2026 (groupes, étape 4) : aussi les types des groupes de YOROI et d'INRO */
  genre_groupe: 'promo' | 'service' | 'autre' | 'club' | 'salle' | 'equipe' | 'garde' | null;
  code_invitation: string | null;
  /** 15 novembre 2026 : le fond partagé, vu par les deux */
  fond?: string | null;
};

export type Membre = {
  conversation_id: string; membre: string; role: 'admin' | 'membre'; lu_jusqua: string;
  /** 18 novembre 2026 : mes réglages de cette conversation (sourdine, épinglée en haut, archivée) */
  sourdine_jusqua?: string | null; epinglee?: boolean; archivee?: boolean;
};

export type Demande = { id: string; de: string; pour: string; mot: string; etat: 'en_attente' | 'acceptee' | 'refusee'; cree_le: string };
/** 16 novembre 2026 : « Veux-tu rejoindre mon groupe ? » */
export type InvitationGroupe = { id: string; conversation_id: string; de: string; titre: string | null; nb_membres: number; cree_le: string };

/** Une conversation telle que la liste l'affiche */
export type ConvListe = Conversation & {
  membres: Membre[];
  /** 8 décembre 2026 (groupes, étape 4) : la conversation d'un groupe de YOROI ou d'INRO, son app d'origine et son groupe */
  groupeApp?: 'yoroi' | 'inro' | null;
  groupeId?: string | null;
  /** pour une conversation à deux : l'autre personne */
  autre?: Profil;
  dernier?: Message;
  nonLus: number;
  /** 18 novembre 2026 : ma propre ligne de membre (mes réglages de la conversation) */
  moi?: Membre;
};

/** La présence en direct : qui a l'app ouverte en ce moment */
export type Presence = {
  id: string; mobile: boolean; depuis: number;
  /** le statut choisi, envoyé avec la présence (plus frais que celui du profil) */
  statut?: StatutId;
  /** app en arrière-plan, ou partie depuis peu : « Absent » */
  absent?: boolean;
  /** l'heure du départ, pour quelqu'un gardé « Absent » quelques minutes */
  parti?: number;
};
