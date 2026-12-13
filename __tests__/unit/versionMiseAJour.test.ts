import { ligneBuildMiseAJour, dateHeureCourtes, type InfosMiseAJour } from '@/components/yoroi/v2/espace/reglages/version';

const tr = (fr: string, ...v: Array<string | number>) => fr.replace(/\{(\d+)\}/g, (_m, n) => String(v[Number(n)]));
const base: InfosMiseAJour = { build: '71', miseAJour: '', canal: 'production', creeeLe: null, origine: false, disponible: true };

describe('ligneBuildMiseAJour', () => {
  it('mise à jour reçue : date, heure et identifiant court', () => {
    const d = new Date(2026, 11, 13, 14, 32);
    const l = ligneBuildMiseAJour({ ...base, creeeLe: d, miseAJour: '1a2b3c4d' }, tr, 'fr-FR');
    expect(l).toContain('Build 71 · Mise à jour du ');
    expect(l).toContain('2026');
    expect(l).toContain('14 h 32');
    expect(l).toContain('(1a2b3c4d)');
  });
  it('code du build : version d origine', () => {
    expect(ligneBuildMiseAJour({ ...base, origine: true }, tr, 'fr-FR')).toBe("Build 71 · Version d'origine du build");
  });
  it('expo-updates indisponible : build seul', () => {
    expect(ligneBuildMiseAJour({ ...base, disponible: false }, tr, 'fr-FR')).toBe('Build 71');
  });
  it('rien du tout : vide', () => {
    expect(ligneBuildMiseAJour({ ...base, build: '', disponible: false }, tr, 'en-US')).toBe('');
  });
  it('autre langue : heure locale de la langue', () => {
    const r = dateHeureCourtes(new Date(2026, 11, 13, 14, 32), 'en-US');
    expect(r.date).toContain('2026');
    expect(r.heure).toMatch(/2:32/);
  });
});
