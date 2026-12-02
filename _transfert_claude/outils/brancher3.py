#!/usr/bin/env python3
# Retours de Houari du 22 novembre : sparring, poids, coupe de poids. Plus petit changement possible.
import re, sys, os
E = []
def r(f, a, b, n=1): E.append((f, a, b, n))
C = 'components/yoroi/v2/'
# lettres V / D / N des pastilles : une clé par sens, pour ne pas toucher d'autres « V » ou « D »
r(C+'combat/ui.tsx', "const letter = result === 'win' ? 'V' : result === 'loss' ? 'D' : result === 'draw' ? 'N' : '?';",
  "const letter = result === 'win' ? traduireSens('resultat', 'V') : result === 'loss' ? traduireSens('resultat', 'D') : result === 'draw' ? traduireSens('resultat', 'N') : '?';")
r(C+'combat/ui.tsx', "{ n: wins, l: 'V', c: V },", "{ n: wins, l: traduireSens('resultat', 'V'), c: V },")
r(C+'combat/ui.tsx', "{ n: losses, l: 'D', c: D },", "{ n: losses, l: traduireSens('resultat', 'D'), c: D },")
r(C+'combat/ui.tsx', "items.push({ n: draws, l: 'N', c: N });", "items.push({ n: draws, l: traduireSens('resultat', 'N'), c: N });")
# nom du sport traduit (« Jiu jitsu brésilien »)
r(C+'combat/ui.tsx', "  for (const k of keys) if (getSportById(k)) return getSportName(k);\n  return sansTiret(t);",
  "  for (const k of keys) if (getSportById(k)) return traduire(getSportName(k));\n  return traduire(sansTiret(t));")
# « victoires », « nuls », « rounds » écrits en dur
r('app/sparring-ranking.tsx', "{sort === 'rounds' ? 'rounds' : sort === 'progression' ? traduire('récent') : 'victoires'}",
  "{sort === 'rounds' ? traduire('rounds') : sort === 'progression' ? traduire('récent') : traduire('victoires')}")
r('app/sparring-partners.tsx', "                        victoires\n", "                        {traduire('victoires')}\n")
r(C+'combat/partner/Briefing.tsx', "                    victoires\n", "                    {traduire('victoires')}\n")
r(C+'combat/partner/Briefing.tsx', "{ v: ins.wins, l: 'victoires', c: V },", "{ v: ins.wins, l: traduire('victoires'), c: V },")
r(C+'combat/partner/Briefing.tsx', "{ v: ins.draws, l: 'nuls', c: N },", "{ v: ins.draws, l: traduire('nuls'), c: N },")
r(C+'combat/partner/Briefing.tsx', "{ v: ins.total, l: 'rounds', c: P.ink },", "{ v: ins.total, l: traduire('rounds'), c: P.ink },")
r(C+'combat/partner/MediaAudio.tsx', "{ v: String(wins), l: 'victoires', c: V },", "{ v: String(wins), l: traduire('victoires'), c: V },")
r(C+'combat/partner/MediaAudio.tsx', "{ v: String(total), l: 'rounds', c: P.ink },", "{ v: String(total), l: traduire('rounds'), c: P.ink },")
r('app/competition-detail.tsx', "{ n: wins, l: 'victoires', c: P.accent },", "{ n: wins, l: traduire('victoires'), c: P.accent },")
r('app/competition-detail.tsx', "{ n: draws, l: 'nuls', c: P.goldDark },", "{ n: draws, l: traduire('nuls'), c: P.goldDark },")
r('app/combat-achievements.tsx', "{ v: stats.totalRounds, l: 'rounds' },", "{ v: stats.totalRounds, l: traduire('rounds') },")
r('app/workout-detail.tsx', "u: '', l: 'rounds' });", "u: '', l: traduire('rounds') });")
r('app/(tabs)/seances.tsx', "facts.push({ label: 'rounds', value: String(f.rounds) });", "facts.push({ label: traduire('rounds'), value: String(f.rounds) });")
r(C+'carnet/tabs/CompetitionsView.tsx', "{ value: String(st.wins), label: 'victoires', color: P.mossText },", "{ value: String(st.wins), label: traduire('victoires'), color: P.mossText },")
r(C+'carnet/tabs/SparringParts.tsx', "{ v: String(partner.totalRounds), l: 'rounds', c: P.ink },", "{ v: String(partner.totalRounds), l: traduire('rounds'), c: P.ink },")
r(C+'carnet/tabs/SparringParts.tsx', "{ v: String(partner.wins), l: 'victoires', c: P.mossText },", "{ v: String(partner.wins), l: traduire('victoires'), c: P.mossText },")
r(C+'carnet/tabs/SoumissionsView.tsx', "{ value: String(st.rounds), label: 'rounds' },", "{ value: String(st.rounds), label: traduire('rounds') },")
r(C+'carnet/tabs/SparringView.tsx', "{ value: String(totals.rounds), label: 'rounds' },", "{ value: String(totals.rounds), label: traduire('rounds') },")
r(C+'seances/WeekHero.tsx', "return { label: 'rounds', value: String(cur.rounds),", "return { label: traduire('rounds'), value: String(cur.rounds),")
# courbe du poids : « le » collé en dur devant la date
r(C+'charts/CourbePoids.tsx', "torii ? ` le ${jourCourt(torii)}` : ''", "torii ? ` ${traduire('le {0}', jourCourt(torii))}` : ''")
# coupe de poids : noms des catégories
r(C+'nutrition/WeightCutHub.tsx', "label={`${c.name} ${fmt(c.maxKg)}`}", "label={`${traduire(c.name)} ${fmt(c.maxKg)}`}")
r(C+'nutrition/WeightCutHub.tsx', "{traduire(\"{0} sans limite\", c.name)}", "{traduire(\"{0} sans limite\", traduire(c.name))}")


def assurer_import(src, noms):
    m = re.search(r"import \{([^}]*)\} from '@/lib/i18n/tr';", src)
    if m:
        dedans = [x.strip() for x in m.group(1).split(',') if x.strip()]
        manque = [n for n in noms if n not in dedans]
        if not manque:
            return src
        return src.replace(m.group(0), "import { " + ', '.join(dedans + manque) + " } from '@/lib/i18n/tr';", 1)
    imp = "import { " + ', '.join(noms) + " } from '@/lib/i18n/tr';"
    ms = list(re.finditer(r"^import\s[\s\S]*?from\s+['\"][^'\"]+['\"];?[ \t]*$", src, re.M))
    if ms:
        p = ms[-1].end()
        return src[:p] + '\n' + imp + src[p:]
    return imp + '\n' + src

par = {}
for f, a, b, n in E:
    par.setdefault(f, []).append((a, b, n))
err = []; out = {}
for f, eds in par.items():
    s = open(f, encoding='utf-8').read()
    for a, b, n in eds:
        if s.count(a) != n:
            err.append(f'{f} : {s.count(a)} au lieu de {n} : {a[:70]}'); continue
        s = s.replace(a, b)
    noms = [x for x in ('traduire', 'traduirePluriel', 'traduireSens') if re.search(r'\b' + x + r'\(', s)]
    out[f] = assurer_import(s, noms)
if err:
    print('\n'.join(err)); sys.exit(1)
if '--ecrire' in sys.argv:
    for f, s in out.items():
        open(f, 'w', encoding='utf-8').write(s)
print(f'{len(E)} remplacements, {len(out)} fichiers', 'écrits' if '--ecrire' in sys.argv else '(simulation)')
