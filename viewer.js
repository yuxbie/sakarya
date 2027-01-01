import {presets} from './pack/presets.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {catalog,create,palette,loadMaps,maps,surfaceParams} from './pack/library.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import record from './data/orhan.json'
const $=id=>document.getElementById(id),map=$('map'),stage=$('stage'),data=CITY
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const colors={area:['Yaya / yol alanı','#c8c6b4'],road:['Eksen','#b28b59'],building:['Yapı','#547875'],tree:['Ağaç','#6c993f']}
let target,selected,drag,panX=0,panZ=0,span=720
for(let [k,[name,color]] of Object.entries(colors)){
 const layer=document.createElementNS(map.namespaceURI,'g');map.append(layer)
 let label=document.createElement('label')
 label.innerHTML='<input type="checkbox" checked><i style="background:'+color+'"></i>'+name
 label.firstChild.onchange=e=>layer.style.display=e.target.checked?'':'none'
 $('keys').append(label)
 for(let f of data.features.filter(f=>f.type===k)){
 let el=document.createElementNS(map.namespaceURI,k==='tree'?'circle':'path')
 if(k==='tree'){el.setAttribute('cx',f.pts[0][0]);el.setAttribute('cy',f.pts[0][1]);el.setAttribute('r',1.7)}
 else el.setAttribute('d','M'+f.pts.join(' L'))
 el.setAttribute('class',k);el.setAttribute('fill',k==='road'?'none':color)
 el.setAttribute('stroke',k==='road'?color:'#f6f7ef');el.setAttribute('stroke-width',k==='road'?1.9:.5)
 el.item=f;layer.append(el);if(f.id===record.osm)target=el
 }
}
$('stats').textContent=Object.keys(colors).map(k=>data.counts[k]+' '+colors[k][0].toLocaleLowerCase('tr')).join('  ·  ')
function choose(el){
 selected?.classList.remove('chosen');selected=el;el.classList.add('chosen')
 const f=el.item,special=el===target
 let ll=special?'40.779029,30.400428':f.ll.join(',')
 $('detail').innerHTML='<div class="tag">'+f.id.toUpperCase()+'</div><h2>'+esc(f.name||colors[f.type][0])+'</h2><small>'+esc(f.kind||'tree')+' · OSM kaydı</small><p>'+(f.type==='building'?'Kat etiketi   '+esc(f.levels||'yok')+'<br>Yükseklik   '+esc(f.height||'bilinmiyor'):f.type==='road'?'En etiketi   '+esc(f.width||'yok'):'Saha kontrolü bekliyor')+'</p><a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query='+ll+'">'+(special?'Cami merkezi':'İlk nokta')+' ↗</a>　<a target="_blank" rel="noopener" href="https://www.openstreetmap.org/'+f.id+'">OSM ↗</a>'+(special?'<hr><strong>'+record.status+'</strong><ul>'+record.needs.map(n=>'<li>'+n+'</li>').join('')+'</ul><details><summary>Haziran 2018 · 5 ekran görüntüsü</summary><p>'+record.references[0].notes.join('<br>')+'</p></details>'+record.references.slice(1).map(r=>'<details><summary>'+r.source+'</summary><p>'+(r.date||'')+' '+r.note+'</p><a target="_blank" rel="noopener" href="'+r.url+'">Kaynak ↗</a></details>').join(''):'<hr><p>Çizgiler ve simgeler konumu belirtir. Saha ölçüsü veya gerçek nesne genişliği göstermez.</p>')
}
function view(){
 let scale=span/Math.min(stage.clientWidth,stage.clientHeight),w=stage.clientWidth*scale,h=stage.clientHeight*scale
 map.setAttribute('viewBox',[panX-w/2,panZ-h/2,w,h].join(' '))
 $('foot').textContent='Sürükle · Nesne seç · Görünüm '+Math.round(w)+' × '+Math.round(h)+' m'
}
function zoom(mult,x=0,y=0){
 let next=T.MathUtils.clamp(span*mult,35,1600),d=(span-next)/Math.min(stage.clientWidth,stage.clientHeight)
 panX+=x*d;panZ+=y*d;span=next;view()
}
map.onwheel=e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.001),e.offsetX-stage.clientWidth/2,e.offsetY-stage.clientHeight/2)}
map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,panX,panZ,e.target]}
map.onpointermove=e=>{if(!drag)return;let s=span/Math.min(stage.clientWidth,stage.clientHeight);panX=drag[2]+(drag[0]-e.clientX)*s;panZ=drag[3]+(drag[1]-e.clientY)*s;view()}
map.onpointerup=e=>{if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<5&&drag[4].item)choose(drag[4]);drag=null}
map.onpointercancel=()=>drag=null
$('focus').onclick=()=>{let b=target.getBBox();panX=b.x+b.width/2;panZ=b.y+b.height/2;span=135;target.parentNode.style.display='';$('keys').children[2].firstChild.checked=true;choose(target);view()}
$('home').onclick=()=>{panX=panZ=0;span=720;view()}
$('plus').onclick=()=>zoom(.72);$('minus').onclick=()=>zoom(1.4)
choose(target);view()
const asset=$('asset'),scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.01,500)
let renderer,controls,model,values={},overrides={},sun,floor,ready,hemi,env,ground,studio
let radius=1,origin=new T.Vector3(),level=0,timer,autoTimer,framing=false,wire=false
const labels={wood:'Ahşap',stone:'Beton',iron:'Döküm',steel:'Çelik',road:'Asfalt',rock:'Granit',wall:'Sıva',bark:'Kabuk',soil:'Toprak',paint:'Boya',leaf:'Yaprak',glass:'Cam',light:'Lamba',rubber:'Fitil'}
const lightValues={'Güneş yönü':-43,'Güneş açısı':39,'Pozlama':1,'Gölge çözünürlüğü':2048}
const history=new Map()

