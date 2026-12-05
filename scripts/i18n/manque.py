#!/usr/bin/env python3
"""npm run manque : liste les textes affichés qui ne sont pas traduits, par fichier et par langue.
Sans IA. Écrit manque.md à la racine (total en haut). Réutilise la détection de langues.py."""
import os, sys, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import langues

# phrases_du_code est lent : on le calcule une seule fois pour toutes les langues
_orig = langues.phrases_du_code
_cache = {}
def _une_fois(ref):
    if 'v' not in _cache:
        _cache['v'] = _orig(ref)
    return _cache['v']
langues.phrases_du_code = _une_fois

SANS_FICHIER = '(sans fichier : réglages natifs, montre, widgets, autres dictionnaires)'
ordre = ['en'] + [l for l in langues.langues_trad() if l != 'en']
par_langue = {}
par_fichier = collections.defaultdict(lambda: collections.defaultdict(list))  # fichier -> phrase -> [langues]
total = 0
for l in ordre:
    x = langues.a_traduire(l)
    par_langue[l] = len(x)
    total += len(x)
    for e in x:
        ou = e.get('ou') or ''
        fichier = ou.rsplit(':', 1)[0] if ou else SANS_FICHIER
        ligne = ou.rsplit(':', 1)[1] if ':' in ou else ''
        cle = (e.get('fr') or e.get('type') or '?', ligne)
        par_fichier[fichier][cle].append(l)

L = []
L.append('# Textes non traduits\n')
L.append(f'TOTAL : {total} traductions manquantes ({len(par_langue)} langues, {len(par_fichier)} fichiers).\n')
L.append('Si une phrase manque, l\'app affiche le français. Langue de secours des langues hors liste : l\'anglais.\n')
L.append('## Par langue\n')
for l in ordre:
    L.append(f'- {l} : {par_langue[l]}')
L.append('\n## Par fichier\n')
def poids(f):
    return -sum(len(v) for v in par_fichier[f].values())
for f in sorted(par_fichier, key=poids):
    phrases = par_fichier[f]
    n = sum(len(v) for v in phrases.values())
    L.append(f'\n### {f} ({n})\n')
    for (fr, ligne), langs in phrases.items():
        qui = 'toutes les langues' if len(langs) == len(ordre) else ', '.join(langs)
        txt = fr.replace('\n', ' ')
        L.append(f'- {"l." + ligne + " " if ligne else ""}{txt}  [{qui}]')
open('manque.md', 'w', encoding='utf-8').write('\n'.join(L) + '\n')
print(f'TOTAL manquant : {total}')
for l in ordre:
    if par_langue[l]:
        print(f'  {l} : {par_langue[l]}')
print('Rapport : manque.md')
