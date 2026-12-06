/**
 * app/messenger/confidentialite.tsx : confidentialité (maquette v9, écran 12)
 *
 * Qui peut me voir en ligne, m'ajouter, me wizzer ; mes contacts bloqués ;
 * au bout de combien de temps mes messages s'effacent (sauf les épinglés).
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React, { useEffect, useState } from 'react';
import { reglerVerrou, verrouActif, verrouPossible } from '@/lib/messenger/verrou';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from '@/utils/haptics';
import { AppText } from '@/components/AppText';
import { tg, tOutsideReact } from '@/utils/i18n';
import { useMessenger } from '@/lib/messenger/MessengerContext';
import * as api from '@/lib/messenger/api';
import * as Chiffre from '@/lib/messenger/chiffrement/messagerie';
import type { Profil } from '@/lib/messenger/types';
import { BasFenetre, Fenetre, Xb } from '@/components/messenger/fenetre';
import { M, P, vivants } from '@/components/messenger/habillage';
// 21 novembre 2026 (Houari) : colonne de lecture sur iPad et Mac
import { COLONNE_LECTURE } from '@/lib/messenger/disposition';

export default function Confidentialite() {
  const m = useMessenger();
  const moi = m.moi as Profil;
  const [voir, setVoir] = useState(moi?.qui_peut_voir ?? 'tous');
  const [ajout, setAjout] = useState(moi?.qui_peut_ajouter ?? 'tous');
  const [wizz, setWizz] = useState(moi?.qui_peut_wizzer ?? 'contacts');
  const [duree, setDuree] = useState<string>(moi?.duree_messages ?? 'toujours');
  // 17 novembre 2026 (Houari) : avec le chiffrement, on peut garder ses messages sur le téléphone sans limite
  const [chiffre, setChiffre] = useState(false);
  const [derniere, setDerniere] = useState<string | null>(null);
  useEffect(() => { void Chiffre.derniereSauvegarde().then(setDerniere).catch(() => undefined); }, []);
  useEffect(() => {
    void Chiffre.chiffrementActif().then(async (oui) => {
      setChiffre(oui);
      if (oui && (await Chiffre.lireGarderToujours())) setDuree('toujours');
    }).catch(() => undefined);
  }, []);
  const [bloques, setBloques] = useState<Profil[]>([]);
  const [etat, setEtat] = useState('Tes changements sont vus par tes groupes.');

  useEffect(() => { void api.mesBlocages().then(setBloques); }, []);
  // 17 novembre 2026 (Houari) : accusés de lecture, au choix
  const [lecture, setLecture] = useState<'oui' | 'non'>('oui');
  // 18 novembre 2026 (Houari) : verrou Face ID, Touch ID ou code du téléphone
  const [verrou, setVerrou] = useState<'oui' | 'non'>('non');
  const [verrouOk, setVerrouOk] = useState(false);
  useEffect(() => { void verrouPossible().then(setVerrouOk); void verrouActif().then((v) => setVerrou(v ? 'oui' : 'non')); }, []);
  const changerVerrou = async (oui: boolean) => { if (await reglerVerrou(oui)) setVerrou(oui ? 'oui' : 'non'); };
  const lectureDepart = React.useRef<'oui' | 'non'>('oui');
  useEffect(() => { void api.monAccuseLecture().then((v) => { const x = v ? 'oui' : 'non'; lectureDepart.current = x; setLecture(x); }); }, []);
  // 16 novembre 2026 (maquette v9) : apparaître hors ligne pour certaines personnes seulement
  const [masques, setMasques] = useState<Set<string>>(new Set());
  const [ouvrirMasques, setOuvrirMasques] = useState(false);
  useEffect(() => { void api.mesMasques().then((l) => setMasques(new Set(l))).catch(() => {}); }, []);
  const basculerMasque = async (p: Profil) => {
    const masquer = !masques.has(p.id);
    void Haptics.selectionAsync();
    setMasques((s) => { const n = new Set(s); if (masquer) n.add(p.id); else n.delete(p.id); return n; });
    try { await api.masquerPour(p.id, masquer); setEtat(masquer ? `Tu apparais hors ligne pour ${p.pseudo}.` : `${p.pseudo} te voit de nouveau en ligne.`); }
    catch (e) {
      setMasques((s) => { const n = new Set(s); if (masquer) n.delete(p.id); else n.add(p.id); return n; });
      setEtat(api.raisonErreur(e));
    }
  };
  const nomsMasques = m.contacts.filter((c) => masques.has(c.id)).map((c) => c.pseudo);
  if (!moi) return null;

  const ok = async () => {
    try {
      const toujours = duree === 'toujours';
      await api.majProfil({ qui_peut_voir: voir, qui_peut_ajouter: ajout, qui_peut_wizzer: wizz, duree_messages: duree as '24h' | '72h' | '7j' | 'toujours' });
      if (chiffre) await Chiffre.reglerGarderToujours(toujours);
      if (lecture !== lectureDepart.current) await api.reglerAccuseLecture(lecture === 'oui');
      await m.rafraichir();
      router.back();
    } catch (e) { setEtat(api.raisonErreur(e)); }
  };

  return (
    <Fenetre titre="Confidentialité">
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ ...COLONNE_LECTURE, padding: 12, gap: 10, paddingBottom: 20 }}>
        <Ligne titre="Qui peut me voir en ligne" valeur={voir} onChange={(v) => setVoir(v as typeof voir)} options={[['tous', 'Tout le monde'], ['personne', 'Personne']]} />
        <Ligne titre="Qui peut m'ajouter" valeur={ajout} onChange={(v) => setAjout(v as typeof ajout)} options={[['tous', 'Tout le monde'], ['code', 'Avec un code'], ['personne', 'Personne']]} />
        <Ligne titre="Qui peut me wizzer" valeur={wizz} onChange={(v) => setWizz(v as typeof wizz)} options={[['contacts', 'Mes contacts'], ['personne', 'Personne']]} />
        <Ligne titre="Accusés de lecture" valeur={lecture} onChange={(v) => setLecture(v as typeof lecture)} options={[['oui', 'Activés'], ['non', 'Désactivés']]} />
        {verrouOk ? <Ligne titre="Verrouiller avec Face ID" valeur={verrou} onChange={(v) => void changerVerrou(v === 'oui')} options={[['oui', 'Oui'], ['non', 'Non']]} /> : null}
        <AppText style={s.aide}>Si tu les désactives, les autres ne voient plus quand tu as lu, et toi non plus tu ne vois plus quand ils ont lu.</AppText>
        <View style={[s.carte, { flexDirection: 'column', alignItems: 'stretch' }]}>
          <PressableDoux onPress={() => setOuvrirMasques((x) => !x)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} accessibilityRole="button">
            <View style={{ flex: 1 }}>
              <AppText style={s.titre}>Apparaître hors ligne pour…</AppText>
              <AppText noTranslate style={s.sous}>{nomsMasques.length ? nomsMasques.join(' · ') : 'Personne'}</AppText>
            </View>
            <AppText style={[s.sous, { color: M.lien }]}>{ouvrirMasques ? 'Fermer' : 'Choisir'}</AppText>
          </PressableDoux>
          {ouvrirMasques ? (
            <View style={{ marginTop: 8, gap: 6 }}>
              <AppText style={s.sous}>Ces personnes te verront hors ligne et ne recevront pas « vient de se connecter ». Prend effet à leur prochaine connexion.</AppText>
              {m.contacts.length === 0 ? <AppText style={s.sous}>Tu n'as pas encore de contact.</AppText> : null}
              {m.contacts.map((c) => (
                <PressableDoux key={c.id} onPress={() => void basculerMasque(c)} style={[s.puce, { flexDirection: 'row', justifyContent: 'space-between' }, masques.has(c.id) && s.puceOn]} accessibilityRole="checkbox" accessibilityState={{ checked: masques.has(c.id) }}>
                  <AppText noTranslate style={[s.puceTxt, masques.has(c.id) && { color: '#FFFFFF' }]}>{c.pseudo}</AppText>
                  <AppText style={[s.puceTxt, masques.has(c.id) && { color: '#FFFFFF' }]}>{masques.has(c.id) ? 'Hors ligne pour lui ou elle' : 'Me voit en ligne'}</AppText>
                </PressableDoux>
              ))}
            </View>
          ) : null}
        </View>
        <View style={s.carte}>
          <View style={{ flex: 1 }}>
            <AppText style={s.titre}>Contacts bloqués</AppText>
            <AppText noTranslate style={s.sous}>{bloques.length ? bloques.map((b) => b.pseudo).join(' · ') : 'Personne'}</AppText>
          </View>
          {bloques.length ? <Xb label="Débloquer" onPress={async () => { for (const b of bloques) await api.debloquer(b.id); setBloques([]); await m.rafraichir(); }} /> : null}
        </View>
        <Ligne titre="Effacer mes messages après" sous="Sauf les messages épinglés" valeur={duree} onChange={(v) => setDuree(v as typeof duree)} options={[['toujours', 'Jamais'], ['7j', '7 jours'], ['72h', '72 h'], ['24h', '24 h']]} />
        {/* 17 novembre 2026 (Houari) : sauvegarde chiffrée pour ne rien perdre */}
        {chiffre ? (
          <PressableDoux onPress={() => router.push('/messenger/sauvegarde')} style={s.carte} accessibilityRole="button">
            <View style={{ flex: 1 }}>
              <AppText style={{ fontWeight: '800', color: M.encre }}>Sauvegarde de mes messages</AppText>
              <AppText noTranslate style={s.aide}>{derniere ? tg('Dernière sauvegarde : {0}', new Date(derniere).toLocaleDateString('fr-FR')) : tOutsideReact('Pas encore de sauvegarde. Fais en une pour ne rien perdre.')}</AppText>
            </View>
          </PressableDoux>
        ) : null}
        {chiffre && duree === 'toujours' ? <AppText style={s.aide}>Tes messages restent sur ton téléphone tant que tu ne les effaces pas. Si tu perds ton téléphone ou réinstalles l'app, ils sont perdus : ils ne sont gardés nulle part ailleurs.</AppText> : null}
      </ScrollView>
      <BasFenetre etat={etat} onAnnuler={() => router.back()} onOk={() => void ok()} />
    </Fenetre>
  );
}