function decode(src){const img=new Image();img.src='data:image/'+(src.startsWith('iVBOR')?'png':'jpeg')+';base64,'+src;return img}
const dependencies={
 halka:['fine_grained_wood','patina'],yol:['asphalt_02','brushed_concrete','granite_tile','white_plaster_02','patina'],
 blok:['fine_grained_wood','brushed_concrete','granite_tile','white_plaster_02','patina'],
 agac:['bark_platanus','veins'],aydinlatma:['patina','white_plaster_02'],izgara:['patina'],
 doseme:['granite_tile','brushed_concrete'],baba:['patina','white_plaster_02'],
 saksi:['brushed_concrete','farm_soil','white_plaster_02','veins'],
 parmaklik:['patina','white_plaster_02'],durak:['fine_grained_wood','white_plaster_02','patina']
}
let activeMaps=new Set()
function prepare(lod){
 const names=dependencies[asset.value].slice()
 if(asset.value==='blok'&&values['Kaba sıva'])names.push('rough_plaster_03')
 const keys=new Set(['concrete_pavement_02-Diffuse','concrete_pavement_02-nor_gl','concrete_pavement_02-arm'])
 for(const name of names)for(const channel of lod===2?['Diffuse']:['Diffuse','nor_gl','arm'])keys.add((lod?lod+'_':'')+name+'-'+channel)
 const missing={}
 for(const k of keys)if(!maps[k])missing[k]=PHOTOS[k]
 for(const k of activeMaps)if(!keys.has(k))maps[k]?.dispose()
 activeMaps=keys
 ready=loadMaps(missing,decode)
 ready.then(render)
}
function render(){if(!map.hidden||!renderer)return;if([...activeMaps].some(k=>!maps[k]?.image?.complete))return;renderer.render(scene,camera)}
function resize(){
 if(!renderer||!map.hidden)return
 let w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false)
 camera.aspect=w/h;camera.updateProjectionMatrix();render()
}
new ResizeObserver(()=>map.hidden?resize():view()).observe(stage)
function init(){
 prepare($('quality').value==='auto'?0:+$('quality').value)
 const hdr=new HDRLoader().parse(Uint8Array.from(atob(SKY),v=>v.charCodeAt(0)).buffer)
 env=new T.DataTexture(hdr.data,hdr.width,hdr.height,T.RGBAFormat,hdr.type)
 env.mapping=T.EquirectangularReflectionMapping;env.flipY=true;env.needsUpdate=true;scene.environment=env
 hemi=new T.HemisphereLight(0xb7d4fc,0xaa8768,.6);scene.add(hemi)
 sun=new T.DirectionalLight(0xffefd5,3);sun.castShadow=true
 scene.add(sun,sun.target)
 const key='concrete_pavement_02-'
 ground=new T.MeshStandardMaterial({map:maps[key+'Diffuse'],normalMap:maps[key+'nor_gl'],roughnessMap:maps[key+'arm'],aoMap:maps[key+'arm'],color:'#b5bdc1',roughness:.87})
 ground.normalScale.setScalar(.65);ground.aoMapIntensity=.7
 studio=new T.MeshStandardMaterial({color:'#989994',roughness:1})
 floor=new T.Mesh(new T.PlaneGeometry(1,1),ground)
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor)
 try{
 renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
 renderer.setPixelRatio(Math.min(1.7,devicePixelRatio));stage.append(renderer.domElement)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 renderer.toneMapping=T.ACESFilmicToneMapping
 controls=new OrbitControls(camera,renderer.domElement);controls.maxPolarAngle=Math.PI*.487
 controls.addEventListener('change',()=>{render();if(!framing&&$('quality').value==='auto'){
 clearTimeout(autoTimer);autoTimer=setTimeout(()=>{if(wanted()!==level)update()},135)
 }})
 resize()
 }catch{$('msg').textContent='WebGL açılamadı. GLB indirme kullanılabilir.'}
}
function wanted(){
 if($('quality').value!=='auto')return +$('quality').value
 if(!model||!controls)return 0
 const ratio=camera.position.distanceTo(origin)/radius
 return ratio>14?2:ratio>7?1:0
}
function lighting(){
 if(!renderer)return
 const mode=$('sceneMode').value,inside=mode==='studio',evening=mode==='sunset'
 scene.background=new T.Color(inside?'#c1c4c3':evening?'#b09a8b':'#c9c7c1')
 
 scene.environmentIntensity=inside?1.05:evening?.46:.87
 scene.fog=new T.FogExp2(inside?'#c1c4c3':evening?'#b09a8b':'#c9c7c1',.019/radius)
 renderer.toneMappingExposure=lightValues['Pozlama']
 const a=lightValues['Güneş yönü']*Math.PI/180,b=(evening?14:lightValues['Güneş açısı'])*Math.PI/180
 const res=lightValues['Gölge çözünürlüğü']
 if(sun.shadow.mapSize.x!==res){
 sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(res,res)
 }
 sun.color.set(evening?0xffaa5c:inside?0xffffff:0xffebc9);sun.intensity=evening?3.4:inside?1.6:3.85
 hemi.intensity=evening?.32:inside?1.05:.55
 sun.target.position.copy(origin);sun.position.copy(origin).addScaledVector(new T.Vector3(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)),radius*4)
 let r=radius*1.07
 Object.assign(sun.shadow.camera,{left:-r,right:r,bottom:-r,top:r,near:.01,far:r*7})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=r*.0004;sun.shadow.bias=-.000058
 renderer.shadowMap.needsUpdate=true
 floor.material=inside?studio:ground
 const repeat=floor.scale.x/3.5
 for(const m of [ground.map,ground.normalMap,ground.roughnessMap])m.repeat.set(repeat,repeat)
 render()
}
function frame(zoom=1){
 if(!controls)return
 framing=true
 const id=asset.value,angle=['doseme','yol','izgara'].includes(id)?1.45:id==='blok'?.38:id==='agac'?.48:.62
 const dir=new T.Vector3(.83,angle,1.52).normalize()
 controls.target.copy(origin)
 camera.position.copy(origin).addScaledVector(dir,radius*3.34/Math.min(1,camera.aspect)*zoom)
 controls.update();framing=false
 if(wanted()!==level)update();else render()
}
// Ground contact mask from the lowest band of the current geometry.
let shade
function contact(bounds,r){
 if(shade){scene.remove(shade);shade.geometry.dispose();shade.material.map.dispose();shade.material.dispose()}
 const dim=512,scale=dim/(r*2.6),cut=bounds.min.y+r*.115
 const ctx=()=>{let canvas=document.createElement('canvas');canvas.width=canvas.height=dim;return canvas.getContext('2d')}
 let mask=ctx(),soft=ctx()
 mask.beginPath()
 for(const m of model.children){
 const p=m.geometry.attributes.position,I=m.geometry.index.array
 for(let i=0;i<I.length;i+=3){
 let a=I[i],b=I[i+1],c=I[i+2]
 if(Math.min(p.getY(a),p.getY(b),p.getY(c))>cut)continue
 mask.moveTo(256+p.getX(a)*scale,256+p.getZ(a)*scale)
 mask.lineTo(256+p.getX(b)*scale,256+p.getZ(b)*scale)
 mask.lineTo(256+p.getX(c)*scale,256+p.getZ(c)*scale)
 mask.closePath()
 }
 }
 mask.stroke();mask.fill()
 for(const blur of [4,17]){soft.filter='blur('+blur+'px)';soft.drawImage(mask.canvas,0,0)}
 shade=new T.Mesh(new T.PlaneGeometry(2.6*r,2.6*r),new T.MeshBasicMaterial({map:new T.CanvasTexture(soft.canvas),transparent:true,opacity:.29,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,color:0x19140f}))
 shade.rotation.x=-Math.PI/2;shade.position.y=floor.position.y+.0003;scene.add(shade)
}
function dispose(){
 if(!model)return
 scene.remove(model)
 for(const m of model.children){m.geometry.dispose();m.material.dispose()}
}
function update(reset=false){
 clearTimeout(timer);clearTimeout(autoTimer)
 const targetLevel=reset&&$('quality').value==='auto'?0:wanted()
 level=targetLevel;prepare(level)
 dispose()
 model=create(asset.value,values,$('c1').value,$('c2').value,level,overrides)
 let tris=0
 for(const m of model.children){m.material.wireframe=wire;tris+=m.geometry.index.count/3}
 scene.add(model)
 $('measure').textContent='LOD '+level+'   ·   '+tris.toLocaleString('tr-TR')+' üçgen   ·   '+model.children.length+' malzeme'
 $('save').textContent='GLB indir · '+level
 const bounds=new T.Box3().setFromObject(model)
 const oldR=radius
 const newR=bounds.getBoundingSphere(new T.Sphere()).radius
 if(reset||Math.abs(newR-radius)>.09*radius){
 const prev=origin.clone();bounds.getCenter(origin);radius=newR
 if(!reset&&controls){
 const dir=camera.position.clone().sub(controls.target)
 controls.target.add(origin.clone().sub(prev));camera.position.copy(controls.target).addScaledVector(dir,newR/oldR)
 }
 }
 if(controls){
 floor.position.y=asset.value==='agac'?0:bounds.min.y-.001;floor.scale.setScalar(radius*120)
 contact(bounds,radius)
 lighting()
 if(reset)frame()
 }
}
function schedule(){$('preset').value='';clearTimeout(timer);timer=setTimeout(()=>update(),145)}
function setting(container,key,config,state,event){
 let [initial,min,max,step=.01]=config
 const row=document.createElement('label');row.className='control'
 const text=document.createElement('span');text.textContent=key;row.append(text)
 const ui=document.createElement('input')
 const numeric=document.createElement('input');numeric.type='number'
 const value=state[key]??initial
 if(min===0&&max===1&&step===1){
 ui.type='checkbox';ui.checked=Boolean(value);ui.style.float='right'
 ui.onchange=()=>{state[key]=+ui.checked;event()}
 }else if(key==='Gölge çözünürlüğü'||key==='Balkon düzeni'){
 let sel=document.createElement('select')
 for(let [name,id] of key==='Balkon düzeni'?[['Yok',0],['Kenarlar',1],['Tüm ön cephe',2]]:[['1024',1024],['2048',2048],['4096',4096]])sel.add(new Option(name,id))
 sel.value=value;sel.onchange=()=>{state[key]=+sel.value;event()};row.append(sel);container.append(row);return
 }else{
 Object.assign(ui,{type:'range',min,max,step,value})
 Object.assign(numeric,{min,max,step,value})
 ui.oninput=()=>{numeric.value=ui.value;state[key]=+ui.value;event()}
 numeric.onchange=()=>{ui.value=numeric.value||initial;numeric.value=ui.value;state[key]=+ui.value;event()}
 row.append(numeric)
 }
 row.append(ui);container.append(row)
}
function recipe(){return {version:3,id:asset.value,values:{...values},colors:[$('c1').value,$('c2').value],overrides:{...overrides}}}
function setup(config){
 clearTimeout(timer)
 const id=asset.value,def=catalog[id]
 $('preset').replaceChildren(new Option('Hazır tasarım seç…',''),new Option('Varsayılan','base'),...presets[id].map(([name],i)=>new Option(name,i)))
 values={};overrides={}
 const isColor=c=>typeof c==='string'&&/^#[a-f\d]{6}$/i.test(c)
 ;[$('c1').value,$('c2').value]=palette[id].map((v,i)=>isColor(config?.colors?.[i])?config.colors[i]:v)
 for(const [k,c] of Object.entries(config?.overrides||{}))if(Object.hasOwn(labels,k)&&isColor(c))overrides[k]=c
 for(const k of ['params','surfaces','overrides'])$(k).replaceChildren()
 for(const [key,rule] of Object.entries(def.params)){
 const [v,min,max,step=.01]=rule,value=config?.values?.[key]
 values[key]=Number.isFinite(value)?+T.MathUtils.clamp(min+Math.round((value-min)/step)*step,min,max).toFixed(4):v
 setting($(Object.hasOwn(surfaceParams,key)?'surfaces':'params'),key,rule,values,schedule)
 }
 update(true)
 for(const {name} of model.children){
 let row=document.createElement('div');row.className='swatch';row.textContent=labels[name]||name
 let input=document.createElement('input');input.type='color';input.value=overrides[name]||'#ffffff'
 input.oninput=()=>{overrides[name]=input.value;schedule()}
 let clear=document.createElement('button');clear.textContent='↺';clear.title='Özgün renkleri geri al';clear.onclick=()=>{delete overrides[name];input.value='#ffffff';schedule()}
 row.append(input,clear);$('overrides').append(row)
 }
}
for(const [id,d] of Object.entries(catalog))asset.add(new Option(d.title,id))
let current
asset.onchange=()=>{
 const saved=recipe();saved.id=current;history.set(current,saved)
 current=asset.value;setup(history.get(current))
}
$('preset').onchange=()=>{
 const index=$('preset').value
 if(!index)return
 if(index==='base')setup()
 else{
 const [name,colors,values]=presets[asset.value][+index]
 setup({colors,values});$('preset').value=index
 }
}
$('reset').onclick=()=>{history.delete(asset.value);setup()}
$('c1').oninput=$('c2').oninput=schedule
$('quality').onchange=()=>update()
$('sceneMode').onchange=lighting
$('frame').onclick=()=>frame()
$('near').onclick=()=>frame(.59)
$('mesh').onclick=()=>{wire=!wire;$('mesh').classList.toggle('on',wire);for(const m of model.children)m.material.wireframe=wire;render()}
for(const [k,v] of Object.entries({'Güneş yönü':[-43,-180,180,1],'Güneş açısı':[39,8,85,1],'Pozlama':[1,.45,2.4,.05],'Gölge çözünürlüğü':[2048,1024,4096,1024]}))setting($('lighting'),k,v,lightValues,lighting)
function download(blob,name){
 let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('recipe').onclick=()=>download(new Blob([JSON.stringify(recipe(),null,2)],{type:'application/json'}),asset.value+'.json')
$('restore').onclick=()=>$('import').click()
$('import').onchange=async e=>{
 try{
 const file=e.target.files[0];if(!file||file.size>64000)throw Error()
 const data=JSON.parse(await file.text())
 if(data.version!==3||!Object.hasOwn(catalog,data.id)||!data.values||!Array.isArray(data.colors))throw Error()
 history.set(current,recipe());asset.value=current=data.id;setup(data);$('msg').textContent='Tasarım yüklendi.'
 }catch{$('msg').textContent='Bu tasarım dosyası okunamadı.'}finally{e.target.value=''}
}
$('save').onclick=async()=>{
 $('save').disabled=true
 try{
 update();const selected=model,selectedLevel=level
 await ready
 const blob=new Blob([await new GLTFExporter().parseAsync(selected,{binary:true,maxTextureSize:[2048,512,256][selectedLevel]})],{type:'model/gltf-binary'})
 download(blob,selected.name+'_LOD'+selectedLevel+'.glb')
 }finally{$('save').disabled=false}
}
function tab(work){
 for(let id of ['map','info','tools','keys'])$(id).toggleAttribute('hidden',work)
 map.hidden=work
 $('hud').hidden=$('measure').hidden=$('work').hidden=!work;$('lab').classList.toggle('on',work);$('plan').classList.toggle('on',!work)
 if(renderer)renderer.domElement.hidden=!work
 if(work){if(!model){init();current=asset.value;setup()}resize();$('foot').textContent='Sol tuşla döndür · Sağ tuşla taşı · Tekerlekle yakınlaş'}else view()
}
$('lab').onclick=()=>tab(true);$('plan').onclick=()=>tab(false)
if(location.hash==='#atolye'||catalog[location.hash.slice(1)]){asset.value=catalog[location.hash.slice(1)]?location.hash.slice(1):'halka';tab(true)}
