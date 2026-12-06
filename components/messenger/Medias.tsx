/**
 * components/messenger/Medias.tsx : afficher une photo, un fichier, un message vocal
 *
 * Et l'enregistreur du bouton Vocal : un appui pour commencer, un appui pour
 * envoyer (une minute au plus).
 */
import { PressableDoux } from '@/components/ui/PressableDoux';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Linking, Modal, Pressable, ScrollView, View } from 'react-native';
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder } from 'expo-audio';
import * as Sharing from 'expo-sharing';
import { Ionicons } from '@/components/IoniconsRTL';
import { AppText } from '@/components/AppText';
import { lienMediaOuvert, type Media } from '@/lib/messenger/medias';
import { raisonTranscription, transcrire, transcriptionPossible } from '@/lib/messenger/transcription';
import { M, P, vivants } from './habillage';

// 17 novembre 2026 : un fichier fermé (conversation chiffrée) est ouvert sur le téléphone avant d'être montré
function useLien(media: Media) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => { let ok = true; void lienMediaOuvert(media).then((u) => { if (ok) setUrl(u); }); return () => { ok = false; }; }, [media.chemin, media.cle]); // eslint-disable-line react-hooks/exhaustive-deps
  return url;
}

export function PhotoVue({ media, largeur = 220 }: { media: Media; largeur?: number }) {
  const url = useLien(media);
  const [grand, setGrand] = useState(false);
  const ratio = media.l && media.h ? media.h / media.l : 0.75;
  const h = Math.min(Math.round(largeur * ratio), 320);
  return (
    <>
      <PressableDoux onPress={() => url && setGrand(true)} style={[s.cadre, { width: largeur + 8 }]}>
        {url ? <Image source={{ uri: url }} style={{ width: largeur, height: h, borderRadius: 4 }} resizeMode="cover" /> : <View style={{ width: largeur, height: h, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={M.accent} /></View>}
      </PressableDoux>
      <Modal visible={grand} transparent animationType="none" onRequestClose={() => setGrand(false)}>
        <PressableDoux style={s.voile} onPress={() => setGrand(false)}>
          {url ? <Image source={{ uri: url }} style={{ width: '100%', height: '80%' }} resizeMode="contain" /> : null}
        </PressableDoux>
      </Modal>
    </>
  );
}

/**
 * 16 novembre 2026 (maquette v9, écran 15) : le diaporama photos.
 * Plusieurs photos envoyées d'un coup s'affichent en une seule carte qu'on fait défiler.
 */
export function DiaporamaVue({ photos, largeur = 240 }: { photos: Media[]; largeur?: number }) {
  const [page, setPage] = useState(0);
  return (
    <View style={[s.cadre, { width: largeur + 8, paddingBottom: 6 }]}>
      <AppText style={s.diapoTitre}>{`Diaporama · ${photos.length} photo${photos.length > 1 ? 's' : ''}`}</AppText>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        style={{ width: largeur }}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / largeur))}
      >
        {photos.map((p) => (
          <View key={p.chemin} style={{ width: largeur, alignItems: 'center' }}>
            <PhotoVue media={p} largeur={largeur - 8} />
          </View>
        ))}
      </ScrollView>
      <View style={s.points}>
        {photos.map((p, i) => <View key={p.chemin} style={[s.point, i === page && s.pointOn]} />)}
      </View>
    </View>
  );
}

function taille(o: number) { return o > 1048576 ? `${(o / 1048576).toFixed(1)} Mo` : `${Math.max(1, Math.round(o / 1024))} Ko`; }

export function FichierVue({ media }: { media: Media }) {
  const url = useLien(media);
  return (
    <View style={s.fichier}>
      <Ionicons name="document-text" size={28} color="#E04646" />
      <View style={{ flex: 1 }}>
        <AppText noTranslate style={s.nom} numberOfLines={1}>{media.nom}</AppText>
        <AppText noTranslate style={s.petit}>{taille(media.taille)}</AppText>
      </View>
      <PressableDoux onPress={() => {
        if (!url) return;
        // 17 novembre 2026 : un fichier ouvert sur le téléphone s'ouvre avec les apps du téléphone
        if (url.startsWith('file:')) void Sharing.shareAsync(url, { mimeType: media.mime || undefined }).catch(() => undefined);
        else void Linking.openURL(url);
      }} hitSlop={8}><AppText style={s.lien}>Ouvrir</AppText></PressableDoux>
    </View>
  );
}

function duree(s: number) { const m = Math.floor(s / 60); return `${m}:${String(Math.round(s % 60)).padStart(2, '0')}`; }

