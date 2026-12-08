/**
 * La page « Sauvegarde » (8 décembre 2026, retour de Houari : « les deux doivent être simples pour l'utilisateur »).
 * Deux blocs bien séparés, une phrase chacun :
 *  - Sur ton compte (chiffrée) : dernière sauvegarde (date), Sauvegarder maintenant, Restaurer, automatique oui ou non.
 *  - Sur ton téléphone ou ton cloud : dernière copie (date), Créer une copie, Restaurer depuis un fichier, copie automatique.
 * Chaque action : confirmation simple, état en cours, message de réussite ou d'échec. Les protections sont celles de
 * l'app : chiffrement, mot de passe s'il existe (exportDataToJSON), copie de sécurité avant, rien n'est écrasé.
 * Données lues une fois au montage, puis seulement quand un événement dit qu'elles ont changé (CLAUDE.md).
 */
import React, { useCallback, useEffect, useState } from 'react';
import { DeviceEventEmitter, Platform, View } from 'react-native';
import { useRouter } from 'expo-router';
import { notificationAsync, NotificationFeedbackType } from '@/lib/v2/vibrations';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { BoutonPrincipal, useReussi } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { BoutonTexte, Carte, Message, TeteCarte } from '@/components/yoroi/v2/classements/kit';
import { appAlert } from '@/components/yoroi/v2/fenetre/api';
import { traduire, DECIMAL } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { exportDataToJSON, importDataFromJSON } from '@/lib/exportService';
import { activerCopieAuto, derniereReussite, lireProtection, nomDuCloud, PROTECTION_CHANGED_EVENT } from '@/lib/v2/sauvegarde/copieAuto';
import type { InfosProtection } from '@/lib/v2/sauvegarde/copieAuto';
import {
  dateLongue,
  ligneDerniereRestauration,
  lireRestauration,
  phraseDerniereEnLigne,
  plusRecenteIso,
  RESTAURATION_CHANGED_EVENT,
} from '@/lib/v2/sauvegarde/datesSauvegarde';
import type { DerniereEnLigne, Restauration } from '@/lib/v2/sauvegarde/datesSauvegarde';
import { etapeActuelle, etatAffiche, restaurer, sauvegarderMaintenant, SAUVEGARDE_EN_LIGNE_CHANGED_EVENT } from '@/lib/v2/sauvegarde/enLigne';
import type { CodeErreurEnLigne, Etape } from '@/lib/v2/sauvegarde/enLigne';

/** Les codes d'erreur de la sauvegarde en ligne, en phrase (aussi utilisé par app/settings/sauvegarde-en-ligne.tsx) */
export function phraseErreur(code: CodeErreurEnLigne): string {
  switch (code) {
    case 'non_connecte':
      return traduire('Ta connexion a expiré. Reconnecte toi.');
    case 'pas_de_cle':
      return traduire('La clé de ta sauvegarde n’est pas sur ce téléphone. Entre ton code de récupération.');
    case 'vide':
      return traduire('Rien à sauvegarder pour l’instant : aucune pesée, aucune séance.');
    case 'trop_gros':
      return traduire('Ta sauvegarde dépasse 50 Mo. Elle reste sur ton téléphone.');
    case 'aucune':
      return traduire('Aucune sauvegarde en ligne pour ce compte.');
    case 'mauvais_code':
      return traduire('Ce code ne marche pas. Vérifie les 32 caractères.');
    case 'mauvaise_cle':
      return traduire('Cette sauvegarde a été faite avec un autre code. Entre le code qui allait avec.');
    case 'altere':
      return traduire('Le fichier en ligne a été modifié ou abîmé. Il est refusé pour protéger tes données.');
    case 'version_future':
      return traduire('Cette sauvegarde vient d’une version plus récente de YOROI. Mets l’app à jour.');
    case 'format_inconnu':
    case 'trop_court':
      return traduire('Ce fichier n’est pas une sauvegarde YOROI.');
    case 'annule':
      return '';
    default:
      return traduire('Pas de réseau ou serveur indisponible. Réessaie plus tard.');
  }
}

export function tailleLisible(o: number | null): string {
  if (!o) return '';
  if (o < 1024 * 1024) return traduire('{0} Ko', Math.max(1, Math.round(o / 1024)));
  return traduire('{0} Mo', (o / (1024 * 1024)).toFixed(1).replace('.', DECIMAL));
}

