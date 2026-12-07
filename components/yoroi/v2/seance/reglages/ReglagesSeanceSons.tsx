/**
 * Sons de la séance et « Ma barre et mes disques » (7 décembre 2026, Houari, d'après les réglages de Hevy).
 * Les mêmes blocs servent à deux endroits : la feuille « Réglages de la séance » (app/seance/muscu.tsx) et la page
 * Réglages, Séances (app/settings/seance.tsx). Le stockage est unique : lib/v2/sons/reglagesSeance.ts et
 * lib/v2/seance/maBarre.ts. Les écrans se tiennent à jour par leurs événements.
 */
import React, { useEffect, useState } from 'react';
import { DeviceEventEmitter, Pressable, TextInput, View } from 'react-native';
import { useYoroiTheme } from '@/components/yoroi';
import { Ink } from '@/components/yoroi/v2/Ink';
import { fontStyle } from '@/components/yoroi/fonts';
import { Interrupteur } from '@/components/yoroi/Interrupteur';
import { Icon } from '@/components/yoroi/v2/seance/Icon';
import { OMBRE_CARTE, ton } from '@/components/yoroi/v2/seance/pastel';
import { traduire } from '@/lib/i18n/tr';
import { selectionAsync } from '@/lib/v2/vibrations';
import { fmtNum } from '@/lib/v2/seance/format';
import { ecrireSonsActifs, lireSonsActifs, SONS_REGLAGE_EVENT } from '@/lib/v2/sons/reglage';
import { SONS_FIN_REPOS, useSonsSeance, VOLUMES, type ReglagesSonsSeance, type SonFinRepos, type Volume, type VolumeOuCoupe } from '@/lib/v2/sons/reglagesSeance';
import { ecouterFinRepos, ecouterRecord, ecouterSerie } from '@/lib/v2/sons/jouerSeance';
import { barreValide, basculerDisque, BARRES_PROPOSEES, DISQUES_PROPOSES, enregistrerMaBarre, estPersonnalise, MA_BARRE_DEFAUT, useMaBarre } from '@/lib/v2/seance/maBarre';
import { disquesParCote, type Unite } from '@/lib/v2/seance/disques';

// ─── Libellés ───

export function libelleSonFinRepos(s: SonFinRepos): string {
  switch (s) {
    case 'gong': return traduire('Gong');
    case 'cloche': return traduire('Cloche');
    case 'sonnerie': return traduire('Sonnerie');
    case 'bip': return traduire('Bip');
    default: return traduire('Par défaut');
  }
}

export function libelleVolume(v: VolumeOuCoupe): string {
  switch (v) {
    case 'eleve': return traduire('Élevé');
    case 'bas': return traduire('Bas');
    case 'coupe': return traduire('Coupé');
    default: return traduire('Normal');
  }
}

/** Le résumé à droite de la ligne « Sons » */
export function resumeSons(r: ReglagesSonsSeance): string {
  return r.volumeMinuteur === 'coupe' ? traduire('Minuteur coupé') : libelleSonFinRepos(r.finRepos);
}

/** Le résumé à droite de la ligne « Ma barre et mes disques » */
export function resumeBarre(barre: number, u: Unite): string {
  return traduire('Barre de {0} {1}', fmtNum(barre), u);
}

// ─── Petites pièces ───

function useCouleurs() {
  return useYoroiTheme().theme.colors;
}

export function Titre({ texte, aide }: { texte: string; aide?: string }) {
  const c = useCouleurs();
  return (
    <View style={{ gap: 2, marginTop: 6 }}>
      <Ink size={14} weight="black" color={c.textSecondary}>{texte}</Ink>
      {aide ? <Ink size={12} color={c.textMuted}>{aide}</Ink> : null}
    </View>
  );
}

