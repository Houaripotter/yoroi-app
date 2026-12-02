import re, os, json, sys
racine = sys.argv[1]
dict_ = {l: json.load(open(f'{racine}/lib/i18n/dict/{l}.json')) for l in ['en','de','nl','es','pt','it']}
LIT = r"""('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\$]|\\.)*`)"""
pats = [re.compile(r"\btraduire\(\s*" + LIT),
        re.compile(r"\btraduireSens\(\s*" + LIT + r"\s*,\s*" + LIT),
        re.compile(r"\btraduirePluriel\(\s*[^,]+,\s*[^,]+,\s*" + LIT + r"\s*,\s*" + LIT)]
def lit(s):
    s = s[1:-1]
    s = re.sub(r"\\u([0-9a-fA-F]{4})", lambda m: chr(int(m.group(1),16)), s)
    s = re.sub(r"\\(.)", lambda m: {'n':'\n','t':'\t'}.get(m.group(1), m.group(1)), s)
    return re.sub(r'\s+', ' ', s).strip()
manq = {}; total = set()
STUDIO = ('app/creator-mode', 'app/studio/', 'components/yoroi/v2/studio/', 'app/marketing-kit')
for d in ['app','components','lib','hooks','context','constants','data','utils']:
    for r, _, fs in os.walk(f'{racine}/{d}'):
        for f in fs:
            if not f.endswith(('.ts','.tsx')): continue
            p = os.path.join(r, f); rel = os.path.relpath(p, racine)
            if rel.startswith(STUDIO) or '__tests__' in rel: continue
            src = open(p, encoding='utf-8').read()
            for i, pat in enumerate(pats):
                for m in pat.finditer(src):
                    if i == 1: keys = [lit(m.group(2)) + '§' + lit(m.group(1))]
                    elif i == 2: keys = [lit(m.group(1)), lit(m.group(2))]
                    else: keys = [lit(m.group(1))]
                    for k in keys:
                        if not k: continue
                        if i == 1 and k in dict_['en']: total.add(k); continue
                        if i == 1: k = k.split('§')[0]
                        total.add(k)
                        absent = [l for l in dict_ if k not in dict_[l]]
                        if absent:
                            ligne = src[:m.start()].count('\n') + 1
                            manq.setdefault(k, {'absent': absent, 'ou': []})['ou'].append(f'{rel}:{ligne}')
print('clés littérales', len(total), 'manquantes', len(manq))
json.dump(manq, open('/tmp/manquantes.json','w'), ensure_ascii=False, indent=1)
for k, v in list(manq.items())[:400]:
    print(len(v['absent']), v['ou'][0], '|', k[:100])