function Explication({ texte }: { texte: string }) {
  const { theme } = useYoroiTheme();
  return (
    <Ink size={14} weight="medium" color={theme.colors.textSecondary} style={{ textAlign: 'center', lineHeight: 20 }}>
      {texte}
    </Ink>
  );
}

function Ligne({ titre, texte }: { titre: string; texte: string }) {
  const { theme } = useYoroiTheme();
  return (
    <View style={{ gap: 2 }}>
      <Ink size={12.5} weight="bold" color={theme.colors.textSecondary} style={{ textAlign: 'center' }}>
        {titre}
      </Ink>
      <Ink size={15} weight="bold" color={theme.colors.ink} style={{ textAlign: 'center', lineHeight: 21 }}>
        {texte}
      </Ink>
    </View>
  );
}

/** Après une restauration réussie, les écrans relisent les données */
function donneesChangees(): void {
  DeviceEventEmitter.emit('YOROI_DATA_CHANGED');
}

// ---------------------------------------------------------------------------------------------
// Bloc 1 : sur ton compte, chiffrée
// ---------------------------------------------------------------------------------------------
export function BlocCompte() {
  const router = useRouter();
  const [etape, setEtape] = useState<Etape | 'chargement'>('chargement');
  const [derniere, setDerniere] = useState<DerniereEnLigne | null>(null);
  const [restauration, setRestauration] = useState<Restauration | null>(null);
  const [occupe, setOccupe] = useState<null | 'sauver' | 'restaurer'>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [progression, setProgression] = useState<string | null>(null);
  const [sauveOk, marquerSauveOk] = useReussi();

  const lire = useCallback(async () => {
    try {
      const e = await etapeActuelle();
      setEtape(e);
      if (e === 'prete' || e === 'existe_ailleurs') setDerniere(await etatAffiche());
      setRestauration(await lireRestauration());
    } catch (err) {
      logger.warn('[sauvegarde] bloc compte', err);
      setEtape('hors_ligne');
    }
  }, []);

  useEffect(() => {
    void lire();
    const abonnements = [SAUVEGARDE_EN_LIGNE_CHANGED_EVENT, RESTAURATION_CHANGED_EVENT].map((n) => DeviceEventEmitter.addListener(n, () => void lire()));
    return () => abonnements.forEach((a) => a.remove());
  }, [lire]);

  const sauver = async () => {
    setOccupe('sauver');
    setErreur(null);
    setInfo(null);
    try {
      const r = await sauvegarderMaintenant('bouton');
      if (r.ok) {
        notificationAsync(NotificationFeedbackType.Success).catch(() => {});
        setInfo(traduire('Sauvegarde envoyée, chiffrée : {0}.', tailleLisible(r.taille)));
        marquerSauveOk();
      } else setErreur(phraseErreur(r.erreur));
    } finally {
      setOccupe(null);
    }
  };

  const lancerRestauration = async () => {
    setOccupe('restaurer');
    setErreur(null);
    setInfo(null);
    try {
      const r = await restaurer({ progression: (fait, total) => setProgression(fait < total ? traduire('Photos et fichiers : {0} sur {1}', fait, total) : null) });
      if (!r.ok) {
        if (r.erreur !== 'annule') setErreur(phraseErreur(r.erreur));
        return;
      }
      if (r.fichiersManquants) setErreur(traduire('{0} photos ou fichiers ne sont pas revenus. Réessaie Restaurer plus tard.', r.fichiersManquants));
      donneesChangees();
    } finally {
      setProgression(null);
      setOccupe(null);
    }
  };

  const confirmerRestauration = () => {
    const du = derniere ? dateLongue(derniere.date) : '';
    appAlert(
      traduire('Restaurer la sauvegarde en ligne ?'),
      du
        ? traduire('YOROI télécharge ta sauvegarde du {0}. Tu verras ce qu’elle contient avant que rien ne soit ajouté. Rien n’est effacé.', du)
        : traduire('YOROI télécharge ta dernière sauvegarde en ligne et l’ouvre sur ce téléphone. Tu verras ce qu’elle contient avant que rien ne soit ajouté.'),
      [
        { text: traduire('Annuler'), style: 'cancel' },
        { text: traduire('Continuer'), onPress: () => void lancerRestauration() },
      ]
    );
  };

  const confirmerSauvegarde = () => {
    appAlert(traduire('Sauvegarder maintenant ?'), traduire('YOROI chiffre tes données sur ce téléphone, puis les envoie sur ton compte. L’ancienne sauvegarde reste gardée.'), [
      { text: traduire('Annuler'), style: 'cancel' },
      { text: traduire('Sauvegarder'), onPress: () => void sauver() },
    ]);
  };

  const entete = (
    <TeteCarte
      sticker="nuage_ok"
      teinte="menthe"
      titre={traduire('Sur ton compte (chiffrée)')}
      texte={traduire('Une copie chiffrée de tes données, gardée en Europe. Seul ton compte Apple ou Google peut l’ouvrir.')}
    />
  );

  if (etape === 'chargement') {
    return (
      <Carte>
        {entete}
        <Message texte={traduire('Chargement')} />
      </Carte>
    );
  }
  if (etape === 'non_configure') {
    return (
      <Carte>
        {entete}
        <Message texte={traduire('La sauvegarde en ligne n’est pas encore ouverte dans cette version de l’app.')} />
      </Carte>
    );
  }
  if (etape === 'hors_ligne') {
    return (
      <Carte>
        {entete}
        <Message texte={traduire('Pas de réseau pour l’instant. Ta sauvegarde en ligne reste en place, rien ne sera écrasé.')} />
        <BoutonTexte label={traduire('Réessayer')} onPress={() => void lire()} />
      </Carte>
    );
  }
  if (etape === 'eteinte' || etape === 'connexion' || etape === 'sans_cle') {
    return (
      <Carte>
        {entete}
        <Ligne titre={traduire('Sauvegarde automatique')} texte={traduire('Non')} />
        <BoutonPrincipal label={traduire('Activer avec mon compte')} onPress={() => router.push('/settings/sauvegarde-en-ligne' as never)} />
      </Carte>
    );
  }

  const restaureIci = restauration?.origine === 'ligne' ? restauration : null;
  return (
    <Carte>
      {entete}
      <Ligne titre={traduire('Dernière sauvegarde')} texte={phraseDerniereEnLigne(derniere, tailleLisible)} />
      {derniere?.autreTelephone ? <Message texte={traduire('Envoyée depuis un autre téléphone, ou avant une réinstallation de YOROI.')} /> : null}
      {etape === 'prete' ? <Ligne titre={traduire('Sauvegarde automatique')} texte={traduire('Oui, après chaque changement')} /> : null}
      {restaureIci ? <Ligne titre={traduire('Dernière restauration')} texte={ligneDerniereRestauration(restaureIci)} /> : null}
      <Message texte={occupe === 'sauver' ? traduire('Envoi en cours, ne ferme pas l’app.') : occupe === 'restaurer' ? traduire('Restauration en cours, ne ferme pas l’app.') : info} />
      <Message texte={progression} />
      <Message texte={erreur} erreur />
      {etape === 'prete' ? (
        <BoutonPrincipal label={traduire('Sauvegarder maintenant')} onPress={confirmerSauvegarde} loading={occupe === 'sauver'} disabled={!!occupe} reussi={sauveOk ? traduire('Sauvegardé') : false} />
      ) : null}
      <BoutonTexte label={traduire('Restaurer')} onPress={confirmerRestauration} disabled={!!occupe || !derniere} />
      <BoutonTexte label={traduire('Réglages de la sauvegarde en ligne')} onPress={() => router.push('/settings/sauvegarde-en-ligne' as never)} disabled={!!occupe} />
    </Carte>
  );
}