/** Puce à choisir, comme dans Créer un exercice */
export function Puce({ libelle, on, faire, role = 'radio' }: { libelle: string; on: boolean; faire: () => void; role?: 'radio' | 'checkbox' | 'button' }) {
  const c = useCouleurs();
  return (
    <Pressable
      onPress={() => { selectionAsync().catch(() => {}); faire(); }}
      accessibilityRole={role}
      accessibilityState={role === 'button' ? undefined : { checked: on }}
      accessibilityLabel={libelle}
      style={({ pressed }) => ({ minHeight: 44, minWidth: 44, paddingHorizontal: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.primary : pressed ? c.fillSubtle : c.surface, borderWidth: 2, borderColor: on ? c.accentText : 'transparent', ...OMBRE_CARTE })}
    >
      <Ink size={13.5} weight="extraBold" color={on ? c.onPrimary : c.ink}>{libelle}</Ink>
    </Pressable>
  );
}

export function Puces({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
}

/** Bouton rond pour écouter un son */
function BoutonEcouter({ libelle, faire }: { libelle: string; faire: () => void }) {
  const c = useCouleurs();
  const t = ton('ciel');
  return (
    <Pressable
      onPress={faire}
      accessibilityRole="button"
      accessibilityLabel={traduire('Écouter : {0}', libelle)}
      hitSlop={4}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fillSubtle : t.fond })}
    >
      <Icon name="play" size={18} color={t.encre} strokeWidth={2.6} sticker={false} />
    </Pressable>
  );
}

/** Ligne qui ouvre un sous réglage, dans la feuille de la séance */
export function LigneReglage({ titre, valeur, onPress, icone }: { titre: string; valeur?: string; onPress: () => void; icone?: React.ReactNode }) {
  const c = useCouleurs();
  return (
    <Pressable
      onPress={() => { selectionAsync().catch(() => {}); onPress(); }}
      accessibilityRole="button"
      accessibilityLabel={valeur ? `${titre}, ${valeur}` : titre}
      style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, opacity: pressed ? 0.6 : 1 })}
    >
      <View style={{ width: 30, alignItems: 'center' }}>{icone}</View>
      <Ink size={15} weight="bold" style={{ flex: 1 }}>{titre}</Ink>
      {valeur ? <Ink size={14} weight="bold" color={c.textMuted} numberOfLines={1}>{valeur}</Ink> : null}
      <Icon name="chevron" size={16} color={c.textSecondary} strokeWidth={2.4} sticker={false} />
    </Pressable>
  );
}

/** En tête d'un sous réglage dans la feuille : retour vers la liste */
export function RetourReglages({ titre, onRetour }: { titre: string; onRetour: () => void }) {
  const c = useCouleurs();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Pressable onPress={onRetour} accessibilityRole="button" accessibilityLabel={traduire('Retour')} style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: c.fillSubtle, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="back" size={18} strokeWidth={2.6} sticker={false} />
      </Pressable>
      <Ink size={18} weight="black" style={{ flex: 1 }}>{titre}</Ink>
    </View>
  );
}

// ─── Sons ───

/** L'interrupteur général « Sons de l'app », suivi en direct */
function useSonsApp(): [boolean, () => void] {
  const [on, setOn] = useState(true);
  useEffect(() => {
    let vivant = true;
    lireSonsActifs().then((v) => vivant && setOn(v), () => {});
    const sub = DeviceEventEmitter.addListener(SONS_REGLAGE_EVENT, (v: boolean) => setOn(!!v));
    return () => {
      vivant = false;
      sub.remove();
    };
  }, []);
  return [on, () => { setOn(true); void ecrireSonsActifs(true); }];
}

