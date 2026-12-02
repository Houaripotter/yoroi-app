#!/usr/bin/env python3
# Dictionnaires : retours du 22 novembre. Écrit avec le même format que langues.py.
import json, os, re, glob, importlib.util
os.chdir(os.path.expanduser('~/yoroi_i18n'))
spec = importlib.util.spec_from_file_location('L', 'scripts/i18n/langues.py'); L = importlib.util.module_from_spec(spec); spec.loader.exec_module(L)

LETTRES = {  # victoire, défaite, nul
 'en': 'WLD', 'de': 'SNU', 'nl': 'WVG', 'es': 'VDE', 'pt': 'VDE', 'it': 'VSP', 'tr': 'GMB',
 'ja': '勝負分', 'ko': '승패무', 'zh': '胜负平', 'th': 'ชพส', 'id': 'MKS', 'ms': 'MKS',
 'sv': 'VFO', 'da': 'SNU', 'nb': 'STU', 'fi': 'VHT', 'vi': 'TBH', 'hi': 'जहड', 'el': 'ΝΗΙ',
 'hu': ['Gy', 'V', 'D'], 'pl': 'ZPR', 'ru': 'ВПН', 'uk': 'ВПН', 'ro': 'VÎE', 'cs': 'VPR', 'ar': 'فخت',
}
UNE = {
 'en': '{0} win', 'de': '{0} Sieg', 'nl': '{0} overwinning', 'es': '{0} victoria', 'pt': '{0} vitória', 'it': '{0} vittoria',
 'tr': '{0} galibiyet', 'ja': '{0}勝', 'ko': '{0}승', 'zh': '{0} 胜', 'th': 'ชนะ {0} ครั้ง', 'id': '{0} kemenangan',
 'ms': '{0} kemenangan', 'sv': '{0} vinst', 'da': '{0} sejr', 'nb': '{0} seier', 'fi': '{0} voitto', 'vi': '{0} chiến thắng',
 'hi': '{0} जीत', 'el': '{0} νίκη', 'hu': '{0} győzelem', 'pl': '{0} zwycięstwo', 'ru': '{0} победа', 'uk': '{0} перемога',
 'ro': '{0} victorie', 'cs': '{0} výhra', 'ar': '{0} فوز',
}
FORMES = {
 'pl': {'few': '{0} zwycięstwa', 'many': '{0} zwycięstw'},
 'ru': {'few': '{0} победы', 'many': '{0} побед'},
 'uk': {'few': '{0} перемоги', 'many': '{0} перемог'},
 'cs': {'few': '{0} výhry', 'many': '{0} výhry'},
 'ro': {'few': '{0} victorii'},
 'ar': {'zero': '{0} فوز', 'two': '{0} فوز', 'few': '{0} انتصارات', 'many': '{0} انتصارًا'},
}
# « Ton allure {0} » : {0} vaut « aujourd’hui », « ce jour » ou « le 19 nov. » ; la date doit venir après
ALLURE = {'en': 'Your pace {0}', 'id': 'Pace-mu {0}', 'tr': 'Tempon {0}', 'vi': 'Pace của bạn {0}',
          'th': 'เพซของคุณ {0}', 'hi': 'आपकी पेस {0}'}
# « {0} h {1} » : aussi court que le français, sinon la tuile du tatami coupe le chiffre
HM = {'en': '{0}h{1}', 'de': '{0}:{1} h', 'es': '{0} h {1}', 'it': '{0} h {1}', 'nl': '{0} u {1}', 'pt': '{0}h{1}'}

# catégories de la coupe de poids, enregistrées en français (« MMA Paille ») et traduites à l'affichage
src = open('lib/v2/nutrition/formulas.ts', encoding='utf-8').read()
a = src.index('export const WEIGHT_CATEGORIES'); b = src.index('};', a)
bloc = src[a:b]
cats = []
for m in re.finditer(r"(mma|jjb|boxe): \[(.*?)\]", bloc, re.S):
    pre = {'mma': 'MMA', 'jjb': 'JJB', 'boxe': 'Boxe'}[m.group(1)]
    for n in re.findall(r"name: '([^']+)', maxKg: [0-9.]+", m.group(2)):
        cats.append((pre, n))

rapport = {}
for l in L.langues_trad():
    d = L.lire_dict(l)
    av = len(d)
    let = LETTRES[l]
    for i, fr in enumerate('VDN'):
        d[f'{fr}§resultat'] = let[i]
    d['{0} victoire'] = UNE[l]
    for f, t in FORMES.get(l, {}).items():
        d[f'{{0}} victoires§{f}'] = t
    if l in ALLURE:
        d['Ton allure {0}'] = ALLURE[l]
    if l in HM:
        d['{0} h {1}'] = HM[l]
    manque = []
    for pre, n in cats:
        k = f'{pre} {n}'
        tp = d.get(pre, pre); tn = d.get(n)
        if tn is None:
            manque.append(n); tn = n  # noms portugais du JJB, gardés tels quels
        d[k] = f'{tp} {tn}'
    L.ecrire_dict(l, d)
    rapport[l] = (len(d) - av, sorted(set(manque)))
for l, (n, m) in rapport.items():
    print(l, '+', n, ('sans traduction : ' + ', '.join(m)) if m else '')
print(len(cats), 'catégories')
