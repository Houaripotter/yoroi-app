/**
 * Groupes, étape 3 (8 décembre 2026) : la logique pure des groupes (codes, liens, saisie, membres, erreurs).
 */
import {
  codeGroupeDepuisTexte, codeLisible, descriptionValide, doitNommerAvantDePartir, erreurGroupe, estCodeGroupe, estIdGroupe,
  estIndisponible, genreValide, joursRestants, lienGroupe, nomNet, nomValide, trierMembres,
  aDuNouveau, appDeConversation, preuvePhoto, publicationGroupeValide, PUBLICATIONS_PAR_JOUR, texteBadge, trierPastilles,
} from '@/lib/v2/social/groupesLogique';

describe('groupes : codes et liens', () => {
  it('fabrique le lien de chaque app', () => {
    expect(lienGroupe('yoroi', 'ABCD2345')).toBe('yoroi://groupe/ABCD2345');
    expect(lienGroupe('inro', 'ABCD2345')).toBe('inro://groupe/ABCD2345');
  });
  it('lit un code tapé, en minuscules, avec espace ou tiret', () => {
    expect(codeGroupeDepuisTexte('abcd 2345', 'yoroi')).toBe('ABCD2345');
    expect(codeGroupeDepuisTexte(' ABCD-2345 ', 'inro')).toBe('ABCD2345');
  });
  it('lit le lien de sa propre app, refuse celui de l’autre', () => {
    expect(codeGroupeDepuisTexte('yoroi://groupe/ABCD2345', 'yoroi')).toBe('ABCD2345');
    expect(codeGroupeDepuisTexte('inro://groupe/ABCD2345', 'inro')).toBe('ABCD2345');
    expect(codeGroupeDepuisTexte('inro://groupe/ABCD2345', 'yoroi')).toBeNull();
    expect(codeGroupeDepuisTexte('yoroi://ami/ABCD2345', 'yoroi')).toBeNull();
    expect(codeGroupeDepuisTexte('https://exemple.fr/groupe/ABCD2345', 'yoroi')).toBeNull();
  });
  it('refuse les caractères qui prêtent à confusion (0, O, 1, I) et les mauvaises longueurs', () => {
    expect(codeGroupeDepuisTexte('ABCD2340', 'yoroi')).toBeNull();
    expect(codeGroupeDepuisTexte('ABCDO345', 'yoroi')).toBeNull();
    expect(codeGroupeDepuisTexte('ABCD1345', 'yoroi')).toBeNull();
    expect(codeGroupeDepuisTexte('ABCI2345', 'yoroi')).toBeNull();
    expect(codeGroupeDepuisTexte('ABC2345', 'yoroi')).toBeNull();
    expect(codeGroupeDepuisTexte('', 'yoroi')).toBeNull();
    expect(codeGroupeDepuisTexte(null, 'yoroi')).toBeNull();
  });
  it('distingue un code d’un identifiant de groupe', () => {
    expect(estCodeGroupe('ABCD2345')).toBe(true);
    expect(estIdGroupe('ABCD2345')).toBe(false);
    expect(estIdGroupe('0b8f2c1e-1d2a-4c3b-9e8f-7a6b5c4d3e2f')).toBe(true);
    expect(estCodeGroupe('0b8f2c1e-1d2a-4c3b-9e8f-7a6b5c4d3e2f')).toBe(false);
  });
  it('affiche le code en deux blocs', () => {
    expect(codeLisible('ABCD2345')).toBe('ABCD 2345');
  });
});

describe('groupes : saisie', () => {
  it('nom de 2 à 40 caractères, espaces en trop retirés', () => {
    expect(nomNet('  Club   JJB  ')).toBe('Club JJB');
    expect(nomValide('A')).toBe(false);
    expect(nomValide('  A  ')).toBe(false);
    expect(nomValide('AB')).toBe(true);
    expect(nomValide('x'.repeat(40))).toBe(true);
    expect(nomValide('x'.repeat(41))).toBe(false);
  });
  it('description de 300 caractères au plus', () => {
    expect(descriptionValide('')).toBe(true);
    expect(descriptionValide('x'.repeat(300))).toBe(true);
    expect(descriptionValide('x'.repeat(301))).toBe(false);
  });
  it('les types de chaque app restent à part', () => {
    expect(genreValide('yoroi', 'club')).toBe(true);
    expect(genreValide('yoroi', 'promo')).toBe(false);
    expect(genreValide('inro', 'garde')).toBe(true);
    expect(genreValide('inro', 'salle')).toBe(false);
    expect(genreValide('inro', null)).toBe(false);
  });
});

describe('groupes : membres', () => {
  it('admins d’abord, puis par pseudo', () => {
    const t = trierMembres([
      { pseudo: 'zoe', role: 'membre' },
      { pseudo: 'Bob', role: 'admin' },
      { pseudo: 'alice', role: 'membre' },
      { pseudo: 'arthur', role: 'admin' },
    ]);
    expect(t.map((m) => m.pseudo)).toEqual(['arthur', 'Bob', 'alice', 'zoe']);
  });
  it('le dernier admin doit nommer quelqu’un avant de partir, sauf s’il est seul', () => {
    const moi = { role: 'admin', moi: true };
    expect(doitNommerAvantDePartir(moi, [moi, { role: 'membre' }])).toBe(true);
    expect(doitNommerAvantDePartir(moi, [moi, { role: 'admin' }, { role: 'membre' }])).toBe(false);
    expect(doitNommerAvantDePartir(moi, [moi])).toBe(false);
    expect(doitNommerAvantDePartir({ role: 'membre' }, [moi, { role: 'membre' }])).toBe(false);
  });
  it('compte les jours qui restent à un code', () => {
    const maintenant = new Date('2026-12-08T10:00:00Z');
    expect(joursRestants('2026-12-15T10:00:00Z', maintenant)).toBe(7);
    expect(joursRestants('2026-12-08T12:00:00Z', maintenant)).toBe(1);
    expect(joursRestants('2026-12-08T09:00:00Z', maintenant)).toBe(0);
    expect(joursRestants(null, maintenant)).toBe(0);
  });
});

