/**
 * Groupes, étape 5 (8 décembre 2026) : le fil d'un groupe, dans la pilule « Fil » de la page du groupe.
 * En haut « Publier dans le groupe » (écran app/publier.tsx avec le groupe), puis les publications des membres,
 * la plus récente d'abord. Elles ne passent jamais dans le fil principal. Supprimer : l'auteur, ou un admin.
 * Chargé au montage, relu quand une publication du groupe change (FIL_GROUPE_CHANGED_EVENT), jamais au focus.
 * Ouvrir le fil note l'heure du passage : le point « du nouveau » des pastilles du Fil s'éteint.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, DeviceEventEmitter, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ImagePlus, Trash2 } from 'lucide-react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Avatar, BoutonTexte, Carte, TeteCarte, tapLeger } from '@/components/yoroi/v2/classements/kit';
import { ilYA } from '@/components/yoroi/v2/fil/commun';
import { PhotoFil } from '@/components/yoroi/v2/fil/PhotoFil';
import { VisionneuseChemins } from '@/components/yoroi/v2/fil/VisionneusePhoto';
import { EnTeteSeancePub } from '@/components/yoroi/v2/fil/EnTeteSeancePub';
import { montrerToast } from '@/lib/v2/actualiser/toast';
import { traduire } from '@/lib/i18n/tr';
import { FIL_GROUPE_CHANGED_EVENT, filGroupe, motErreur, noterFilVu, supprimerPublicationGroupe } from '@/lib/v2/social/groupes';
import type { PublicationGroupe } from '@/lib/v2/social/groupes';
import type { ResumePublication } from '@/lib/v2/social/fil';
import { messageGroupe } from './textesGroupes';

type Etat = { etape: 'chargement' } | { etape: 'ok'; pubs: PublicationGroupe[] } | { etape: 'erreur'; mot: string };

export function FilGroupe({ groupe, nom }: { groupe: string; nom: string }) {
  const router = useRouter();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [etat, setEtat] = useState<Etat>({ etape: 'chargement' });
  const [occupe, setOccupe] = useState<string | null>(null);
  // 8 décembre 2026 : toucher une photo l'ouvre en plein écran
  const [photoVue, setPhotoVue] = useState<{ chemin: string; label: string } | null>(null);

  const charger = useCallback(async () => {
    try {
      setEtat({ etape: 'ok', pubs: await filGroupe(groupe) });
    } catch (e) {
      setEtat({ etape: 'erreur', mot: motErreur(e) });
    }
  }, [groupe]);

  useEffect(() => {
    void charger();
    void noterFilVu(groupe);
    const sub = DeviceEventEmitter.addListener(FIL_GROUPE_CHANGED_EVENT, () => void charger());
    return () => sub.remove();
  }, [charger, groupe]);

  const supprimer = (p: PublicationGroupe) => {
    Alert.alert(traduire('Supprimer cette publication ?'), p.moi ? traduire('Elle disparaît du groupe.') : traduire('Elle disparaît du groupe pour tout le monde.'), [
      { text: traduire('Annuler'), style: 'cancel' },
      {
        text: traduire('Supprimer'),
        style: 'destructive',
        onPress: () => {
          setOccupe(p.id);
          void supprimerPublicationGroupe(p.id)
            .then(() => montrerToast(traduire('Publication supprimée'), 'ok'))
            .catch((e) => montrerToast(messageGroupe(motErreur(e)), 'erreur'))
            .finally(() => setOccupe(null));
        },
      },
    ]);
  };

  return (
    <>
      <Pressable
        onPress={() => {
          tapLeger();
          router.push({ pathname: '/publier', params: { groupe, nomGroupe: nom } } as never);
        }}
        accessibilityRole="button"
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: c.divider, backgroundColor: pressed ? c.fillSoft : c.surface })}
      >
        <Ink size={15} weight="bold" color={c.textSecondary} style={{ flex: 1 }} numberOfLines={1}>{traduire('Publier dans le groupe')}</Ink>
        <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: c.fillSubtle, alignItems: 'center', justifyContent: 'center' }}>
          <ImagePlus size={19} color={c.accentText} strokeWidth={2.4} />
        </View>
      </Pressable>
      <Ink size={12.5} weight="medium" color={c.textSecondary} style={{ textAlign: 'center' }}>
        {traduire('Seuls les membres du groupe voient ces publications. Elles ne vont pas dans ton fil.')}
      </Ink>

      {etat.etape === 'erreur' ? (
        <Carte>
          <TeteCarte sticker="nuage_alerte" teinte="peche" titre={traduire('Le fil ne s’ouvre pas')} texte={messageGroupe(etat.mot)} />
          <BoutonTexte label={traduire('Réessayer')} onPress={() => void charger()} />
        </Carte>
      ) : etat.etape === 'ok' && etat.pubs.length === 0 ? (
        <Carte>
          <TeteCarte sticker="groupe" teinte="bleu" titre={traduire('Rien encore dans le groupe')} texte={traduire('Partage ta séance ou un moment : seuls les membres le verront.')} />
        </Carte>
      ) : etat.etape === 'ok' ? (
        etat.pubs.map((p) => (
          <View key={p.id} style={{ borderRadius: 22, borderWidth: 1, borderColor: c.divider, backgroundColor: c.surface, padding: 14, gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Avatar cle={p.avatar} taille={40} />
              <View style={{ flex: 1 }}>
                <Ink size={15} weight="black" numberOfLines={1}>{p.moi ? traduire('{0} (toi)', p.pseudo) : p.pseudo}</Ink>
                <Ink size={12.5} weight="medium" color={c.textSecondary}>{ilYA(p.cree_le)}</Ink>
              </View>
              {p.peut_supprimer ? (
                <Pressable
                  onPress={() => { tapLeger(); supprimer(p); }}
                  disabled={occupe === p.id}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={traduire('Supprimer la publication')}
                  style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSoft : 'transparent', opacity: occupe === p.id ? 0.4 : 1 })}
                >
                  <Trash2 size={19} color={c.danger} strokeWidth={2.2} />
                </Pressable>
              ) : null}
            </View>
            {p.resume ? <EnTeteSeancePub resume={p.resume as ResumePublication} /> : null}
            {p.texte ? <Ink size={15} weight="medium" style={{ lineHeight: 21 }}>{p.texte}</Ink> : null}
            {p.photo ? (
              <Pressable onPress={() => setPhotoVue({ chemin: p.photo as string, label: traduire('Photo de {0}', p.pseudo) })} accessibilityRole="imagebutton" accessibilityLabel={traduire('Voir la photo en grand')}>
                <PhotoFil chemin={p.photo} label={traduire('Photo de {0}', p.pseudo)} />
              </Pressable>
            ) : null}
          </View>
        ))
      ) : null}
      <VisionneuseChemins chemins={photoVue ? [photoVue.chemin] : []} label={photoVue?.label} debut={photoVue ? 0 : null} onFermer={() => setPhotoVue(null)} />
    </>
  );
}
