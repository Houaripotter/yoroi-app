/**
 * 7 décembre 2026 (Houari : « c'est vraiment trop compliqué d'ajouter des amis, il faut faciliter ») :
 * un seul écran pour ajouter un ami.
 *  - En haut, une recherche par pseudo : on tape 2 lettres, on touche « Ajouter ». Un code ami collé marche aussi.
 *  - Trois raccourcis : partager mon lien, montrer mon QR code, scanner celui d'un ami.
 *  - Les demandes reçues (Accepter, Refuser), les suggestions (contacts INRO, amis en commun), les demandes envoyées.
 * Ajouter envoie une DEMANDE : la personne accepte ou refuse, rien n'est partagé avant.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { DeviceEventEmitter, Pressable, ScrollView, Share, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Clock, QrCode as IconeQr, ScanQrCode, Search, Share2, UserPlus, X, type LucideIcon } from 'lucide-react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { EnTete } from '@/components/yoroi/v2/entete/EnTete';
import { BoutonPrincipal } from '@/components/yoroi/v2/ui/BoutonPrincipal';
import { Carte, Message, TeteCarte, tapLeger } from '@/components/yoroi/v2/classements/kit';
import { QrCode } from '@/components/yoroi/v2/classements/QrCode';
import { LigneProfil, ListeProfils, PetitBouton } from '@/components/yoroi/v2/amis/LigneProfil';
import { Petites } from '@/components/yoroi/v2/seances/kitA';
import { traduire, traduirePluriel } from '@/lib/i18n/tr';
import { logger } from '@/lib/security/logger';
import { notificationAsync, NotificationFeedbackType } from '@/lib/v2/vibrations';
import { codeErreur, creerCodeAmi, lireMonCode, lireMonProfil, messageErreur, texteDemande, utiliserCodeAmi } from '@/lib/v2/social/compte';
import { annulerDemande, chercherProfils, demanderAmi, lireDemandes, lireSuggestions, repondreAmi } from '@/lib/v2/social/amis';
import type { DemandeAmi, ProfilTrouve, RelationProfil, Suggestion } from '@/lib/v2/social/amis';
import { codeDepuisTexte, lienAmi } from '@/lib/v2/social/qrAmi';
import { CLASSEMENTS_CHANGED_EVENT } from '@/lib/v2/social/supabase';

function Raccourci({ icone, label, onPress, actif }: { icone: LucideIcon; label: string; onPress: () => void; actif?: boolean }) {
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const Icone = icone;
  return (
    <Pressable
      onPress={() => { tapLeger(); onPress(); }}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({ flex: 1, minHeight: 92, borderRadius: 20, alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 6, backgroundColor: actif ? c.accent : pressed ? c.fillSoft : c.surface, borderWidth: 1, borderColor: actif ? c.accent : c.divider })}
    >
      <View style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: actif ? 'rgba(255,255,255,0.2)' : c.fillSubtle }}>
        <Icone size={21} color={actif ? '#FFFFFF' : c.ink} strokeWidth={2.3} />
      </View>
      <Ink size={12.5} weight="black" color={actif ? '#FFFFFF' : c.ink} style={{ textAlign: 'center' }} numberOfLines={2}>{label}</Ink>
    </Pressable>
  );
}

type Pret = 'chargement' | 'oui' | 'non';

export default function AjouterAmiScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useYoroiTheme();
  const c = theme.colors;
  const [pret, setPret] = useState<Pret>('chargement');
  const [texte, setTexte] = useState('');
  const [resultats, setResultats] = useState<ProfilTrouve[] | null>(null);
  const [cherche, setCherche] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [demandes, setDemandes] = useState<DemandeAmi[]>([]);
  // ce qui a changé pendant la visite (demande envoyée, acceptée), par personne
  const [relations, setRelations] = useState<Record<string, RelationProfil>>({});
  const [occupe, setOccupe] = useState<string | null>(null);
  const [voirQr, setVoirQr] = useState(false);
  const [lien, setLien] = useState<string | null>(null);
  const [info, setInfo] = useState<{ texte: string; erreur: boolean } | null>(null);
  const tour = useRef(0);

  const charger = useCallback(async () => {
    try {
      const profil = await lireMonProfil();
      if (!profil) {
        setPret('non');
        return;
      }
      setPret('oui');
      const [s, d] = await Promise.all([lireSuggestions().catch(() => []), lireDemandes().catch(() => [])]);
      setSuggestions(s);
      setDemandes(d);
    } catch (e) {
      logger.warn('[ajouter-ami] chargement', e);
      setPret((p) => (p === 'chargement' ? 'non' : p));
    }
  }, []);

  useEffect(() => {
    void charger();
    const sub = DeviceEventEmitter.addListener(CLASSEMENTS_CHANGED_EVENT, () => void charger());
    return () => sub.remove();
  }, [charger]);

  // recherche au fil de la frappe, un quart de seconde après la dernière lettre
  useEffect(() => {
    const q = texte.trim();
    if (q.replace(/^@/, '').length < 2 || codeDepuisTexte(q)) {
      setResultats(null);
      setCherche(false);
      return;
    }
    const n = ++tour.current;
    setCherche(true);
    const t = setTimeout(() => {
      chercherProfils(q)
        .then((r) => n === tour.current && setResultats(r))
        .catch((e) => {
          logger.warn('[ajouter-ami] recherche', e);
          if (n === tour.current) setResultats([]);
        })
        .finally(() => n === tour.current && setCherche(false));
    }, 250);
    return () => clearTimeout(t);
  }, [texte]);

  const relationDe = (id: string, base: RelationProfil) => (id in relations ? relations[id] : base);
  const noter = (id: string, r: RelationProfil) => setRelations((x) => ({ ...x, [id]: r }));

  const demander = async (id: string, pseudo: string) => {
    setOccupe(id);
    setInfo(null);
    try {
      const s = await demanderAmi(id);
      noter(id, s === 'envoyee' ? 'envoyee' : 'ami');
      void notificationAsync(NotificationFeedbackType.Success);
      setInfo({ texte: texteDemande(pseudo, s), erreur: false });
    } catch (e) {
      setInfo({ texte: messageErreur(codeErreur(e)), erreur: true });
    } finally {
      setOccupe(null);
    }
  };

  const annuler = async (id: string) => {
    setOccupe(id);
    try {
      await annulerDemande(id);
      noter(id, null);
      setDemandes((l) => l.filter((d) => d.id !== id));
    } catch (e) {
      setInfo({ texte: messageErreur(codeErreur(e)), erreur: true });
    } finally {
      setOccupe(null);
    }
  };

  const repondre = async (id: string, pseudo: string, accepter: boolean) => {
    setOccupe(id);
    try {
      await repondreAmi(id, accepter);
      noter(id, accepter ? 'ami' : null);
      setDemandes((l) => l.filter((d) => d.id !== id));
      if (accepter) {
        void notificationAsync(NotificationFeedbackType.Success);
        setInfo({ texte: traduire('{0} est maintenant dans tes amis.', pseudo), erreur: false });
      }
    } catch (e) {
      setInfo({ texte: messageErreur(codeErreur(e)), erreur: true });
    } finally {
      setOccupe(null);
    }
  };

  const utiliserCode = async (code: string) => {
    setOccupe('code');
    setInfo(null);
    try {
      const r = await utiliserCodeAmi(code);
      if (r.ok) {
        setTexte('');
        void notificationAsync(NotificationFeedbackType.Success);
        setInfo({ texte: texteDemande(r.ami.pseudo, r.statut), erreur: false });
      } else setInfo({ texte: messageErreur(r.erreur), erreur: true });
    } catch (e) {
      setInfo({ texte: messageErreur(codeErreur(e)), erreur: true });
    } finally {
      setOccupe(null);
    }
  };

  /** Mon lien d'ami : le code encore valable, sinon un nouveau */
  const monLien = async (): Promise<string | null> => {
    if (lien) return lien;
    try {
      const m = (await lireMonCode()) ?? (await creerCodeAmi());
      const l = lienAmi(m.code);
      setLien(l);
      return l;
    } catch (e) {
      setInfo({ texte: messageErreur(codeErreur(e)), erreur: true });
      return null;
    }
  };

  const partager = async () => {
    const l = await monLien();
    if (!l) return;
    const code = l.split('/').pop() ?? '';
    try {
      await Share.share({ message: traduire('Ajoute moi en ami sur YOROI : touche ce lien, ou entre mon code {0}.', `${code.slice(0, 4)} ${code.slice(4)}`) + '\n' + l });
    } catch (e) {
      logger.warn('[ajouter-ami] partage', e);
    }
  };

  const montrerQr = async () => {
    if (voirQr) return setVoirQr(false);
    if (await monLien()) setVoirQr(true);
  };

  /** Le bouton qui va avec la relation */
  const boutons = (id: string, pseudo: string, base: RelationProfil) => {
    const r = relationDe(id, base);
    const charge = occupe === id;
    if (r === 'ami') return <PetitBouton label={traduire('Ami')} icone={Check} genre="doux" />;
    if (r === 'envoyee') return <PetitBouton label={traduire('Envoyée')} icone={Clock} genre="neutre" occupe={charge} onPress={() => void annuler(id)} accessibilityLabel={traduire('Demande envoyée à {0}. Toucher pour l’annuler', pseudo)} />;
    if (r === 'recue') return <PetitBouton label={traduire('Accepter')} icone={Check} occupe={charge} onPress={() => void repondre(id, pseudo, true)} />;
    return <PetitBouton label={traduire('Ajouter')} icone={UserPlus} occupe={charge} onPress={() => void demander(id, pseudo)} accessibilityLabel={traduire('Ajouter {0} en ami', pseudo)} />;
  };

  const code = codeDepuisTexte(texte);
  const recues = demandes.filter((d) => d.sens === 'recue' && relationDe(d.id, 'recue') === 'recue');
  const envoyees = demandes.filter((d) => d.sens === 'envoyee' && relationDe(d.id, 'envoyee') === 'envoyee');
  const sugg = suggestions;

  if (pret === 'non') {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, paddingHorizontal: 16, paddingBottom: insets.bottom + 16, gap: 16 }}>
        <EnTete titre={traduire('Ajouter un ami')} repli="/(tabs)/amis" zoneSure="insets" style={{ marginHorizontal: -16 }} />
        <Carte>
          <TeteCarte sticker="groupe" teinte="bleu" titre={traduire('Choisis d’abord ton pseudo')} texte={traduire('Connecte toi et choisis ton pseudo : tes amis te trouveront avec.')} />
          <BoutonPrincipal label={traduire('Commencer')} onPress={() => router.replace('/classements')} />
        </Carte>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <EnTete titre={traduire('Ajouter un ami')} repli="/(tabs)/amis" zoneSure="insets" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: insets.bottom + 32, gap: 14, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
        {/* la recherche */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 54, borderRadius: 18, paddingHorizontal: 16, backgroundColor: c.surface, borderWidth: 1.5, borderColor: texte ? c.accent : c.divider }}>
          <Search size={20} color={c.textSecondary} strokeWidth={2.4} />
          <TextInput
            value={texte}
            onChangeText={(v) => { setTexte(v.slice(0, 24)); setInfo(null); }}
            placeholder={traduire('Pseudo de ton ami, ou son code')}
            placeholderTextColor={c.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            accessibilityLabel={traduire('Chercher un ami par son pseudo')}
            style={{ flex: 1, fontSize: 16.5, fontWeight: '700', color: c.ink, paddingVertical: 12 }}
          />
          {texte ? (
            <Pressable onPress={() => setTexte('')} accessibilityRole="button" accessibilityLabel={traduire('Effacer')} hitSlop={10}>
              <X size={18} color={c.textSecondary} strokeWidth={2.4} />
            </Pressable>
          ) : null}
        </View>

        <Message texte={info?.texte ?? null} erreur={info?.erreur} />

        {code ? (
          <Carte style={{ gap: 10 }}>
            <Ink size={14.5} weight="bold" color={c.textSecondary} style={{ textAlign: 'center' }}>{traduire('C’est un code ami.')}</Ink>
            <BoutonPrincipal label={traduire('Envoyer la demande')} onPress={() => void utiliserCode(code)} loading={occupe === 'code'} disabled={occupe === 'code'} />
          </Carte>
        ) : resultats !== null || cherche ? (
          resultats && resultats.length ? (
            <ListeProfils>
              {resultats.map((p, i) => (
                <LigneProfil key={p.id} premier={i === 0} avatar={p.avatar} pseudo={p.pseudo} droite={boutons(p.id, p.pseudo, p.relation)} />
              ))}
            </ListeProfils>
          ) : !cherche ? (
            <Carte style={{ gap: 10 }}>
              <Ink size={14.5} weight="bold" color={c.textSecondary} style={{ textAlign: 'center' }}>{traduire('Personne avec ce pseudo.')}</Ink>
              <BoutonPrincipal label={traduire('Lui envoyer mon lien')} onPress={() => void partager()} icone={(col) => <Share2 size={19} color={col} strokeWidth={2.4} />} />
            </Carte>
          ) : null
        ) : (
          <>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Raccourci icone={Share2} label={traduire('Envoyer mon lien')} onPress={() => void partager()} />
              <Raccourci icone={IconeQr} label={traduire('Mon QR code')} onPress={() => void montrerQr()} actif={voirQr} />
              <Raccourci icone={ScanQrCode} label={traduire('Scanner')} onPress={() => router.push('/scanner-ami' as never)} />
            </View>

            {voirQr && lien ? (
              <Carte style={{ alignItems: 'center', gap: 8 }}>
                <QrCode texte={lien} taille={210} accessibilityLabel={traduire('Ton QR code d’ami')} />
                <Ink size={13} weight="medium" color={c.textSecondary} style={{ textAlign: 'center' }}>
                  {traduire('Ton ami le scanne avec son appareil photo. Tu acceptes sa demande, c’est fait.')}
                </Ink>
              </Carte>
            ) : null}

            {recues.length ? (
              <>
                <Petites texte={traduirePluriel(recues.length, recues.length > 1, '{0} demande reçue', '{0} demandes reçues', recues.length)} teinte="peche" />
                <ListeProfils>
                  {recues.map((d, i) => (
                    <LigneProfil
                      key={d.id}
                      premier={i === 0}
                      avatar={d.avatar}
                      pseudo={d.pseudo}
                      sous={traduire('Veut t’ajouter en ami')}
                      droite={
                        <>
                          <PetitBouton label="" icone={X} genre="neutre" occupe={occupe === d.id} onPress={() => void repondre(d.id, d.pseudo, false)} accessibilityLabel={traduire('Refuser la demande de {0}', d.pseudo)} />
                          <PetitBouton label={traduire('Accepter')} icone={Check} occupe={occupe === d.id} onPress={() => void repondre(d.id, d.pseudo, true)} />
                        </>
                      }
                    />
                  ))}
                </ListeProfils>
              </>
            ) : null}

            {sugg.length ? (
              <>
                <Petites texte={traduire('Tu les connais peut-être')} teinte="bleu" />
                <ListeProfils>
                  {sugg.map((s, i) => (
                    <LigneProfil
                      key={s.id}
                      premier={i === 0}
                      avatar={s.avatar}
                      pseudo={s.pseudo}
                      sous={s.raison === 'inro' ? traduire('Dans tes contacts INRO') : traduirePluriel(s.communs, s.communs > 1, '{0} ami en commun', '{0} amis en commun', s.communs)}
                      droite={boutons(s.id, s.pseudo, null)}
                    />
                  ))}
                </ListeProfils>
              </>
            ) : null}

            {envoyees.length ? (
              <>
                <Petites texte={traduire('En attente de réponse')} teinte="creme" />
                <ListeProfils>
                  {envoyees.map((d, i) => (
                    <LigneProfil key={d.id} premier={i === 0} avatar={d.avatar} pseudo={d.pseudo} sous={traduire('Ta demande attend sa réponse')} droite={<PetitBouton label={traduire('Annuler')} genre="neutre" occupe={occupe === d.id} onPress={() => void annuler(d.id)} accessibilityLabel={traduire('Annuler la demande à {0}', d.pseudo)} />} />
                  ))}
                </ListeProfils>
              </>
            ) : null}

            <Ink size={12.5} weight="medium" color={c.textMuted} style={{ textAlign: 'center', lineHeight: 18, paddingHorizontal: 12 }}>
              {traduire('Ton ami reçoit ta demande et l’accepte. Rien n’est partagé avant.')}
            </Ink>
          </>
        )}
      </ScrollView>
    </View>
  );
}
