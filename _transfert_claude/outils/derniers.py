#!/usr/bin/env python3
# Les 5 dernières phrases (7 novembre 2026, soir) : perf repris du dictionnaire, note et « en dessous » écrits à la main.
import json, os, sys
D = os.path.expanduser('~/mnt/yoroi_app/_transfert_claude/at5')
# (une note, des notes, en dessous)
T = {
 'en': ('{0} note', '{0} notes', 'below'),
 'de': ('{0} Notiz', '{0} Notizen', 'darunter'),
 'nl': ('{0} notitie', '{0} notities', 'eronder'),
 'es': ('{0} nota', '{0} notas', 'por debajo'),
 'pt': ('{0} anotação', '{0} anotações', 'abaixo'),
 'it': ('{0} nota', '{0} note', 'sotto'),
 'tr': ('{0} not', '{0} not', 'altında'),
 'ja': ('メモ{0}件', 'メモ{0}件', '下回る'),
 'ko': ('메모 {0}개', '메모 {0}개', '아래'),
 'zh': ('{0} 条笔记', '{0} 条笔记', '低于'),
 'th': ('โน้ต {0} รายการ', 'โน้ต {0} รายการ', 'ต่ำกว่า'),
 'id': ('{0} catatan', '{0} catatan', 'di bawah'),
 'sv': ('{0} anteckning', '{0} anteckningar', 'under'),
 'da': ('{0} note', '{0} noter', 'under'),
 'nb': ('{0} notat', '{0} notater', 'under'),
 'fi': ('{0} muistiinpano', '{0} muistiinpanoa', 'alle'),
 'vi': ('{0} ghi chú', '{0} ghi chú', 'dưới'),
 'ms': ('{0} catatan', '{0} catatan', 'di bawah'),
 'hi': ('{0} नोट', '{0} नोट', 'नीचे'),
 'el': ('{0} σημείωση', '{0} σημειώσεις', 'κάτω'),
 'hu': ('{0} jegyzet', '{0} jegyzet', 'alatta'),
 'pl': ('{0} notatka', '{0} notatek', 'poniżej'),
 'ru': ('{0} заметка', '{0} заметок', 'ниже'),
 'uk': ('{0} нотатка', '{0} нотаток', 'нижче'),
 'ro': ('{0} notiță', '{0} de notițe', 'sub'),
 'cs': ('{0} poznámka', '{0} poznámek', 'pod'),
 'ar': ('{0} ملاحظة', '{0} ملاحظات', 'أقل'),
}
FORMES = {
 'pl': {'few': '{0} notatki', 'many': '{0} notatek'},
 'ru': {'few': '{0} заметки', 'many': '{0} заметок'},
 'uk': {'few': '{0} нотатки', 'many': '{0} нотаток'},
 'cs': {'few': '{0} poznámky', 'many': '{0} poznámky'},
 'ro': {'few': '{0} notițe'},
 'ar': {'zero': '{0} ملاحظة', 'two': '{0} ملاحظتان', 'few': '{0} ملاحظات', 'many': '{0} ملاحظة'},
}
dicos = os.path.expanduser('~/yoroi_i18n/lib/i18n/dict')
for l, (un, plus, dessous) in T.items():
    p = f'{D}/{l}-a-traduire.json'
    data = json.load(open(p))
    d = json.load(open(f'{dicos}/{l}.json'))
    sep = '، ' if l == 'ar' else ', '
    for e in data['entrees']:
        fr = e['fr']; base = fr.split('§')[0]; forme = e.get('pluriel')
        if fr == 'en dessous':
            e['trad'] = dessous
        elif base in (', {0} perf', ', {0} perfs'):
            cle = base[2:] + (f'§{forme}' if forme else '')
            e['trad'] = sep + d[cle]
        elif base == ', {0} note':
            e['trad'] = sep + un
        elif base == ', {0} notes':
            e['trad'] = sep + (FORMES[l][forme] if forme else plus)
    manque = [e['fr'] for e in data['entrees'] if 'trad' not in e]
    if manque:
        print(l, 'manque', manque); sys.exit(1)
    json.dump(data, open(p, 'w'), ensure_ascii=False, indent=1)
print('ok')
