/**
 * 6 décembre 2026 : metro.config.js remplace lucide-react-native par lib/lucide-optimized.js (seulement les icônes
 * listées). Une icône importée mais absente de ce fichier vaut undefined dans l'app et fait planter l'écran
 * (« Element type is invalid », onglet Amis le 6 décembre). Ce test lit tout le code et vérifie chaque import.
 */
import * as fs from 'fs';
import * as path from 'path';

const RACINE = path.resolve(__dirname, '../..');
const IGNORER = ['node_modules', '.git', 'ios', 'android', '__tests__', '_archive', '_to_delete', '_transfert_claude', 'a-traduire', 'supabase', 'scripts'];
const TYPES = new Set(['LucideIcon', 'LucideProps', 'Icon', 'IconNode']);

function fichiers(dir: string, acc: string[] = []): string[] {
  for (const nom of fs.readdirSync(dir)) {
    if (IGNORER.some((x) => nom === x || nom.startsWith(x))) continue;
    const p = path.join(dir, nom);
    const st = fs.statSync(p);
    if (st.isDirectory()) fichiers(p, acc);
    else if (/\.(ts|tsx)$/.test(nom) && !/\.d\.ts$/.test(nom)) acc.push(p);
  }
  return acc;
}

describe('icônes Lucide du barrel optimisé', () => {
  it('chaque icône importée existe dans lib/lucide-optimized.js', () => {
    const barrel = fs.readFileSync(path.join(RACINE, 'lib/lucide-optimized.js'), 'utf8');
    const exportees = new Set(Array.from(barrel.matchAll(/exports\.(\w+)\s*=/g)).map((m) => m[1]));
    const manquantes: string[] = [];
    for (const f of fichiers(RACINE)) {
      const s = fs.readFileSync(f, 'utf8');
      for (const m of s.matchAll(/import\s*(type\s*)?\{([^}]*)\}\s*from\s*'lucide-react-native'/g)) {
        if (m[1]) continue;
        for (const brut of m[2].split(',')) {
          const it = brut.trim();
          if (!it || it.startsWith('type ')) continue;
          const nom = it.split(/\s+as\s+/)[0].trim();
          if (!TYPES.has(nom) && !exportees.has(nom)) manquantes.push(`${nom} (${path.relative(RACINE, f)})`);
        }
      }
    }
    expect(manquantes).toEqual([]);
  });
});
