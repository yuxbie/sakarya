#!/bin/sh
# Eski atölye GLB'leri (build/models) ile yeni modelleri aynı kadraj, ışık ve çözünürlükte çeker.
# Kullanım (studio klasöründen): OLD=../build/models sh tools/compare.sh çıktı.jpg
set -e
npm run build >/dev/null
mkdir -p dist/old && cp "$OLD"/*.glb dist/old/
specs=""
for pair in halka:P01-01 yol:P01-02 blok:P01-03 agac:P01-04 aydinlatma:P01-05 izgara:P01-06 doseme:P01-07 baba:P01-08 saksi:P01-09 parmaklik:P01-10 durak:P01-11; do
  old=${pair%:*}; new=${pair#*:}
  specs="$specs old-$old:0.55:0.32:0.75 $new:0.55:0.32:0.75"
done
rm -rf /tmp/shots/cmp
W=640 H=480 node tools/qa.mjs /tmp/shots/cmp $specs
mkdir -p /tmp/shots/cmp2
i=10
for s in $specs; do f=$(echo $s | tr : _).jpg; cp /tmp/shots/cmp/$f /tmp/shots/cmp2/${i}_$f; i=$((i+1)); done
node tools/sheet.mjs /tmp/shots/cmp2 "$1" 4
