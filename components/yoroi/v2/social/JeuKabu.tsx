/**
 * Le petit jeu de Kabu (6 décembre 2026, règle 7 de la vidéo « app premium » : soigner les pires moments).
 * Sur la carte « pas de réseau », comme le dinosaure de Chrome : Kabu court, un toucher le fait sauter
 * par dessus les kettlebells. Rien n'est envoyé, le meilleur score reste sur le téléphone.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useYoroiTheme } from '@/components/yoroi/YoroiThemeProvider';
import { Ink } from '@/components/yoroi/v2/Ink';
import { sticker } from '@/components/yoroi/v2/stickers';
import { impactAsync, ImpactFeedbackStyle, notificationAsync, NotificationFeedbackType } from '@/lib/v2/vibrations';
import { traduire } from '@/lib/i18n/tr';

const CLE_RECORD = 'yoroi.jeuKabu.record';
const HAUTEUR = 150;
const SOL = 18;
const KABU = 46;
const OBSTACLE = 30;
const X_KABU = 24;
const GRAVITE = 0.0026; // pixels par ms au carré
const ELAN = 0.9; // pixels par ms

type Etat = 'attente' | 'course' | 'perdu';

export function JeuKabu() {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [largeur, setLargeur] = useState(300);
  const [etat, setEtat] = useState<Etat>('attente');
  const [, setImage] = useState(0);
  const [score, setScore] = useState(0);
  const [record, setRecord] = useState(0);
  const jeu = useRef({ y: 0, vy: 0, obstacles: [] as number[], vitesse: 0.22, prochain: 900, temps: 0, score: 0 });
  const boucle = useRef<number | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(CLE_RECORD).then((v) => setRecord(Number(v) || 0)).catch(() => {});
    return () => {
      if (boucle.current != null) cancelAnimationFrame(boucle.current);
    };
  }, []);

  const finir = () => {
    if (boucle.current != null) cancelAnimationFrame(boucle.current);
    boucle.current = null;
    notificationAsync(NotificationFeedbackType.Error).catch(() => {});
    setEtat('perdu');
    const s = Math.floor(jeu.current.score);
    setRecord((r) => {
      if (s > r) {
        AsyncStorage.setItem(CLE_RECORD, String(s)).catch(() => {});
        return s;
      }
      return r;
    });
  };

  const demarrer = () => {
    jeu.current = { y: 0, vy: 0, obstacles: [], vitesse: 0.22, prochain: 900, temps: 0, score: 0 };
    setScore(0);
    setEtat('course');
    let avant = Date.now();
    const pas = () => {
      const maintenant = Date.now();
      const dt = Math.min(40, maintenant - avant);
      avant = maintenant;
      const g = jeu.current;
      g.temps += dt;
      g.vitesse = 0.22 + g.temps / 120000;
      g.score += dt / 100;
      // saut
      g.vy -= GRAVITE * dt;
      g.y = Math.max(0, g.y + g.vy * dt);
      if (g.y === 0) g.vy = 0;
      // obstacles
      g.obstacles = g.obstacles.map((x) => x - g.vitesse * dt).filter((x) => x > -OBSTACLE);
      g.prochain -= dt;
      if (g.prochain <= 0) {
        g.obstacles.push(largeur + 10);
        g.prochain = 900 + Math.random() * 900 - Math.min(500, g.temps / 60);
      }
      // collision (boîtes un peu réduites, pour être juste)
      const touche = g.obstacles.some((x) => x < X_KABU + KABU - 12 && x + OBSTACLE > X_KABU + 12 && g.y < OBSTACLE - 6);
      if (touche) return finir();
      setScore(Math.floor(g.score));
      setImage((n) => n + 1);
      boucle.current = requestAnimationFrame(pas);
    };
    boucle.current = requestAnimationFrame(pas);
  };

  const toucher = () => {
    if (etat !== 'course') return demarrer();
    if (jeu.current.y === 0) {
      jeu.current.vy = ELAN;
      impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const g = jeu.current;
  return (
    <Pressable
      onPress={toucher}
      onLayout={(e) => setLargeur(e.nativeEvent.layout.width)}
      accessibilityRole="button"
      accessibilityLabel={etat === 'course' ? traduire('Faire sauter Kabu') : traduire('Jouer avec Kabu')}
      style={{ height: HAUTEUR, borderRadius: 18, backgroundColor: c.fillSubtle, overflow: 'hidden' }}
    >
      <View style={{ position: 'absolute', top: 10, left: 14, right: 14, flexDirection: 'row', justifyContent: 'space-between' }}>
        <Ink size={12} weight="extraBold" color={c.textSecondary}>{traduire('Record {0}', record)}</Ink>
        <Ink size={12} weight="extraBold" color={c.ink}>{score}</Ink>
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: SOL, height: 2, backgroundColor: c.border }} />
      {g.obstacles.map((x, i) => (
        <Image key={i} source={sticker('kettlebell')} style={{ position: 'absolute', left: x, bottom: SOL, width: OBSTACLE, height: OBSTACLE }} resizeMode="contain" />
      ))}
      <Image source={sticker(etat === 'perdu' ? 'kabu_pardon' : 'kabu_bonjour')} style={{ position: 'absolute', left: X_KABU, bottom: SOL + g.y, width: KABU, height: KABU }} resizeMode="contain" />
      {etat !== 'course' ? (
        <View style={{ position: 'absolute', top: 34, left: 0, right: 0, alignItems: 'center' }}>
          <Ink size={14} weight="extraBold">{etat === 'perdu' ? traduire('Perdu ! Touche pour rejouer') : traduire('Touche pour jouer avec Kabu')}</Ink>
          <Ink size={12} color={c.textSecondary}>{traduire('Un toucher pour sauter par dessus les kettlebells')}</Ink>
        </View>
      ) : null}
    </Pressable>
  );
}

export default JeuKabu;