export function ReglagesSons() {
  const c = useCouleurs();
  const [r, changer] = useSonsSeance();
  const [sonsApp, rallumer] = useSonsApp();
  const volEcoute: Volume = r.volumeMinuteur === 'coupe' ? 'normal' : r.volumeMinuteur;

  return (
    <View style={{ gap: 10 }}>
      {!sonsApp ? (
        <View style={{ padding: 14, borderRadius: 18, backgroundColor: ton('creme').fond, gap: 8 }}>
          <Ink size={14} weight="bold" color={ton('creme').encre}>{traduire('Les sons de l’app sont coupés dans Réglages : rien ne sonnera pendant la séance.')}</Ink>
          <Puce libelle={traduire('Rallumer les sons')} on={false} faire={rallumer} role="button" />
        </View>
      ) : null}

      <Titre texte={traduire('Son de fin de repos')} aide={traduire('Touche le bouton pour écouter chaque son.')} />
      <View style={{ gap: 8 }}>
        {SONS_FIN_REPOS.map((s) => {
          const on = r.finRepos === s;
          const libelle = libelleSonFinRepos(s);
          return (
            <View key={s} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Pressable
                onPress={() => { selectionAsync().catch(() => {}); changer({ finRepos: s }); void ecouterFinRepos(s, volEcoute); }}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={libelle}
                style={({ pressed }) => ({ flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: 16, backgroundColor: on ? ton('ciel').fond : pressed ? c.fillSubtle : c.surface, borderWidth: 2, borderColor: on ? c.accentText : 'transparent', ...OMBRE_CARTE })}
              >
                <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? c.accentText : c.border, alignItems: 'center', justifyContent: 'center' }}>
                  {on ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.accentText }} /> : null}
                </View>
                <Ink size={15} weight="bold" style={{ flex: 1 }}>{s === 'defaut' ? traduire('Par défaut, le wizz') : libelle}</Ink>
              </Pressable>
              <BoutonEcouter libelle={libelle} faire={() => void ecouterFinRepos(s, volEcoute)} />
            </View>
          );
        })}
      </View>

      <Titre texte={traduire('Volume du minuteur')} aide={traduire('Coupé : la fin du repos ne sonne plus, la vibration reste.')} />
      <Puces>
        {([...VOLUMES, 'coupe'] as VolumeOuCoupe[]).map((v) => (
          <Puce key={v} libelle={libelleVolume(v)} on={r.volumeMinuteur === v} faire={() => { changer({ volumeMinuteur: v }); if (v !== 'coupe') void ecouterFinRepos(r.finRepos, v); }} />
        ))}
      </Puces>

      <Titre texte={traduire('Son quand tu coches une série')} />
      <Puces>
        {(['coupe', 'bas', 'normal', 'eleve'] as VolumeOuCoupe[]).map((v) => (
          <Puce key={v} libelle={v === 'coupe' ? traduire('Désactivé') : libelleVolume(v)} on={r.volumeSerie === v} faire={() => { changer({ volumeSerie: v }); if (v !== 'coupe') void ecouterSerie(v); }} />
        ))}
      </Puces>

      <Titre texte={traduire('Records en direct')} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 }}>
        <Ink size={15} weight="bold" style={{ flex: 1 }}>{traduire('Prévenir d’un record en direct')}</Ink>
        <Interrupteur value={r.recordDirect} onValueChange={(on) => changer({ recordDirect: on })} accessibilityLabel={traduire('Prévenir d’un record en direct')} />
      </View>
      {r.recordDirect ? (
        <>
          <Ink size={12} color={c.textMuted}>{traduire('Un son quand une série bat ton record, pendant la séance. Volume :')}</Ink>
          <Puces>
            {(['bas', 'normal', 'eleve'] as Volume[]).map((v) => (
              <Puce key={v} libelle={libelleVolume(v)} on={r.volumeRecord === v} faire={() => { changer({ volumeRecord: v }); void ecouterRecord(v); }} />
            ))}
          </Puces>
        </>
      ) : null}
    </View>
  );
}

// ─── Ma barre et mes disques ───