describe('groupes : erreurs du serveur', () => {
  it('reconnaît un serveur sans les groupes (migration pas lancée)', () => {
    expect(estIndisponible({ code: 'PGRST202', message: 'Could not find the function public.mes_groupes(p_app) in the schema cache' })).toBe(true);
    expect(erreurGroupe({ code: 'PGRST202', message: 'x' })).toBe('indisponible');
    expect(erreurGroupe({ message: 'function public.mes_groupes(text) does not exist' })).toBe('indisponible');
  });
  it('garde le mot du serveur', () => {
    expect(erreurGroupe({ message: 'chat_requis' })).toBe('chat_requis');
    expect(erreurGroupe({ message: 'groupe_complet' })).toBe('groupe_complet');
    expect(erreurGroupe(new Error('nommer_admin'))).toBe('nommer_admin');
  });
  it('réseau ou inconnu sinon', () => {
    expect(erreurGroupe(new Error('Network request failed'))).toBe('reseau');
    expect(erreurGroupe({ message: 'quelque chose' })).toBe('inconnu');
  });
});

describe('groupes : discussion et fil (étapes 4 et 5)', () => {
  it('badge des non lus', () => {
    expect(texteBadge(0)).toBe('');
    expect(texteBadge(-2)).toBe('');
    expect(texteBadge(7)).toBe('7');
    expect(texteBadge(150)).toBe('99+');
  });
  it('une publication de groupe : texte, photo ou résumé, longueur de chaque app', () => {
    expect(publicationGroupeValide('yoroi', '   ', false)).toBe(false);
    expect(publicationGroupeValide('yoroi', '', true)).toBe(true);
    expect(publicationGroupeValide('yoroi', '', false, true)).toBe(true);
    expect(publicationGroupeValide('yoroi', 'x'.repeat(501), false)).toBe(false);
    expect(publicationGroupeValide('inro', 'x'.repeat(1000), false)).toBe(true);
    expect(publicationGroupeValide('inro', 'x'.repeat(1001), true)).toBe(false);
  });
  it('du nouveau : une publication des autres après mon dernier passage', () => {
    expect(aDuNouveau(null, null)).toBe(false);
    expect(aDuNouveau('2026-12-08T10:00:00Z', null)).toBe(true);
    expect(aDuNouveau('2026-12-08T10:00:00Z', '2026-12-08T11:00:00Z')).toBe(false);
    expect(aDuNouveau('2026-12-08T12:00:00Z', '2026-12-08T11:00:00Z')).toBe(true);
    expect(aDuNouveau('pas une date', null)).toBe(false);
  });
  it('les pastilles : du nouveau d’abord, puis le plus récent, puis le nom', () => {
    const l = trierPastilles(
      [
        { id: 'a', nom: 'Boxe', dernier: '2026-12-08T09:00:00Z' },
        { id: 'b', nom: 'Aikido', dernier: null },
        { id: 'c', nom: 'Judo', dernier: '2026-12-08T08:00:00Z' },
        { id: 'd', nom: 'Course', dernier: '2026-12-08T07:00:00Z' },
      ],
      { a: '2026-12-08T10:00:00Z' },
    );
    expect(l.map((g) => g.id)).toEqual(['c', 'd', 'a', 'b']);
    expect(l.map((g) => g.nouveau)).toEqual([true, true, false, false]);
  });
  it('le logo d’une conversation du Chat : l’app du groupe, ou rien', () => {
    const liens = [{ conversation_id: 'c1', app: 'yoroi' }, { conversation_id: 'c2', app: 'inro' }];
    expect(appDeConversation(liens, 'c1')).toBe('yoroi');
    expect(appDeConversation(liens, 'c2')).toBe('inro');
    expect(appDeConversation(liens, 'c3')).toBeNull();
  });
  it('la preuve d’une photo de groupe est son nom de fichier', () => {
    const g = '11111111-1111-1111-1111-111111111111';
    const p = '22222222-2222-2222-2222-222222222222';
    expect(preuvePhoto(`${g}/${p}.jpg`)).toBe(p);
    expect(preuvePhoto('pas/un/chemin.jpg')).toBeNull();
    expect(preuvePhoto(null)).toBeNull();
  });
  it('les nouveaux mots du serveur', () => {
    expect(erreurGroupe({ message: 'groupe_lie' })).toBe('groupe_lie');
    expect(erreurGroupe({ message: 'trop_de_publications' })).toBe('trop_de_publications');
    expect(erreurGroupe(new Error('moderation_requise'))).toBe('moderation_requise');
    expect(PUBLICATIONS_PAR_JOUR).toBe(30);
  });
});