function Ligne({ titre, sous, valeur, options, onChange }: { titre: string; sous?: string; valeur: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <View style={s.carte}>
      <View style={{ width: '38%' }}>
        <AppText style={s.titre}>{titre}</AppText>
        {sous ? <AppText style={s.sous}>{sous}</AppText> : null}
      </View>
      <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {options.map(([v, l]) => (
          <PressableDoux key={v} onPress={() => { void Haptics.selectionAsync(); onChange(v); }} style={[s.puce, valeur === v && s.puceOn]}>
            <AppText style={[s.puceTxt, valeur === v && { color: '#FFFFFF' }]}>{l}</AppText>
          </PressableDoux>
        ))}
      </View>
    </View>
  );
}

const s = vivants(() => ({
  carte: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderWidth: 1, borderColor: M.sep, borderRadius: 10, backgroundColor: M.surface },
  aide: { ...P(), fontSize: 12.5, color: M.pale, marginTop: -4, paddingHorizontal: 4 },
  titre: { ...P(), fontSize: 16.5, color: M.encre },
  sous: { ...P(), fontSize: 13.5, color: M.pale, marginTop: 2 },
  puce: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: M.cadreBord, backgroundColor: M.surface },
  puceOn: { backgroundColor: '#2F6FD6', borderColor: '#2F6FD6' },
  puceTxt: { ...P(), fontSize: 15, color: M.encre },
}));
