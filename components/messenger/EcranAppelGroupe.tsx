/**
 * components/messenger/EcranAppelGroupe.tsx : l'écran d'un appel de groupe (18 novembre 2026, Houari)
 * Les visages des personnes présentes, et trois gros boutons : micro, haut-parleur, quitter.
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Ionicons } from '@/components/IoniconsRTL';
import * as Groupe from '@/lib/messenger/appels/groupe';
import * as api from '@/lib/messenger/api';
import type { Profil } from '@/lib/messenger/types';
import { Cadre } from './fenetre';
import { P, vivants } from './habillage';
import { tg } from '@/utils/i18n';

function duree(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function EcranAppelGroupe() {
  const [a, setA] = useState<Groupe.AppelGroupe | null>(null);
  const [profils, setProfils] = useState<Record<string, Profil>>({});
  const [maintenant, setMaintenant] = useState(Date.now());
  useEffect(() => Groupe.surAppelGroupe(setA), []);
  const ids = (a?.presents ?? []).map((p) => p.id).join(',');
  // Relecture : chaque profil n'est demandé qu'une fois (un profil privé ne relance pas la demande en boucle)
  const demandes = useRef(new Set<string>());
  useEffect(() => {
    const manquants = ids.split(',').filter((x) => x && !demandes.current.has(x));
    if (!manquants.length) return;
    manquants.forEach((x) => demandes.current.add(x));
    void api.profils(manquants).then((ps) => setProfils((o) => { const n = { ...o }; ps.forEach((p) => { n[p.id] = p; }); return n; })).catch(() => undefined);
  }, [ids]);
  useEffect(() => {
    if (a?.etat !== 'en_cours') return;
    const t = setInterval(() => setMaintenant(Date.now()), 1000);
    return () => clearInterval(t);
  }, [a?.etat]);
  if (!a) return null;

  const etat = a.etat === 'connexion' ? 'Connexion…'
    : a.etat === 'fini' ? (a.raison === 'plein' ? 'L’appel est complet (6 personnes)' : a.raison === 'echec' ? 'La connexion n’a pas marché' : 'Appel terminé')
    : a.presents.length ? duree(maintenant - a.debut) : 'En attente des autres…';

  return (
    <Modal visible transparent={false} animationType="fade" onRequestClose={() => undefined}>
      <View style={s.fond}>
        <View style={{ alignItems: 'center', gap: 6 }}>
          <AppText noTranslate style={s.titre} numberOfLines={1}>{a.titre}</AppText>
          <AppText noTranslate={a.etat === 'en_cours' && a.presents.length > 0} style={s.etat}>{etat}</AppText>
          <AppText noTranslate style={s.nb}>{tg('{0} dans l’appel', a.presents.length + 1)}</AppText>
        </View>
        <ScrollView contentContainerStyle={s.grille}>
          {a.presents.map((p) => (
            <View key={p.id} style={s.carte}>
              <Cadre image={profils[p.id]?.image_perso} taille={84} />
              <AppText noTranslate style={s.nom} numberOfLines={1}>{profils[p.id]?.pseudo ?? '…'}</AppText>
              {p.connecte ? null : <AppText style={s.petit}>Connexion…</AppText>}
            </View>
          ))}
        </ScrollView>
        {a.etat === 'fini' ? null : (
          <View style={s.ligne}>
            <Bouton icone={a.muet ? 'mic-off' : 'mic'} actif={a.muet} libelle={a.muet ? 'Micro coupé' : 'Micro'} onPress={Groupe.basculerMuet} />
            <Bouton icone="volume-high" actif={a.hautParleur} libelle="Haut-parleur" onPress={Groupe.basculerHautParleur} />
            <Bouton icone="call" rouge libelle="Quitter" onPress={() => void Groupe.quitter()} />
          </View>
        )}
      </View>
    </Modal>
  );
}

function Bouton({ icone, libelle, onPress, actif, rouge }: { icone: 'call' | 'mic' | 'mic-off' | 'volume-high'; libelle: string; onPress: () => void; actif?: boolean; rouge?: boolean }) {
  return (
    <View style={{ alignItems: 'center', gap: 8, width: 100 }}>
      <PressableDoux onPress={onPress} style={[s.rond, { backgroundColor: rouge ? '#E04646' : actif ? '#FFFFFF' : 'rgba(255,255,255,0.18)' }]} accessibilityRole="button" accessibilityLabel={libelle} hitSlop={10}>
        <Ionicons name={icone} size={30} color={actif && !rouge ? '#1B2A44' : '#FFFFFF'} style={rouge ? { transform: [{ rotate: '135deg' }] } : undefined} />
      </PressableDoux>
      <AppText style={s.libelle}>{libelle}</AppText>
    </View>
  );
}

const s = vivants(() => ({
  fond: { flex: 1, backgroundColor: '#1B2A44', paddingTop: 80, paddingBottom: 60, alignItems: 'center', justifyContent: 'space-between' },
  titre: { ...P(), fontSize: 24, fontWeight: '800', color: '#FFFFFF', paddingHorizontal: 24 },
  etat: { ...P(), fontSize: 16, color: '#C9D6EA', fontVariant: ['tabular-nums'] },
  nb: { ...P(), fontSize: 13, color: '#9FB3D1' },
  grille: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 18, paddingVertical: 24, paddingHorizontal: 16 },
  carte: { alignItems: 'center', gap: 6, width: 110 },
  nom: { ...P(), fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  petit: { ...P(), fontSize: 12, color: '#9FB3D1' },
  ligne: { flexDirection: 'row', gap: 22, justifyContent: 'center' },
  rond: { width: 70, height: 70, borderRadius: 35, alignItems: 'center', justifyContent: 'center' },
  libelle: { ...P(), fontSize: 13, color: '#FFFFFF', textAlign: 'center' },
}));