export function MaBarreDisques({ unite }: { unite: Unite }) {
  const c = useCouleurs();
  const m = useMaBarre(unite);
  const proposees = BARRES_PROPOSEES[unite];
  const autre = !proposees.includes(m.barre);
  const [autreOuvert, setAutreOuvert] = useState(autre);
  const [texte, setTexte] = useState(autre ? fmtNum(m.barre) : '');
  useEffect(() => {
    if (!proposees.includes(m.barre)) {
      setAutreOuvert(true);
      setTexte(fmtNum(m.barre));
    }
  }, [m.barre]); // eslint-disable-line react-hooks/exhaustive-deps

  const valider = () => {
    const b = barreValide(texte, unite);
    if (b !== null) void enregistrerMaBarre(unite, { ...m, barre: b });
    else setTexte(autre ? fmtNum(m.barre) : '');
  };

  // exemple concret : une charge ronde au dessus de la barre
  const exemple = unite === 'lb' ? 225 : 100;
  const d = disquesParCote(exemple, unite, m.barre, m.disques);

  return (
    <View style={{ gap: 10 }}>
      <Titre texte={traduire('Poids de ta barre')} />
      <Puces>
        {proposees.map((b) => (
          <Puce key={b} libelle={`${fmtNum(b)} ${unite}`} on={!autreOuvert && m.barre === b} faire={() => { setAutreOuvert(false); setTexte(''); void enregistrerMaBarre(unite, { ...m, barre: b }); }} />
        ))}
        <Puce libelle={traduire('Autre')} on={autreOuvert} faire={() => setAutreOuvert(true)} />
      </Puces>
      {autreOuvert ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <TextInput
            value={texte}
            onChangeText={setTexte}
            onBlur={valider}
            onSubmitEditing={valider}
            keyboardType="decimal-pad"
            returnKeyType="done"
            placeholder={traduire('Poids de la barre')}
            placeholderTextColor={c.textMuted}
            accessibilityLabel={traduire('Poids de ta barre en {0}', unite)}
            style={[fontStyle('bold'), { flex: 1, minHeight: 48, paddingHorizontal: 14, borderRadius: 14, fontSize: 16, color: c.ink, backgroundColor: c.surface, ...OMBRE_CARTE }]}
          />
          <Ink size={15} weight="bold" color={c.textSecondary}>{unite}</Ink>
        </View>
      ) : null}

      <Titre texte={traduire('Disques de ta salle')} aide={traduire('Coche ceux que ta salle possède. Ils se comptent par paire, un de chaque côté.')} />
      <Puces>
        {DISQUES_PROPOSES[unite].map((x) => {
          const on = m.disques.some((y) => Math.abs(y - x) < 1e-6);
          return <Puce key={x} role="checkbox" libelle={`${fmtNum(x)} ${unite}`} on={on} faire={() => void enregistrerMaBarre(unite, basculerDisque(m, x, unite))} />;
        })}
      </Puces>

      <View style={{ padding: 14, borderRadius: 18, backgroundColor: c.fillSubtle, gap: 2 }}>
        <Ink size={12} weight="bold" color={c.textMuted}>{traduire('Exemple pour {0} {1}', fmtNum(exemple), unite)}</Ink>
        <Ink size={14} weight="bold" color={c.textSecondary}>
          {!m.disques.length
            ? traduire('Coche au moins un disque pour voir quoi charger.')
            : d && d.cote.length
              ? traduire('De chaque côté : {0}', d.cote.map((x) => fmtNum(x)).join(' + ')) + (d.reste > 0 ? traduire(' (il manque {0} {1})', fmtNum(d.reste), unite) : '')
              : traduire('Barre seule')}
        </Ink>
      </View>

      {estPersonnalise(m, unite) ? (
        <Puce role="button" libelle={traduire('Revenir à la barre olympique et aux disques habituels')} on={false} faire={() => { setAutreOuvert(false); setTexte(''); void enregistrerMaBarre(unite, MA_BARRE_DEFAUT[unite]); }} />
      ) : null}
    </View>
  );
}