// ---------------------------------------------------------------------------------------------
// Bloc 2 : sur ton téléphone ou ton cloud
// ---------------------------------------------------------------------------------------------
export function BlocTelephone() {
  const router = useRouter();
  const { theme } = useYoroiTheme();
  const nuage = nomDuCloud(Platform.OS);
  const [infos, setInfos] = useState<InfosProtection | null>(null);
  const [restauration, setRestauration] = useState<Restauration | null>(null);
  const [occupe, setOccupe] = useState<null | 'copie' | 'fichier' | 'auto'>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [copieOk, marquerCopieOk] = useReussi();

  const lire = useCallback(async () => {
    try {
      setInfos(await lireProtection());
    } catch {
      // le bloc reste tel quel
    }
    setRestauration(await lireRestauration());
  }, []);

  useEffect(() => {
    void lire();
    const abonnements = [PROTECTION_CHANGED_EVENT, 'YOROI_AUTO_BACKUP_DONE', RESTAURATION_CHANGED_EVENT].map((n) => DeviceEventEmitter.addListener(n, () => void lire()));
    return () => abonnements.forEach((a) => a.remove());
  }, [lire]);

  const derniere = infos ? plusRecenteIso(derniereReussite(infos), infos.manuel) : null;
  const autoActive = !!infos && (infos.connecte || !!infos.icloud);

  const creer = async () => {
    setOccupe('copie');
    setErreur(null);
    setInfo(null);
    try {
      const ok = await exportDataToJSON();
      if (ok) {
        notificationAsync(NotificationFeedbackType.Success).catch(() => {});
        setInfo(traduire('Copie créée.'));
        marquerCopieOk();
        void lire();
      }
    } catch (e) {
      logger.warn('[sauvegarde] copie', e);
      setErreur(traduire('La sauvegarde n’a pas abouti. Réessaie.'));
    } finally {
      setOccupe(null);
    }
  };

  const confirmerCopie = () => {
    appAlert(traduire('Créer une copie ?'), traduire('YOROI crée un fichier de sauvegarde. Tu choisis ensuite où le ranger : ton téléphone, {0}, ou un message à toi même.', nuage), [
      { text: traduire('Annuler'), style: 'cancel' },
      { text: traduire('Créer'), onPress: () => void creer() },
    ]);
  };

  const depuisFichier = async () => {
    setOccupe('fichier');
    setErreur(null);
    setInfo(null);
    try {
      // la fenêtre « Importer cette sauvegarde ? » (date, contenu), la copie de sécurité avant et le bilan sont dans importDataFromJSON
      if (await importDataFromJSON(undefined, { source: 'fichier' })) donneesChangees();
    } catch (e) {
      logger.warn('[sauvegarde] fichier', e);
      setErreur(traduire('L’import n’a pas abouti. Réessaie.'));
    } finally {
      setOccupe(null);
    }
  };

  const confirmerFichier = () => {
    appAlert(traduire('Restaurer depuis un fichier ?'), traduire('Tu choisis un fichier de sauvegarde. Tu verras sa date et ce qu’il contient avant que rien ne soit ajouté. Rien n’est effacé.'), [
      { text: traduire('Annuler'), style: 'cancel' },
      { text: traduire('Choisir un fichier'), onPress: () => void depuisFichier() },
    ]);
  };

  const activer = async () => {
    setOccupe('auto');
    setErreur(null);
    setInfo(null);
    try {
      const r = await activerCopieAuto();
      if (r === 'ok') setInfo(traduire('Copie automatique activée.'));
      else if (r === 'echec') setErreur(traduire('La copie n’a pas abouti. Réessaie.'));
      else if (r === 'non_dispo') setErreur(traduire('La copie automatique n’est pas disponible dans cette version de l’app.'));
      void lire();
    } finally {
      setOccupe(null);
    }
  };

  const restaureIci = restauration?.origine === 'fichier' ? restauration : null;
  return (
    <Carte>
      <TeteCarte
        sticker="sauvegarde"
        teinte="bleu"
        titre={traduire('Sur ton téléphone ou ton cloud')}
        texte={traduire('Un fichier de sauvegarde, gardé sur ton téléphone ou dans {0}.', nuage)}
      />
      <Ligne titre={traduire('Dernière copie')} texte={derniere ? dateLongue(derniere) : traduire('Pas encore de copie')} />
      <Ligne titre={traduire('Copie automatique')} texte={autoActive ? traduire('Oui, dans {0}', nuage) : traduire('Non')} />
      {restaureIci ? <Ligne titre={traduire('Dernière restauration')} texte={ligneDerniereRestauration(restaureIci)} /> : null}
      <Message texte={occupe === 'copie' ? traduire('Copie en cours.') : occupe === 'fichier' ? traduire('Restauration en cours, ne ferme pas l’app.') : info} />
      <Message texte={erreur} erreur />
      <BoutonPrincipal label={traduire('Créer une copie')} onPress={confirmerCopie} loading={occupe === 'copie'} disabled={!!occupe} reussi={copieOk ? traduire('Copie créée') : false} />
      <BoutonTexte label={traduire('Restaurer depuis un fichier')} onPress={confirmerFichier} disabled={!!occupe} />
      <BoutonTexte label={traduire('Retrouver une copie dans {0}', nuage)} onPress={() => router.push('/settings/retrouver' as never)} disabled={!!occupe} />
      {!autoActive && infos?.dispo ? <BoutonTexte label={traduire('Activer la copie automatique')} onPress={() => void activer()} disabled={!!occupe} /> : null}
      <Ink size={12.5} weight="medium" color={theme.colors.textSecondary} style={{ textAlign: 'center', lineHeight: 18 }}>
        {traduire('Rien n’est effacé quand tu restaures : tout est ajouté, et une copie de sécurité est faite avant.')}
      </Ink>
    </Carte>
  );
}
