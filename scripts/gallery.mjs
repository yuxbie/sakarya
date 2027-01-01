import {readFileSync,writeFileSync} from 'node:fs'
import {catalog} from '../pack/library.js'
const report=JSON.parse(readFileSync('build/test.json')),base=JSON.parse(readFileSync('build/v2-baseline.json'))
const ids=Object.keys(catalog),num=n=>n.toLocaleString('tr-TR')
const levels=['','_LOD1','_LOD2']
const summary=[null,...levels].map(suffix=>{
 const rows=ids.map(k=>suffix===null?base[k]:report[k+suffix])
 return {level:suffix===null?'Önceki sürüm':suffix||'LOD0',triangles:rows.reduce((n,m)=>n+m.triangles,0),bytes:rows.reduce((n,m)=>n+m.bytes,0)}
})
const names=['Yakın','Orta','Uzak']
writeFileSync('build/performans.json',JSON.stringify(summary,null,2))
let html=`<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sakarya 03 · Model galerisi</title>
<style>body{background:#101d1e;color:#f1f4ea;font:15px/1.5 'Segoe UI',sans-serif;margin:4vw}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(460px,100%),1fr));gap:22px}section{overflow:hidden;background:#1a2c2d;border:1px solid #344748;border-radius:16px}img{display:block;width:100%}a{color:#c1ef9e;text-decoration:none}a:hover{text-decoration:underline}span{float:right}b{letter-spacing:3px;color:#aed897;font-size:12px}h1{font-weight:450;font-size:clamp(30px,4vw,65px);margin:7px 0}h2{font-weight:500;margin:4px 0}article{padding:17px 20px}.links{display:flex;gap:7px;margin:14px 0 4px}.links a{background:#253c3e;border-radius:9px;padding:8px;flex:1}small,p{color:#bccdcc}p{margin:5px 0 26px}</style>
<b>SAKARYA　 /　 03</b><h1>Model galerisi</h1><p>11 örnek model · 33 GLB dosyası · Ölçüler metre cinsinden. Her kartta üçgen sayısını ve dosya boyutunu karşılaştırabilirsin.</p><main>`
for(const id of ids){
 const d=catalog[id]
 html+='<section><a href="Sakarya.html#'+id+'"><img loading="lazy" src="onizleme/'+id+'.png" alt="'+d.title+'"></a><article><span><a href="Sakarya.html#'+id+'">Özelleştir ↗</a></span><h2>'+d.title+'</h2><small>'+Object.keys(d.params).length+' ayar + renkler</small><div class="links">'
 for(let i=0;i<3;i++){
 const key=id+levels[i],row=report[key]
 html+='<a href="models/'+key+'.glb" download>'+names[i]+' ↓<br><small>'+num(row.triangles)+' üçgen<br>'+num(Math.round(row.bytes/1000))+' kB</small></a>'
 }
 html+='</div></article></section>'
}
writeFileSync('build/Galeri.html',html+'</main></html>')

