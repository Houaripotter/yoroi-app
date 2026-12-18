/**
 * 15 décembre 2026 (Houari, à Basic-Fit : il cherche « diverging » et ne trouve rien, alors que la vidéo
 * « Lever Seated Row » est achetée). Les vidéos Gym visual déjà achetées sont reliées à l'exercice qui fait
 * exactement ce mouvement, ou à un exercice ajouté ; les noms anglais des plaques des machines se cherchent.
 */
jest.mock('expo-file-system', () => ({ Directory: class {}, File: class {}, Paths: {} }));
import { EXERCISE_LIBRARY } from '@/constants/exerciseLibrary';
import { idVideoExo } from '@/lib/v2/programmes/videosExo';
import { vignetteVideo } from '@/lib/v2/programmes/vignettesArt';
import { normName, strengthLibrary } from '@/lib/v2/seance/history';
import { chercherExos, construireCatalogue } from '@/lib/v2/seance/rechercheExo';
import { materielDe } from '@/lib/v2/seance/materielBiblio';
import { musclesDeExo } from '@/lib/v2/programmes/musclesExos';
import { FICHES_BIBLIO } from '@/lib/v2/programmes/fichesBiblio';
import { chercherMachines } from '@/lib/v2/seance/machines';

const catalogue = construireCatalogue(strengthLibrary(), new Map(), normName);

const AJOUTES: Record<string, string> = {
  'Pallof Press Isométrique': '1015012',
  'Pont Fessier Pieds sur Banc': '352312',
  'Floor Press Alterné (Haltères)': '298212',
  'Triple Broad Jump': '996712',
  'Écartés à la Poulie Mi-hauteur': '018812',
  'Extension Poignets (Élastique)': '099412',
  'Étirement Pectoral dans un Coin': '178112',
  'Curl Alterné (Élastique)': '096812',
  'Pushdown Triceps (Élastique)': '468812',
  'Kickback Fessier Debout (Élastique)': '679812',
  'Curl Biceps Un Bras (Sangles TRX)': '592712',
  'Développé Épaules Assis (Smith)': '076512',
  'Tractions à la Corde': '1171412',
  'Développé Alterné (Kettlebell)': '052012',
  'Z Press Un Bras (Haltère)': '1150512',
  'Développé Épaules Assis (Élastique)': '312212',
  'Foam Roller Pectoraux': '294812',
  'Foam Roller Grand Dorsal': '294912',
  'Foam Roller Extension Thoracique': '1196812',
  'Kick-back Poulie à Genoux': '808812',
  'Étirement Papillon Penché en Avant': '966412',
};

describe('vidéos déjà achetées', () => {
  it('chaque exercice ajouté est dans la bibliothèque avec sa vidéo, son image fixe, ses muscles et sa fiche', () => {
    for (const [nom, id] of Object.entries(AJOUTES)) {
      const e = EXERCISE_LIBRARY.find((x) => x.name === nom);
      expect({ nom, present: !!e }).toEqual({ nom, present: true });
      expect({ nom, id: idVideoExo(nom) }).toEqual({ nom, id });
      expect({ nom, vignette: !!vignetteVideo(id) }).toEqual({ nom, vignette: true });
      expect({ nom, muscles: !!musclesDeExo(nom) }).toEqual({ nom, muscles: true });
      expect({ nom, fiche: FICHES_BIBLIO[nom]?.consignes.length }).toEqual({ nom, fiche: 3 });
      if (e?.category !== 'stretching') expect({ nom, materiel: materielDe(nom).length > 0 }).toEqual({ nom, materiel: true });
    }
  });

  it('les exercices existants reliés à la vidéo exacte', () => {
    expect(idVideoExo('Flexions du Cou en Position Couchée')).toBe('1016612');
    expect(idVideoExo('Split Squat Bulgare (Haltère)')).toBe('229012');
    expect(idVideoExo('Tirage à Genoux (Élastique)')).toBe('090512');
    expect(idVideoExo('Pallof Press')).toBe('120212');
    expect(idVideoExo('Glute Bridge')).toBe('247112');
    expect(idVideoExo('Floor Press (Haltères)')).toBe('366812');
    expect(idVideoExo('Double Unders')).toBe('516812');
    expect(idVideoExo('Standing Broad Jump')).toBe('745612');
    expect(idVideoExo('Prone Y Raise')).toBe('635012');
  });

  it('les machines de salle ont leur vidéo', () => {
    expect(idVideoExo('Low Row Machine')).toBe('135012');
    expect(idVideoExo('Chest Press Convergent (Machine)')).toBe('057712');
    expect(idVideoExo('Développé Épaules (Machine à Disques)')).toBe('231812');
    expect(idVideoExo('Coup de Pied Arrière (Machine)')).toBe('1077712'); // 18 décembre 2026 : la vraie machine « rear kick » (lot 4)
    expect(idVideoExo('Écarté (Machine)')).toBe('103012');
    expect(idVideoExo('Curl Pupitre (Machine)')).toBe('057512');
  });
});

describe('noms des plaques des machines', () => {
  it('« diverging » et « diverging seated row » trouvent le rowing assis machine', () => {
    expect(chercherExos(catalogue, 'diverging').map((e) => e.name)).toContain('Tirage bas machine');
    expect(chercherExos(catalogue, 'diverging seated row')[0].name).toBe('Tirage bas machine');
    expect(chercherExos(catalogue, 'seated row machine').slice(0, 3).map((e) => e.name)).toContain('Tirage bas machine');
  });

  // « triceps press » : les développés triceps (JM Press, Tate Press) passent devant, la machine reste dans les 10 premiers
  it('les autres plaques mènent au bon exercice', () => {
    const cas: [string, string][] = [
      ['diverging lat pulldown', 'Tirage Vertical (Machine Convergente)'],
      ['converging chest press', 'Chest Press Convergent (Machine)'],
      ['converging shoulder press', 'Shoulder Press Machine'],
      ['prone leg curl', 'Leg Curl Couché'],
      ['seated leg curl', 'Leg Curl Assis'],
      ['hip abductor', 'Abducteurs Machine'],
      ['hip adductor', 'Adducteurs Machine'],
      ['rotary torso', 'Rotation Buste (Machine)'],
      ['back extension machine', 'Extension Dos (Machine)'],
      ['triceps press', 'Triceps Machine'],
    ];
    for (const [q, nom] of cas) {
      const noms = chercherExos(catalogue, q).slice(0, q === 'triceps press' ? 10 : 3).flatMap((e) => [e.name, e.autre ?? '']);
      expect({ q, trouve: noms.includes(nom) }).toEqual({ q, trouve: true });
    }
  });

  it('Trouve ta machine : les plaques anglaises', () => {
    expect(chercherMachines('diverging seated row')[0].id).toBe('rowing_machine');
    expect(chercherMachines('diverging lat pulldown')[0].id).toBe('tirage_convergent');
    expect(chercherMachines('converging chest press')[0].id).toBe('chest_press');
    expect(chercherMachines('converging shoulder press')[0].id).toBe('shoulder_press');
    expect(chercherMachines('prone leg curl')[0].id).toBe('leg_curl_allonge');
    expect(chercherMachines('rear delt pec fly').map((m) => m.id)).toEqual(expect.arrayContaining(['pec_deck', 'oiseau_machine']));
  });
});
