/**
 * Groupes, étape 3 (8 décembre 2026) : la partie « Groupes » de l'onglet Amis.
 * En haut « Créer un groupe » et « Rejoindre » (avec un petit bouton QR), puis la liste de tes groupes
 * (photo, nom, nombre de membres). La première fois, une page vide avec un sticker.
 * Sans compte Chat : un écran qui explique qu'il faut le Chat (18 ans et plus), avec un bouton vers son entrée.
 * Tant que le serveur n'a pas les groupes : « Les groupes arrivent bientôt », rien ne plante.
 * Chargée au montage, relue quand un groupe change (GROUPES_CHANGED_EVENT), jamais au focus.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { DeviceEventEmitter, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight, Plus, ScanQrCode, Users } from 'lucide-react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { BoutonTexte, Carte, TeteCarte, tapLeger } from '@/components/yoroi/v2/classements/kit';
import { traduire } from '@/lib/i18n/tr';
import { GROUPES_CHANGED_EVENT, mesGroupes, motErreur } from '@/lib/v2/social/groupes';
import type { GroupeResume } from '@/lib/v2/social/groupes';
import { PhotoGroupe } from './PhotoGroupe';
import { messageGroupe, nomGenre, texteMembres } from './textesGroupes';

type Etat =
  | { etape: 'chargement' }
  | { etape: 'ok'; groupes: GroupeResume[] }
  | { etape: 'indisponible' }
  | { etape: 'chat_requis' }
  | { etape: 'profil_requis' }
  | { etape: 'erreur'; texte: string };

/** L'écran « il faut le Chat », repris aussi par les écrans Créer et Rejoindre */
export function CarteChatRequis() {
  const router = useRouter();
  return (
    <Carte>
      <TeteCarte
        sticker="groupe"
        teinte="lilas"
        titre={traduire('Les groupes passent par le Chat')}
        texte={traduire('Pour créer ou rejoindre un groupe, il te faut un compte Yoroi Chat. Il est ouvert à partir de 18 ans. Ton fil, tes amis et tes séances ne changent pas.')}
      />
      <BoutonPrincipal label={traduire('Ouvrir le Chat')} onPress={() => router.push('/messenger' as never)} />
    </Carte>
  );
}

export function CarteGroupesBientot() {
  return (
    <Carte>
      <TeteCarte sticker="groupe" teinte="creme" titre={traduire('Les groupes arrivent bientôt')} texte={traduire('Ton club, ta salle ou ton équipe réunis au même endroit. Encore un peu de patience.')} />
    </Carte>
  );
}

export function PartieGroupes() {
  const router = useRouter();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [etat, setEtat] = useState<Etat>({ etape: 'chargement' });

  const charger = useCallback(async () => {
    try {
      setEtat({ etape: 'ok', groupes: await mesGroupes() });
    } catch (e) {
      const mot = motErreur(e);
      if (mot === 'indisponible' || mot === 'chat_requis' || mot === 'profil_requis') setEtat({ etape: mot });
      else setEtat({ etape: 'erreur', texte: messageGroupe(mot) });
    }
  }, []);

  useEffect(() => {
    void charger();
    const sub = DeviceEventEmitter.addListener(GROUPES_CHANGED_EVENT, () => void charger());
    return () => sub.remove();
  }, [charger]);

  if (etat.etape === 'chargement') return null;
  if (etat.etape === 'indisponible') return <CarteGroupesBientot />;
  if (etat.etape === 'chat_requis') return <CarteChatRequis />;
  if (etat.etape === 'profil_requis') {
    return (
      <Carte>
        <TeteCarte sticker="groupe" teinte="bleu" titre={traduire('Choisis d’abord ton pseudo')} texte={traduire('Tes groupes YOROI utilisent ton pseudo et ton avatar d’Amis.')} />
        <BoutonPrincipal label={traduire('Choisir mon pseudo')} onPress={() => router.push('/classements')} />
      </Carte>
    );
  }

  const boutons = (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <View style={{ flex: 1 }}>
        <BoutonPrincipal label={traduire('Créer un groupe')} onPress={() => router.push('/groupe/creer' as never)} icone={(col) => <Plus size={20} color={col} strokeWidth={2.6} />} />
      </View>
      <Pressable
        onPress={() => { tapLeger(); router.push('/groupe/rejoindre' as never); }}
        accessibilityRole="button"
        accessibilityLabel={traduire('Rejoindre un groupe avec un code')}
        style={({ pressed }) => ({ minHeight: 56, paddingHorizontal: 16, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: pressed ? c.fillSoft : c.surface, borderWidth: 1, borderColor: c.divider })}
      >
        <Users size={20} color={c.ink} strokeWidth={2.2} />
        <Ink size={15} weight="black">{traduire('Rejoindre')}</Ink>
      </Pressable>
      <Pressable
        onPress={() => { tapLeger(); router.push('/groupe/scanner' as never); }}
        accessibilityRole="button"
        accessibilityLabel={traduire('Scanner le QR code d’un groupe')}
        style={({ pressed }) => ({ width: 56, minHeight: 56, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSoft : c.surface, borderWidth: 1, borderColor: c.divider })}
      >
        <ScanQrCode size={22} color={c.ink} strokeWidth={2.2} />
      </Pressable>
    </View>
  );

  if (etat.etape === 'erreur') {
    return (
      <>
        {boutons}
        <Carte>
          <TeteCarte sticker="nuage_alerte" teinte="peche" titre={traduire('Tes groupes ne se sont pas chargés')} texte={etat.texte} />
          <BoutonTexte label={traduire('Réessayer')} onPress={() => void charger()} />
        </Carte>
      </>
    );
  }

  return (
    <>
      {boutons}
      {etat.groupes.length === 0 ? (
        <Carte>
          <TeteCarte
            sticker="groupe"
            teinte="menthe"
            titre={traduire('Ton premier groupe')}
            texte={traduire('Ton club, ta salle ou ton équipe au même endroit. Crée un groupe, ou rejoins celui d’un ami avec son code ou son QR code.')}
          />
        </Carte>
      ) : (
        <View style={{ borderRadius: 22, borderWidth: 1, borderColor: c.divider, backgroundColor: c.surface, overflow: 'hidden' }}>
          {etat.groupes.map((g, i) => (
            <Pressable
              key={g.id}
              onPress={() => { tapLeger(); router.push({ pathname: '/groupe/[id]', params: { id: g.id } } as never); }}
              accessibilityRole="button"
              accessibilityLabel={`${g.nom}, ${texteMembres(g.membres)}${g.role === 'admin' ? `, ${traduire('Admin')}` : ''}`}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderTopWidth: i ? 1 : 0, borderColor: c.divider, backgroundColor: pressed ? c.fillSoft : 'transparent' })}
            >
              <PhotoGroupe chemin={g.photo_path} taille={50} />
              <View style={{ flex: 1, gap: 2 }}>
                <Ink size={15.5} weight="black" numberOfLines={1}>{g.nom}</Ink>
                <Ink size={12.5} weight="medium" color={c.textSecondary} numberOfLines={1}>
                  {`${texteMembres(g.membres)} · ${nomGenre(g.genre)}${g.role === 'admin' ? ` · ${traduire('Admin')}` : ''}`}
                </Ink>
              </View>
              <ChevronRight size={20} color={c.textSecondary} strokeWidth={2.2} />
            </Pressable>
          ))}
        </View>
      )}
    </>
  );
}