export function VocalVue({ media }: { media: Media }) {
  // 18 novembre 2026 (Houari) : « Transcrire », fait sur le téléphone, le son ne sort jamais
  const [texte, setTexte] = useState<string | null>(null);
  const [transcription, setTranscription] = useState(false);
  const lancerTranscription = () => {
    setTranscription(true);
    void transcrire(media).then((t) => setTexte(t || '…'), (e) => setTexte(raisonTranscription(e))).finally(() => setTranscription(false));
  };
  return (
    <View style={{ gap: 4 }}>
      <VocalLecteur media={media} />
      {transcriptionPossible() && texte === null ? (
        <PressableDoux onPress={lancerTranscription} disabled={transcription} hitSlop={6} accessibilityRole="button">
          {transcription ? <ActivityIndicator size="small" color={M.accent} /> : <AppText style={[s.petit, { color: M.lien, fontWeight: '700' }]}>Transcrire</AppText>}
        </PressableDoux>
      ) : null}
      {texte !== null ? <AppText noTranslate style={[s.petit, { maxWidth: 260, fontStyle: 'italic' }]}>{texte}</AppText> : null}
    </View>
  );
}

function VocalLecteur({ media }: { media: Media }) {
  const url = useLien(media);
  const lecteur = useAudioPlayer(url ? { uri: url } : null);
  const etat = useAudioPlayerStatus(lecteur);
  const enCours = etat.playing;
  const barres = [6, 12, 9, 15, 7, 13, 10, 5, 11, 14, 8, 12];
  return (
    <PressableDoux
      onPress={async () => {
        if (!url) return;
        try {
          await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false });
          if (enCours) lecteur.pause();
          else { if (etat.didJustFinish || (etat.duration && etat.currentTime >= etat.duration - 0.1)) await lecteur.seekTo(0); lecteur.play(); }
        } catch {}
      }}
      style={s.vocal}
      accessibilityRole="button"
      accessibilityLabel={enCours ? 'Pause' : 'Écouter le message vocal'}
    >
      {url ? <Ionicons name={enCours ? 'pause' : 'play'} size={18} color="#2C66C6" /> : <ActivityIndicator size="small" color={M.accent} />}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
        {barres.map((b, i) => <View key={i} style={{ width: 3, height: b, borderRadius: 2, backgroundColor: '#4F86C9', opacity: enCours ? 1 : 0.7 }} />)}
      </View>
      <AppText noTranslate style={s.petit}>{duree(media.duree ?? etat.duration ?? 0)}</AppText>
    </PressableDoux>
  );
}

/** Le bouton Vocal : enregistre, puis rend le fichier à envoyer */
export function useEnregistreur(onFini: (uri: string, secondes: number) => void, onErreur: (t: string) => void) {
  const rec = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [actif, setActif] = useState(false);
  const [secondes, setSecondes] = useState(0);
  const debut = useRef(0);
  const minuteur = useRef<ReturnType<typeof setTimeout> | null>(null);
  const horloge = useRef<ReturnType<typeof setInterval> | null>(null);
  const jeter = useRef(false);

  const arreter = async () => {
    if (minuteur.current) clearTimeout(minuteur.current);
    if (horloge.current) clearInterval(horloge.current);
    try {
      await rec.stop();
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      const s = (Date.now() - debut.current) / 1000;
      setActif(false);
      setSecondes(0);
      if (jeter.current) { jeter.current = false; return; }
      if (rec.uri && s >= 0.8) onFini(rec.uri, Math.round(s));
    } catch { setActif(false); }
  };

  const basculer = async () => {
    if (actif) { await arreter(); return; }
    const perm = await requestRecordingPermissionsAsync();
    if (!perm.granted) { onErreur('Autorise le micro dans les réglages pour envoyer un message vocal.'); return; }
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await rec.prepareToRecordAsync();
      rec.record();
      debut.current = Date.now();
      setActif(true);
      setSecondes(0);
      jeter.current = false;
      horloge.current = setInterval(() => setSecondes(Math.floor((Date.now() - debut.current) / 1000)), 250);
      minuteur.current = setTimeout(() => { void arreter(); }, 60000);
    } catch { onErreur('Le micro n’a pas pu démarrer.'); }
  };

  /** 14 novembre 2026 : arrêter sans rien envoyer */
  const annuler = async () => { jeter.current = true; await arreter(); };

  return { actif, basculer, secondes, annuler };
}

const s = vivants(() => ({
  cadre: { padding: 4, borderWidth: 1, borderColor: M.cadreBord, borderRadius: 6, backgroundColor: '#FFFFFF' },
  diapoTitre: { ...P(), fontSize: 14, fontWeight: '800', color: M.encre, marginBottom: 4, marginLeft: 2 },
  points: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 6 },
  point: { width: 7, height: 7, borderRadius: 4, backgroundColor: M.sep },
  pointOn: { backgroundColor: M.accent },
  voile: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', alignItems: 'center', justifyContent: 'center' },
  fichier: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderWidth: 1, borderColor: M.cadreBord, borderRadius: 6, backgroundColor: M.fond2, maxWidth: 280 },
  nom: { ...P(), fontSize: 15.5, fontWeight: '700', color: M.encre },
  petit: { ...P(), fontSize: 13, color: M.encre2 },
  lien: { ...P(), fontSize: 15.5, color: M.lien, textDecorationLine: 'underline' },
  vocal: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 7, borderWidth: 1, borderColor: '#C8D7EE', borderRadius: 16, backgroundColor: '#EEF4FD', alignSelf: 'flex-start' },
}));
