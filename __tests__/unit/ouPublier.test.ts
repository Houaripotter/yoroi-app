import { blocageDe, choixAGarder, choixDeDepart, lireChoixBrut, peutPublier, resumeJoint, resumeOu, toucherYoroi, visibiliteDe } from '@/lib/v2/partage/ouPublier';
import { serveurSansVisibilite } from '@/lib/v2/social/fil';

describe('Où publier ? (14 décembre 2026)', () => {
  it('lit un choix gardé, ou rien s’il est abîmé', () => {
    expect(lireChoixBrut('{"yoroi":true,"inro":false}')).toEqual({ yoroi: true, inro: false });
    expect(lireChoixBrut('{"yoroi":"oui"}')).toBeNull();
    expect(lireChoixBrut('pas du json')).toBeNull();
    expect(lireChoixBrut(null)).toBeNull();
    expect(lireChoixBrut('{"yoroi":true,"inro":false,"cible":"public"}')).toEqual({ yoroi: true, inro: false, cible: 'public' });
    expect(lireChoixBrut('{"yoroi":true,"inro":false,"cible":"tout"}')).toEqual({ yoroi: true, inro: false });
  });

  it('première fois : YOROI coché selon le compte, INRO non', () => {
    expect(choixDeDepart(null, true, true)).toEqual({ yoroi: 'amis', inro: false });
    expect(choixDeDepart(null, false, true)).toEqual({ yoroi: 'public', inro: false });
  });

  it('reprend le choix gardé ; un vieux choix sans cible suit le compte', () => {
    expect(choixDeDepart({ yoroi: true, inro: true }, true, true)).toEqual({ yoroi: 'amis', inro: true });
    expect(choixDeDepart({ yoroi: false, inro: true }, false, true)).toEqual({ yoroi: null, inro: true });
    expect(choixDeDepart({ yoroi: true, inro: false, cible: 'public' }, true, true)).toEqual({ yoroi: 'public', inro: false });
    expect(choixDeDepart({ yoroi: true, inro: false, cible: 'amis' }, false, true)).toEqual({ yoroi: 'amis', inro: false });
  });

  it('sans profil INRO, INRO n’est jamais coché et YOROI revient', () => {
    expect(choixDeDepart({ yoroi: false, inro: true }, true, false)).toEqual({ yoroi: 'amis', inro: false });
  });

  it('les deux cases YOROI s’excluent, un second toucher décoche', () => {
    const a = toucherYoroi({ yoroi: 'amis', inro: false }, 'public');
    expect(a.yoroi).toBe('public');
    expect(toucherYoroi(a, 'public').yoroi).toBeNull();
  });

  it('Publier demande au moins un endroit', () => {
    expect(peutPublier({ yoroi: null, inro: false }, true)).toBe(false);
    expect(peutPublier({ yoroi: null, inro: true }, false)).toBe(false);
    expect(peutPublier({ yoroi: null, inro: true }, true)).toBe(true);
    expect(peutPublier({ yoroi: 'amis', inro: false }, false)).toBe(true);
  });

  it('la visibilité part avec la publication, le compte ne change plus', () => {
    expect(visibiliteDe({ yoroi: 'public', inro: false })).toBe('public');
    expect(visibiliteDe({ yoroi: 'amis', inro: true })).toBe('amis');
    expect(visibiliteDe({ yoroi: null, inro: true })).toBeNull();
    expect(resumeOu({ yoroi: 'public', inro: false }, false)).not.toHaveProperty('alerte');
  });

  it('reconnaît un vieux serveur sans visibilité par publication', () => {
    expect(serveurSansVisibilite({ code: 'PGRST202', message: 'Could not find the function public.create_post(...)' })).toBe(true);
    expect(serveurSansVisibilite({ message: 'Could not find the function public.create_post' })).toBe(true);
    expect(serveurSansVisibilite({ code: 'P0001', message: 'moderation_requise' })).toBe(false);
    expect(serveurSansVisibilite(null)).toBe(false);
  });

  it('le résumé nomme chaque endroit coché', () => {
    expect(resumeOu({ yoroi: 'amis', inro: true }, true).lignes).toHaveLength(2);
    expect(resumeOu({ yoroi: 'amis', inro: true }, false).lignes).toHaveLength(1);
    expect(resumeOu({ yoroi: null, inro: false }, true).lignes).toHaveLength(1);
  });

  it('garde les cases et « Mes amis » ou « Tout YOROI »', () => {
    expect(JSON.parse(choixAGarder({ yoroi: 'public', inro: true }))).toEqual({ yoroi: true, inro: true, cible: 'public' });
    expect(JSON.parse(choixAGarder({ yoroi: null, inro: true }, 'amis'))).toEqual({ yoroi: false, inro: true, cible: 'amis' });
    expect(JSON.parse(choixAGarder({ yoroi: null, inro: true }))).toEqual({ yoroi: false, inro: true });
  });

  it('Cacher mes charges retire tonnage et records du résumé joint', () => {
    const r = { sport: 'musculation', minutes: 60, tonnage_kg: 8000, records: 1, record: 'Squat, 120 kg' };
    expect(resumeJoint(r, true)).toEqual({ sport: 'musculation', minutes: 60 });
    expect(resumeJoint(r, false)).toEqual(r);
    expect(resumeJoint({ tonnage_kg: 10 }, true)).toBeNull();
    expect(resumeJoint(null, false)).toBeNull();
  });

  it('chaque blocage a un message et un bouton qui débloque', () => {
    const codes = ['non_connecte', 'profil_absent', 'pas_pret', 'regles', 'contenu_refuse', 'trop_frequent', 'reseau', 'filtre_indisponible', 'moderation_requise', 'carte_pas_prete', 'photo_trop_lourde', 'photo_absente', 'inro', 'inro_apres_yoroi', 'inconnu', undefined];
    for (const code of codes) {
      const b = blocageDe(code);
      expect(b.message.length).toBeGreaterThan(10);
      expect(['connecter', 'regles', 'reessayer', 'changer_texte', 'partager_ailleurs']).toContain(b.action);
    }
    expect(blocageDe('non_connecte').action).toBe('connecter');
    expect(blocageDe('regles').action).toBe('regles');
    expect(blocageDe('trop_frequent').action).toBe('partager_ailleurs');
    expect(blocageDe('contenu_refuse', true).action).toBe('changer_texte');
    expect(blocageDe('contenu_refuse', false).action).toBe('partager_ailleurs');
    expect(blocageDe('reseau').action).toBe('reessayer');
  });
});
