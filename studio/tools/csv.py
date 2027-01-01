# assetler.csv durumunu günceller: python3 csv.py <csv> <kimlik-öneki|kimlik> <durum> <çıktı> <kontrol>
import sys
path, prefix, status, out, check = sys.argv[1:6]
lines = open(path, encoding='utf-8-sig').read().split('\n')
n = 0
for i, l in enumerate(lines):
    c = l.split(';')
    if len(c) >= 7 and any(c[0] == p or (p.endswith('*') and c[0].startswith(p[:-1])) for p in prefix.split(',')):
        c[3], c[4], c[5], c[6] = status, c[4] or 'studio', out, check
        lines[i] = ';'.join(c); n += 1
open(path, 'w', encoding='utf-8').write('\n'.join(lines))
print(n, 'satır')
