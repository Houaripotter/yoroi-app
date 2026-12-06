/**
 * app/messenger/dessin/[id].tsx : dessiner dans la conversation (maquette v9, écran 9)
 *
 * On dessine au doigt, on choisit sa couleur, on efface, on envoie.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React, { useRef, useState } from 'react';
import { PanResponder, Pressable, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from '@/utils/haptics';
import { AppText } from '@/components/AppText';
import * as api from '@/lib/messenger/api';
import { useMessenger } from '@/lib/messenger/MessengerContext';
import { DessinVue, type Trait } from '@/components/messenger/Dessin';
import { Fenetre, GrosBouton, Xb } from '@/components/messenger/fenetre';
import { M, P, vivants } from '@/components/messenger/habillage';

const COULEURS = ['#1A1A1A', '#E04646', '#2F6FD6', '#3FB54A', '#F0A020'];
const MAX_POINTS = 1500;

export default function Dessin() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const m = useMessenger();
  const conv = m.convs.find((c) => c.id === id);
  const { width } = useWindowDimensions();
  const L = Math.round(width - 32);
  const Hh = Math.round(L * 0.85);
  const [traits, setTraits] = useState<Trait[]>([]);
  const [couleur, setCouleur] = useState(COULEURS[0]);
  const [charge, setCharge] = useState(false);
  const [erreur, setErreur] = useState('');
  const encours = useRef<string[]>([]);
  const total = useRef(0);
  const couleurRef = useRef(couleur);
  couleurRef.current = couleur;

  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => {
      encours.current = [`${Math.round(e.nativeEvent.locationX)},${Math.round(e.nativeEvent.locationY)}`];
      setTraits((t) => [...t, { c: couleurRef.current, p: encours.current.join(' ') }]);
    },
    onPanResponderMove: (e) => {
      if (total.current > MAX_POINTS) return;
      const x = Math.max(0, Math.min(L, Math.round(e.nativeEvent.locationX)));
      const y = Math.max(0, Math.min(Hh, Math.round(e.nativeEvent.locationY)));
      encours.current.push(`${x},${y}`);
      total.current += 1;
      setTraits((t) => [...t.slice(0, -1), { c: t[t.length - 1]?.c ?? couleurRef.current, p: encours.current.join(' ') }]);
    },
  })).current;

  const envoyer = async () => {
    if (traits.length === 0) return;
    setCharge(true); setErreur('');
    try { await api.envoyer(id, 'dessin', '', { traits, l: L, h: Hh }); router.back(); }
    catch (e) { setErreur(api.raisonErreur(e)); } finally { setCharge(false); }
  };

  return (
    <Fenetre titre={`${conv?.autre?.pseudo ?? conv?.titre ?? ''} · Dessin`}>
      <View style={{ padding: 16, gap: 12, flex: 1, backgroundColor: M.panneau }}>
        <AppText style={s.texte}>Dessine ou écris avec le doigt, puis envoie.</AppText>
        <View style={s.toile} {...pan.panHandlers}>
          <DessinVue d={{ traits, l: L, h: Hh }} largeur={L - 2} />
        </View>
        <View style={s.couleurs}>
          {COULEURS.map((c) => (
            <PressableDoux key={c} onPress={() => { void Haptics.selectionAsync(); setCouleur(c); }} style={[s.pastille, { backgroundColor: c }, couleur === c && s.choisie]} accessibilityLabel={`Couleur ${c}`} />
          ))}
          <Xb label="Effacer" onPress={() => { setTraits([]); total.current = 0; }} />
        </View>
        {erreur ? <AppText style={{ ...P(), color: M.danger, textAlign: 'center' }}>{erreur}</AppText> : null}
        <GrosBouton label={charge ? 'Envoi…' : 'Envoyer le dessin'} onPress={() => void envoyer()} disabled={traits.length === 0 || charge} style={{ height: 52 }} />
      </View>
    </Fenetre>
  );
}

const s = vivants(() => ({
  texte: { ...P(), fontSize: 16, color: M.encre },
  toile: { borderWidth: 1, borderColor: M.cadreBord, borderRadius: 6, overflow: 'hidden' },
  couleurs: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pastille: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: '#FFFFFF' },
  choisie: { borderWidth: 4, borderColor: '#2F6FD6' },
}));
