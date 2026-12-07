/**
 * 7 décembre 2026 : la feuille « Choisis ton véhicule ». Un aperçu qui roule en haut (ton avatar sur le véhicule
 * choisi), puis la grille des véhicules. Un appui choisit tout de suite : la piste de la semaine change aussi.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { Sheet } from '@/components/yoroi/v2/seances/ui';
import { useTeinte } from '@/components/yoroi/v2/seances/kitA';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { useMouvementReduit } from '@/components/yoroi/v2/seance/fin/useMouvementReduit';
import { tapLeger } from '@/components/yoroi/v2/classements/kit';
import { traduire } from '@/lib/i18n/tr';
import { VEHICULES } from '@/lib/v2/social/course';
import { clesSimple, figureDe } from '@/lib/v2/social/courseTemps';
import type { Vehicule } from '@/lib/v2/social/course';
import { CoureurAnime } from './CoureurAnime';
import { MARGE_TETE, nomVehicule, Pilote, solPilote, VehiculeSeul } from './Vehicules';

const LARGEUR_APERCU = 84;
const HAUT_APERCU = 92;

const TRAJET = clesSimple(1);
const MOMENTS = [0.4];

/**
 * L'aperçu : une petite piste où ton véhicule roule et fait sa figure (cabré, dérapage, saut, flammes),
 * rejoué toutes les 3 secondes tant que la feuille est ouverte. Immobile si le téléphone réduit les animations.
 */
function Apercu({ v, avatar }: { v: Vehicule; avatar: string }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const reduit = useMouvementReduit();
  const [largeur, setLargeur] = useState(0);
  const progres = useRef(new Animated.Value(1)).current;
  // chaque nouveau choix repart tout de suite
  useEffect(() => {
    if (reduit !== false) return undefined;
    const lancer = () => {
      progres.setValue(0);
      Animated.timing(progres, { toValue: 1, duration: 2200, easing: Easing.linear, useNativeDriver: true }).start();
    };
    lancer();
    const t = setInterval(lancer, 3000);
    return () => {
      clearInterval(t);
      progres.stopAnimation();
      progres.setValue(1);
    };
  }, [reduit, v, progres]);
  const sol = 70;
  const debut = 14 + LARGEUR_APERCU / 2;
  const utile = Math.max(0, largeur - LARGEUR_APERCU - 28);
  return (
    <View onLayout={(e) => setLargeur(e.nativeEvent.layout.width)} style={{ height: HAUT_APERCU, borderRadius: 20, backgroundColor: theme.isDark ? 'rgba(255,255,255,0.05)' : c.surface, overflow: 'hidden' }} accessible accessibilityLabel={traduire('Aperçu : {0}', nomVehicule(v))}>
      <View style={{ position: 'absolute', left: 14, right: 14, top: sol - 1, height: 8, borderRadius: 4, backgroundColor: theme.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(138,101,20,0.15)' }} />
      {largeur ? (
        <CoureurAnime
          progres={progres}
          trajet={TRAJET}
          utile={utile}
          figure={figureDe(v)}
          moments={MOMENTS}
          largeur={LARGEUR_APERCU}
          hauteur={MARGE_TETE + (40 * LARGEUR_APERCU) / 64}
          sol={solPilote(LARGEUR_APERCU)}
          style={{ position: 'absolute', left: debut - LARGEUR_APERCU / 2, top: sol + 1 - solPilote(LARGEUR_APERCU) }}
        >
          <Pilote v={v} avatar={avatar} largeur={LARGEUR_APERCU} tailleAvatar={30} anneau={c.gold} />
        </CoureurAnime>
      ) : null}
    </View>
  );
}

export function FeuilleVehicule({ visible, onClose, vehicule, avatar, onChoisir }: { visible: boolean; onClose: () => void; vehicule: Vehicule; avatar: string; onChoisir: (v: Vehicule) => void }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const creme = useTeinte('creme');
  return (
    <Sheet visible={visible} onClose={onClose}>
      <View style={{ gap: 16, paddingBottom: 6 }}>
        <View style={{ alignItems: 'center', gap: 6 }}>
          <Ink size={20} weight="black" style={{ textAlign: 'center' }} accessibilityRole="header">
            {traduire('Choisis ton véhicule')}
          </Ink>
          <Ink size={13.5} weight="medium" color={c.textSecondary} style={{ textAlign: 'center', lineHeight: 19 }}>
            {traduire('Il roule pour toi sur la piste de la semaine.')}
          </Ink>
        </View>
        {visible ? <Apercu v={vehicule} avatar={avatar} /> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }} accessibilityRole="radiogroup">
          {VEHICULES.map((v) => {
            const choisi = v === vehicule;
            return (
              <Pressable
                key={v}
                onPress={() => {
                  tapLeger();
                  onChoisir(v);
                }}
                accessibilityRole="radio"
                accessibilityState={{ selected: choisi }}
                accessibilityLabel={nomVehicule(v)}
                style={({ pressed }) => ({
                  width: '22.5%',
                  minWidth: 72,
                  minHeight: 84,
                  borderRadius: 18,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                  paddingVertical: 8,
                  backgroundColor: choisi ? creme.fond : pressed ? c.fillSoft : theme.isDark ? 'rgba(255,255,255,0.05)' : c.surface,
                  borderWidth: 2,
                  borderColor: choisi ? c.gold : 'transparent',
                })}
              >
                <VehiculeSeul v={v} largeur={56} />
                <Ink size={12.5} weight={choisi ? 'black' : 'bold'} color={choisi ? creme.texte : c.ink} numberOfLines={1}>
                  {nomVehicule(v)}
                </Ink>
              </Pressable>
            );
          })}
        </View>
        <BoutonPrincipal label={traduire('C’est parti')} onPress={onClose} />
      </View>
    </Sheet>
  );
}
