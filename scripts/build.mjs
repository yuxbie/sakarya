import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {DOMParser} from '@xmldom/xmldom'
import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import validator from 'gltf-validator'
import {build} from 'esbuild'
import {catalog,create,palette,loadMaps} from '../pack/library.js'
import {readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {sheet} from './survey.mjs'
import {surfaces} from '../pack/surfaces.mjs'
mkdirSync('build/models',{recursive:true})
const raw=read('data/merkez.osm','utf8')
assert(!/<!DOCTYPE|<!ENTITY/i.test(raw))
const doc=new DOMParser().parseFromString(raw,'application/xml')
const list=(el,k)=>Array.from(el.getElementsByTagName(k))
const tags=e=>Object.fromEntries(list(e,'tag').map(t=>[t.getAttribute('k'),t.getAttribute('v')]))
const origin=[40.777,30.399],rad=Math.PI/180
function ecef(lat,lon){
 let p=lat*rad,l=lon*rad,e=0.006694379990141316,N=6378137/Math.sqrt(1-e*Math.sin(p)**2)
 return [N*Math.cos(p)*Math.cos(l),N*Math.cos(p)*Math.sin(l),N*(1-e)*Math.sin(p)]
}
const base=ecef(...origin),p=origin[0]*rad,l=origin[1]*rad
function project(lat,lon){
 const [x,y,z]=ecef(lat,lon).map((v,i)=>v-base[i])
 return [-x*Math.sin(l)+y*Math.cos(l),x*Math.sin(p)*Math.cos(l)+y*Math.sin(p)*Math.sin(l)-z*Math.cos(p)]
}
const nodes=new Map(),features=[],excluded=[]
for(const n of list(doc,'node')){
 let id=n.getAttribute('id'),ll=[+n.getAttribute('lat'),+n.getAttribute('lon')],pt=project(...ll)
 nodes.set(id,{ll,pt})
 if(tags(n).natural==='tree')features.push({id:'node/'+id,type:'tree',pts:[pt],ll})
}
const relations=list(doc,'relation').filter(e=>tags(e).type==='multipolygon')
const members=new Set(relations.flatMap(e=>list(e,'member').filter(m=>m.getAttribute('type')==='way').map(m=>m.getAttribute('ref'))))
for(const w of list(doc,'way')){
 const t=tags(w),id=w.getAttribute('id'),refs=list(w,'nd').map(n=>n.getAttribute('ref'))
 const type=t.building&&t.building!=='no'?'building':t.highway?(t.area==='yes'?'area':'road'):null
 if(!type)continue
 if(members.has(id)||refs.length<2||refs.some(r=>!nodes.has(r))||(type!=='road'&&(refs[0]!==refs.at(-1)||refs.length<4))){excluded.push(id);continue}
 let pts=refs.map(r=>nodes.get(r).pt)
 features.push({id:'way/'+id,type,pts,ll:nodes.get(refs[0]).ll,name:t.name,kind:t.building||t.highway,levels:t['building:levels'],height:t.height,width:t.width,version:w.getAttribute('version')})
}
let orhan=JSON.parse(read('data/orhan.json'))
assert(features.some(f=>f.id===orhan.osm))
sheet(features.find(f=>f.id===orhan.osm))
const counts=Object.fromEntries(['building','road','area','tree'].map(k=>[k,features.filter(f=>f.type===k).length]))
const data={origin,axes:'X east, Z south, metres. No elevation.',source:'© OpenStreetMap contributors • https://www.openstreetmap.org/copyright • ODbL 1.0',sha256:createHash('sha256').update(raw).digest('hex'),counts,excluded,features}
console.log(counts,'Excluded ways',excluded.length,'Levels',features.filter(f=>f.levels).length)
write('build/merkez.json',JSON.stringify(data))
globalThis.FileReader=class{async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}}
const report={}
function textures(path,include=()=>true,prefix=''){
 return Object.fromEntries(readdirSync(path).filter(f=>f.endsWith('.jpg')&&include(f)).map(f=>[prefix+f.slice(0,-4),read(path+'/'+f).toString('base64')]))
}
const images={
 ...textures('pack/textures',f=>!/^metal_plate|^rough_wood/.test(f)),
 ...textures('pack/detail',f=>!f.startsWith('concrete_pavement')),
 ...textures('pack/mips/1024'),...surfaces()
}
for(const [level,res] of [[1,512],[2,256]]){
 Object.assign(images,textures('pack/mips/'+res,f=>!f.startsWith('concrete_pavement'),level+'_'))
 for(const [key,value] of Object.entries(surfaces(level===1?256:128)))if(level===1||key.endsWith('Diffuse'))images[level+'_'+key]=value
}
// Pass the already encoded, unflipped JPEG bytes straight to the exporter.
globalThis.HTMLImageElement=class {width=1024;height=1024;constructor(src){this.bytes=Buffer.from(src,'base64');this.mime=src.startsWith('iVBOR')?'image/png':'image/jpeg';if(this.mime==='image/png')this.width=this.height=this.bytes.readUInt32BE(16)}}
globalThis.OffscreenCanvas=class {
 getContext(){return {drawImage:img=>{this.image=img}}}
 async convertToBlob({type}){assert.equal(type,this.image.mime);return new Blob([this.image.bytes],{type})}
}
await loadMaps(images,src=>new HTMLImageElement(src))
async function save(id,model){
 const bytes=new Uint8Array(await new GLTFExporter().parseAsync(model,{binary:true}))
 const {issues}=await validator.validateBytes(bytes)
 const meta=JSON.parse(Buffer.from(bytes.subarray(20,20+new DataView(bytes.buffer).getUint32(12,true))).toString())
 if(id!=='merkez-plan')assert(meta.images?.length>=1&&meta.images.every(i=>i.bufferView!==undefined))
 report[id]={errors:issues.numErrors,warnings:issues.numWarnings,bytes:bytes.length,maps:meta.images?.length||0,triangles:model.children.reduce((n,m)=>n+(m.geometry.index?.count||0)/3,0)}
 if(issues.numErrors)console.log(issues.messages.slice(-4))
 assert.equal(issues.numErrors,0,JSON.stringify(issues.messages.slice(0,2)))
 write('build/models/'+id+'.glb',bytes)
}
if(!process.argv.includes('--viewer')){
for(const [id,d] of Object.entries(catalog)){
 for(const index of [1,2]){
 let m=create(id,Object.fromEntries(Object.entries(d.params).map(([k,v])=>[k,v[index]])))
 const size=new T.Box3().setFromObject(m).getSize(new T.Vector3())
 assert(size.toArray().every(v=>Number.isFinite(v)&&v>0))
 }
 for(let level=0;level<3;level++){
 const name=id+(level?'_LOD'+level:'')
 const model=create(id,{},...palette[id],level)
 await save(name,model)
 if(level)assert(report[name].triangles<=report[id].triangles)
 }
}
const map=new T.Group()
map.name='Adapazari_OSM_XZ';map.userData={origin,source:data.source,elevationKnown:false}
for(const [type,color] of Object.entries({building:0x419995,area:0x888888,road:0xde9048,tree:0x398b44})){
 const verts=[]
 for(const f of features.filter(f=>f.type===type)){
 if(type==='tree')verts.push(new T.Vector3(f.pts[0][0],0,f.pts[0][1]))
 else for(let j=1;j<f.pts.length;j++)for(let [x,z] of f.pts.slice(j-1,j+1))verts.push(new T.Vector3(x,0,z))
 }
 if(!verts.length)continue
 let geo=new T.BufferGeometry().setFromPoints(verts)
 let obj=type==='tree'?new T.Points(geo,new T.PointsMaterial({color})):new T.LineSegments(geo,new T.LineBasicMaterial({color}))
 obj.name=type;map.add(obj)
}
await save('merkez-plan',map)
write('build/test.json',JSON.stringify(report,null,2));console.log(report)
}
const js=(await build({entryPoints:['viewer.js'],bundle:true,write:false,minify:true,legalComments:'inline',define:{CITY:JSON.stringify(data)}})).outputFiles[0].text
const bundle='const PHOTOS='+JSON.stringify(images)+',SKY="'+read('pack/urban.hdr').toString('base64')+'";'+js
write('build/Atolye.html','<!doctype html><meta charset="utf-8"><title>Sakarya 3B Atölye</title><meta http-equiv="refresh" content="0; url=Sakarya.html#atolye"><a href="Sakarya.html#atolye">3B Atölyeyi aç</a>')
write('build/Sakarya.html',read('viewer.html','utf8').replace('/*APP*/',()=>bundle.replaceAll('</script','<\\/script')))

