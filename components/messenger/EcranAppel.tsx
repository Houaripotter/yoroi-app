/**
 * components/messenger/EcranAppel.tsx : l'écran d'un appel audio (18 novembre 2026)
 *
 * Il s'affiche par-dessus toute l'app : appel qui sonne, appel entrant, appel en cours.
 * Gros boutons, faciles à toucher avec des gants ou d'une main.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Ionicons } from '@/components/IoniconsRTL';

import { useMessengerSiDispo } from '@/lib/messenger/MessengerContext';
import * as Appels from '@/lib/messenger/appels/appel';
import { Cadre } from './fenetre';
import { M, P, vivants } from './habillage';

// 18 novembre 2026 : l'image des appels vidéo, chargée seulement sur téléphone
/* eslint-disable @typescript-eslint/no-require-imports */
type VueProps = { streamURL: string; style?: object; objectFit?: 'contain' | 'cover'; mirror?: boolean; zOrder?: number };
const Vue = (p: VueProps) => {
  try {
    const { RTCView } = require('react-native-webrtc') as { RTCView: React.ComponentType<VueProps> };
    return <RTCView {...p} />;
  } catch { return null; }
};

const RAISONS: Record<string, string> = {
  refuse: 'Appel refusé',
  manque: 'Pas de réponse',
  raccroche: 'Appel terminé',
  echec: 'La connexion n’a pas marché',
  non_verifie: 'Appel coupé : la clé de sécurité de ton contact ne correspond pas',
  occupe: 'Déjà en ligne',
};

function duree(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function EcranAppel() {
  const [a, setA] = useState<Appels.Appel | null>(null);
  const [maintenant, setMaintenant] = useState(Date.now());
  const m = useMessengerSiDispo();
  useEffect(() => Appels.surAppel(setA), []);
  useEffect(() => {
    if (a?.etat !== 'en_cours') return;
    const t = setInterval(() => setMaintenant(Date.now()), 1000);
    return () => clearInterval(t);
  }, [a?.etat]);
  if (!a) return null;

  const autre = m?.contacts.find((c) => c.id === a.autre);
  const etat = a.etat === 'sonne_sortant' ? 'Appel en cours…'
    : a.etat === 'sonne_entrant' ? 'Appel entrant'
    : a.etat === 'connexion' ? 'Connexion…'
    : a.etat === 'en_cours' ? duree(maintenant - (a.debut ?? maintenant))
    : RAISONS[a.raison ?? 'raccroche'];

  const videoEnCours = a.video && a.etat !== 'fini';
  return (
    <Modal visible transparent={false} animationType="fade" onRequestClose={() => undefined} supportedOrientations={['portrait', 'landscape']}>
      <View style={s.fond}>
        {/* 18 novembre 2026 : appel vidéo, l'autre en grand, moi en petit en haut à droite */}
        {videoEnCours && a.autreUrl ? <Vue streamURL={a.autreUrl} objectFit="cover" style={s.plein} zOrder={0} /> : null}
        {videoEnCours && a.moiUrl && a.camera ? <Vue streamURL={a.moiUrl} objectFit="cover" mirror={a.avant} style={s.vignette} zOrder={1} /> : null}
        <View style={s.haut}>
          {videoEnCours && a.autreUrl ? null : <Cadre image={autre?.image_perso} taille={140} />}
          <AppText noTranslate style={s.nom} numberOfLines={1}>{autre?.pseudo ?? ''}</AppText>
          <AppText noTranslate={a.etat === 'en_cours'} style={s.etat}>{etat}</AppText>
          {a.verifie ? (
            <View style={s.chiffre}>
              <Ionicons name="lock-closed" size={13} color="#BFD7FF" />
              <AppText style={s.chiffreTxt}>Chiffré de bout en bout</AppText>
            </View>
          ) : null}
        </View>

        {a.etat === 'sonne_entrant' ? (
          <View style={s.ligne}>
            <Bouton icone="call" couleur="#E04646" libelle="Refuser" tourne onPress={() => void Appels.refuser()} />
            <Bouton icone="call" couleur="#2FB55A" libelle="Décrocher" onPress={() => void Appels.decrocher()} />
          </View>
        ) : a.etat === 'fini' ? null : (
          <View style={{ gap: 26, alignItems: 'center' }}>
            {a.video ? (
              <View style={s.ligne}>
                <Bouton icone={a.camera ? 'videocam' : 'videocam-off'} couleur={a.camera ? 'rgba(255,255,255,0.18)' : '#FFFFFF'} sombre={!a.camera} libelle={a.camera ? 'Caméra' : 'Caméra coupée'} onPress={Appels.basculerCamera} />
                <Bouton icone="camera-reverse" couleur="rgba(255,255,255,0.18)" libelle="Retourner" onPress={Appels.retournerCamera} />
              </View>
            ) : null}
            <View style={s.ligne}>
              <Bouton icone={a.muet ? 'mic-off' : 'mic'} couleur={a.muet ? '#FFFFFF' : 'rgba(255,255,255,0.18)'} sombre={a.muet} libelle={a.muet ? 'Micro coupé' : 'Micro'} onPress={Appels.basculerMuet} />
              <Bouton icone="volume-high" couleur={a.hautParleur ? '#FFFFFF' : 'rgba(255,255,255,0.18)'} sombre={a.hautParleur} libelle="Haut-parleur" onPress={Appels.basculerHautParleur} />
            </View>
            <Bouton icone="call" couleur="#E04646" libelle="Raccrocher" tourne onPress={() => void Appels.raccrocher()} />
          </View>
        )}
      </View>
    </Modal>
  );
}

function Bouton({ icone, couleur, libelle, onPress, tourne, sombre }: { icone: 'call' | 'mic' | 'mic-off' | 'volume-high' | 'videocam' | 'videocam-off' | 'camera-reverse'; couleur: string; libelle: string; onPress: () => void; tourne?: boolean; sombre?: boolean }) {
  return (
    <View style={{ alignItems: 'center', gap: 8, width: 110 }}>
      <PressableDoux onPress={onPress} style={[s.rond, { backgroundColor: couleur }]} accessibilityRole="button" accessibilityLabel={libelle} hitSlop={10}>
        <Ionicons name={icone} size={34} color={sombre ? '#1B2A44' : '#FFFFFF'} style={tourne ? { transform: [{ rotate: '135deg' }] } : undefined} />
      </PressableDoux>
      <AppText style={s.libelle}>{libelle}</AppText>
    </View>
  );
}

const s = vivants(() => ({
  fond: { flex: 1, backgroundColor: '#1B2A44', justifyContent: 'space-between', paddingTop: 110, paddingBottom: 70, alignItems: 'center' },
  haut: { alignItems: 'center', gap: 12, paddingHorizontal: 24 },
  plein: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  vignette: { position: 'absolute', top: 60, right: 16, width: 110, height: 160, borderRadius: 14, overflow: 'hidden', borderWidth: 2, borderColor: 'rgba(255,255,255,0.6)' },
  nom: { ...P(), fontSize: 28, fontWeight: '800', color: '#FFFFFF', marginTop: 10 },
  etat: { ...P(), fontSize: 17, color: '#C9D6EA', textAlign: 'center', fontVariant: ['tabular-nums'] },
  chiffre: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  chiffreTxt: { ...P(), fontSize: 13, color: '#BFD7FF' },
  ligne: { flexDirection: 'row', gap: 50, justifyContent: 'center' },
  rond: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
  libelle: { ...P(), fontSize: 14, color: '#FFFFFF', textAlign: 'center' },
}));
