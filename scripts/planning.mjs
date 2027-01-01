import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {DOMParser} from '@xmldom/xmldom'
const xml=readFileSync('data/merkez.osm','utf8')
if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('XML')
const doc=new DOMParser().parseFromString(xml,'application/xml')
const all=(e,k)=>Array.from(e.getElementsByTagName(k))
const nodes=new Map(all(doc,'node').map(e=>[e.getAttribute('id'),[+e.getAttribute('lat'),+e.getAttribute('lon')]]))
const built=new Set(JSON.parse(readFileSync('build/merkez.json')).features.filter(f=>f.type==='building').map(f=>f.id))
const out='docs/plan'
mkdirSync(out,{recursive:true})
const counts=Object.fromEntries([...("ABCD")].flatMap(a=>[1,2,3,4].map(b=>[a+b,[0,0,0,0,0,0]]))), rows=[],points=[],seen=new Set()
for(const kind of ['node','way','relation'])for(const e of all(doc,kind)){
 const key=kind+'/'+e.getAttribute('id'),t=Object.fromEntries(all(e,'tag').map(a=>[a.getAttribute('k'),a.getAttribute('v')]))
 const b=built.has(key),s=t.shop&&t.shop!=='no',food=['cafe','restaurant','fast_food','ice_cream'].includes(t.amenity)
 if(!b&&!s&&!food&&!t.entrance)continue
 let p=kind==='node'?nodes.get(e.getAttribute('id')):nodes.get(all(e,'nd')[0]?.getAttribute('ref'))
 const [lat,lon]=p||[]
 const zone=!p?'UN':lat<40.774||lat>40.78||lon<30.395||lon>30.403?'EXT':String.fromCharCode(65+Math.min(3,Math.floor((407800000-Math.round(lat*1e7))/15000)))+(1+Math.min(3,Math.floor((Math.round(lon*1e7)-303950000)/20000)))
 const c=counts[zone]??=[0,0,0,0,0,0]
 for(const [i,v] of [b,b&&t['building:levels'],b&&t.height,s,food,t.entrance].entries())if(v)c[i]++
 const id=key.replace('way/','W').replace('node/','N').replace('relation/','R')
 const link=p?'https://www.google.com/maps/search/?api=1&query='+lat+','+lon:''
 const label=[b?'yapı':'',s?'shop='+t.shop:'',food?t.amenity:'',t.entrance?'giriş':''].filter(Boolean).join(' + ')
 rows.push([id,zone,label,t.name,t['building:levels'],t.height,lat,lon,link,'https://www.openstreetmap.org/'+key])
 if(zone==='A3'&&p&&(s||food))points.push([id,t.name||label,link])
 if(seen.has(id))throw Error(id);seen.add(id)
}
const csv=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"'
writeFileSync(out+'/adaylar.csv','\ufeff'+[['kaynak_id','hücre','tür','osm_adı','kat_etiketi','yükseklik_etiketi','ankraj_enlem','ankraj_boylam','harita','osm'],...rows].map(r=>r.map(csv).join(';')).join('\n')+'\n')
let text='# Merkez tarama çizelgesi\n\n[Üretim planı](../PLAN.md) · [Aday listesi](adaylar.csv) · [© OpenStreetMap katkıcıları, ODbL](https://www.openstreetmap.org/copyright)\n\nA–D kuzeyden güneye, 1–4 batıdan doğuya. Kuzeybatı köşesi 40.780000, 30.395000. Her satır 0.0015° güneye, her sütun 0.002° doğuya ilerler. İç sınırlar güney veya doğu hücresine yazılır. Nesne tek hücrede sayılır. Ankraj, nokta kaydının kendisi veya çizimin ilk düğümüdür. Kapı, çekim noktası ya da bina merkezi kabul edilmez. EXT kesit dışında başlayan şekilleri, UN konumsuz kayıtları belirtir.\n\n| Hücre | Yapı | Kat verisi | Yükseklik | shop | Yeme içme | Giriş etiketi |\n|---|---:|---:|---:|---:|---:|---:|\n'
let total=[0,0,0,0,0,0]
for(const [k,v] of Object.entries(counts).sort()){
 text+='| '+k+' | '+v.join(' | ')+' |\n'
 total=total.map((n,i)=>n+v[i])
}
if(total[0]!==built.size)throw Error('Yapı sayısı uyuşmuyor')
text+='| Toplam | '+total.join(' | ')+' |\n\nSütunlar kesişebilir. Yeme içme yalnız cafe, restaurant, fast_food ve ice_cream etiketlerini kapsar. Aynı işyeri iki kayıtta görünebilir. Sıfır değer sahada yokluk kanıtı sayılmaz.\n\n## A3 ticari keşif listesi\n\nHücredeki kayıtların Bankalar Caddesi’ne baktığı henüz doğrulanmadı.\n\n'
for(const [id,name,link] of points)text+='- ['+id+' · '+name.replace(/[\[\]<>]/g,'')+']('+link+')\n'
writeFileSync(out+'/ENVANTER.md',text)
console.log(total,rows.length)
