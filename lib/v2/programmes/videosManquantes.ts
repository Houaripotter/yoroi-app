/**
 * Les vidéos qui manquent encore (7 décembre 2026, Houari : « si on les a pas, il faut les noter dans la liste à
 * donner à Gym visual ; l'échauffement aussi fait partie des vidéos, il faut pas l'oublier »).
 * Chaque mouvement de l'échauffement, des étirements et des programmes doit avoir sa vidéo, ou être ici.
 * Le test __tests__/unit/videosEchauffement.test.ts devient rouge sinon : un mouvement ajouté sans vidéo ne passe
 * pas inaperçu. Retirer une ligne dès que la vidéo est branchée.
 */
export type VideoManquante = {
  /** le nom utilisé dans l'app */
  nom: string;
  /** où il sert */
  ou: 'étirements' | 'échauffement' | 'programmes';
  /** le nom à chercher dans le catalogue Gym visual */
  gymVisual: string;
  /** absent du catalogue Gym visual : à filmer nous-mêmes */
  aFilmer?: boolean;
};

export const VIDEOS_MANQUANTES: VideoManquante[] = [
  { nom: 'Tractions Serviette', ou: 'programmes', gymVisual: 'Towel Pull-up', aFilmer: true },
  { nom: 'Cou Élastique (4 directions)', ou: 'programmes', gymVisual: 'Neck Band Resistance (4 directions)', aFilmer: true },
  // 18 decembre 2026 : l'ancienne video etait un kickback triceps ; la bonne (fessier debout a la poulie) n'est pas achetee
  { nom: 'Cable Kickback', ou: 'programmes', gymVisual: 'Cable Donkey Kickback (male)' },
];

export const estManquante = (nom: string): boolean => VIDEOS_MANQUANTES.some((v) => v.nom === nom);
