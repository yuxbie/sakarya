import {shadeGeometry} from './shade.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
export const catalog={},palette={}
const add=(id,title,colors,params,draw)=>{catalog[id]={title,params,draw};palette[id]=colors}
export const maps={}
const pending=[]
export function loadMaps(files,decode){
 for(const [key,src] of Object.entries(files)){
 const t=maps[key]=new T.Texture()
 t.name=key;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.flipY=false
 t.userData.mimeType=src.startsWith('iVBOR')?'image/png':'image/jpeg'
 if(key.endsWith('Diffuse'))t.colorSpace=T.SRGBColorSpace
 t.image=decode(src)
 if(t.image.decode)pending.push(new Promise((ok,fail)=>{
 const loaded=()=>{t.needsUpdate=true;ok()}
 if(t.image.complete&&t.image.naturalWidth)loaded()
 else {t.image.onload=loaded;t.image.onerror=fail}
 }))
 else t.needsUpdate=true
 }
 return Promise.all(pending)
}
const types={
 wood:['fine_grained_wood',.84,.72,0],stone:['brushed_concrete',1.6,.86,0],iron:['patina',.23,.92,.72],steel:['patina',.32,.54,.91],
 road:['asphalt_02',3.4,.95,0],wall:['rough_plaster_03',3.3,.85,0],rock:['granite_tile',.86,.82,0],
 bark:['bark_platanus',1,.97,0],soil:['farm_soil',1,.95,0],paint:['white_plaster_02',.65,.54,.26],
 leaf:['veins',1,.83,0],glass:[null,1,.14,.32],light:[null,1,.32,.1],rubber:[null,1,.88,0]}
let bins,seed,main,accent,wear,finish,lod,options,tint
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const tau=Math.PI*2, V=(...v)=>new T.Vector3(...v), up=V(0,1,0)
const silver='#c4c9c7',black='#242b2d',white='#faf6e9',bronze='#ba925c',ink='#18242a'
function material(type){
 let [key,,r,m]=types[type]
 if(type==='wall'&&!options['Kaba sıva'])key='white_plaster_02'
 let arm=maps[key+'-arm']
 const mat=new T.MeshStandardMaterial({name:type,vertexColors:true,roughness:Math.min(1,r*finish),metalness:m})
 if(key){
 if(lod&&maps[lod+'_'+key+'-Diffuse']){key=lod+'_'+key;arm=maps[key+'-arm']}
 mat.map=maps[key+'-Diffuse'];mat.normalMap=maps[key+'-nor_gl'];mat.normalScale.setScalar((type==='paint'?.17:type==='steel'?.23:.72)*wear)
 mat.aoMap=mat.roughnessMap=mat.metalnessMap=arm;mat.aoMapIntensity=.72
 }
 if(lod===2&&key){
 mat.aoMap=mat.normalMap=mat.metalnessMap=mat.roughnessMap=null
 }
 if(!['leaf','glass','light'].includes(type)){
 mat.roughness=Math.max(.08,mat.roughness*(1-options['Islaklık']*.78))
 mat.color.multiplyScalar(1-options['Islaklık']*.26)
 }
 if(type==='glass'){mat.transparent=true;mat.opacity=options['Cam opaklığı']??.39;mat.side=T.DoubleSide;mat.depthWrite=false;mat.envMapIntensity=1.18}
 if(type==='leaf'){mat.side=T.DoubleSide;mat.emissive.set('#23320c');mat.emissiveIntensity=.56}
 if(type==='light'){mat.emissive.set('#ffdfaa');mat.emissiveIntensity=options['LED gücü']??1.2}
 return mat
}
function put(g,t,c,x=0,y=0,z=0,rotation=0,a=1,b=1,brightness=1){
 const uv=g.attributes.uv,scale=types[t][1]*options['Doku ölçeği']*(t==='wall'&&!options['Kaba sıva']?.65:1),ox=rand(),oy=rand(),col=new T.Color(tint[t]||c)
 const variation=1+(rand()-.5)*wear*(t==='wood'?.58:t==='rock'?.28:.06)
 col.multiplyScalar(variation*brightness)
 col.r=Math.min(1,col.r);col.g=Math.min(1,col.g);col.b=Math.min(1,col.b)
 const colors=new Float32Array(uv.count*3)
 for(let i=0;i<uv.count;i++){
 let u=uv.getX(i),v=uv.getY(i)
 uv.setXY(i,ox+u*a/scale,oy+v*b/scale)
 col.toArray(colors,i*3)
 }
 g.setAttribute('color',new T.BufferAttribute(colors,3))
 if(rotation?.isQuaternion)g.applyQuaternion(rotation)
 else if(rotation)g.rotateY(rotation)
 g.translate(x,y,z);g.clearGroups()
 if(!g.index)g=mergeVertices(g,.00001)
 ;(bins[t]??=[]).push(g)
}
const templates=new Map()
function box(w,h,d,t,c,x,y,z,rot=0,bevel=.004){
 if(lod===2||(lod===1&&bevel<.014))bevel=0
 const k=[w,h,d,bevel,t].join()
 if(!templates.has(k)){
 let g=bevel?mergeVertices(new RoundedBoxGeometry(w,h,d,1,bevel),.00001):new T.BoxGeometry(w,h,d)
 let uv=g.attributes.uv
 // Each face receives its physical dimensions before tiling.
 for(const [j,face] of g.groups.entries()){
 const used=new Set()
 for(let i=face.start;i<face.start+face.count;i++){
 const p=g.index.getX(i);if(used.has(p))continue;used.add(p)
 let a=j<2?d:w,b=j===2||j===3?d:h
 if(t==='wood'&&a>b)uv.setXY(p,uv.getY(p)*b,uv.getX(p)*a)
 else uv.setXY(p,uv.getX(p)*a,uv.getY(p)*b)
 }
 }
 templates.set(k,g)
 }
 put(templates.get(k).clone(),t,c,x,y,z,rot)
}
function cyl(r,h,t,c,x,y,z,top=r,n=48,q=0){
 n=Math.max(4,Math.round(n*[1,.55,.28][lod]))
 put(new T.CylinderGeometry(top,r,h,n,1,t==='bark'||(lod===2&&r<.03)),t,c,x,y,z,q,tau*r,h)
}
function rod(a,b,r,t,c,end=r,n=16){
 let dir=b.clone().sub(a),p=a.clone().lerp(b,.5)
 cyl(r,dir.length(),t,c,...p.toArray(),end,n,new T.Quaternion().setFromUnitVectors(up,dir.normalize()))
}
function ring(r,s,t,c,y,x=0,z=0){
 let g=new T.TorusGeometry(r,s,[9,6,4][lod],Math.max([28,16,10][lod],Math.ceil(r*[100,56,28][lod])))
 g.rotateX(-Math.PI/2);put(g,t,c,x,y,z,0,r*tau,s*tau)
}
function lathe(coords,t,c,x=0,z=0){
 let geo=new T.LatheGeometry(coords.map(v=>new T.Vector2(...v)),[72,40,18][lod])
 put(geo,t,c,x,0,z,0,coords[0][0]*tau,coords.at(-1)[1]||1)
}
function bolt(x,y,z,s=.009){
 if(lod)return
 cyl(s*1.38,.002,'steel',silver,x,y,z,s*1.38,16)
 cyl(s,.007,'steel',silver,x,y+.004,z,s,6)
}
export function create(id,values={},a=palette[id][0],b=palette[id][1],level=0,overrides={}){
 lod=level;tint=overrides
 const model=new T.Group(),def=catalog[id]
 bins={};templates.clear();main=a;accent=b;seed=764;wear=values['Doku gücü']??1;finish=values['Matlık']??1
 const p=Object.fromEntries(Object.entries(def.params).map(([k,[v]])=>[k,values[k]??v]))
 options=p;seed=p['Varyasyon']
 model.name=id;model.userData={sample:true,parameters:p,colors:[a,b],overrides,unit:'m',version:3,lod}
 def.draw(...Object.values(p))
 for(const [t,parts] of Object.entries(bins)){
 let geo=mergeGeometries(parts),mat=material(t)
 const {normal}=geo.attributes
 for(let i=0;i<normal.count;i++)if(V().fromBufferAttribute(normal,i).lengthSq()<.01)normal.setXYZ(i,0,1,0)
 if(mat.normalMap){
 geo.computeTangents()
 const tangent=geo.attributes.tangent
 for(let i=0;i<tangent.count;i++){
 let v=V().fromBufferAttribute(tangent,i)
 if(v.lengthSq()<.1){
 let n=V().fromBufferAttribute(normal,i)
 v.crossVectors(n,Math.abs(n.y)<.95?up:V(1,0,0)).normalize()
 tangent.setXYZW(i,v.x,v.y,v.z,1)
 }
 }
 }
 let m=new T.Mesh(geo,mat)
 m.name=t;m.castShadow=t!=='glass';m.receiveShadow=true;model.add(m)
 }
 shadeGeometry(model,options,lod)
 bins=null;templates.clear()
 return model
}
add('halka','Halka bank',['#fff0ce','#b3c2c7'],{'İç yarıçap':[.72,.48,1.6],'Oturma derinliği':[.49,.32,.76],'Yükseklik':[.46,.35,.65],'Ahşap dilim':[72,36,112,1],'Sırt sırası':[7,2,12,1],'Ayak':[10,6,16,1]},(r,w,h,n,k,f)=>{
 for(let i=0;i<n;i++){
 let u=tau*i/n,s=Math.sin(u),c=Math.cos(u),m=(r+w/2),g=lod===2?new T.BoxGeometry(1,.044,w):new RoundedBoxGeometry(1,.044,w,1,.006)
 const pos=g.attributes.position,uv=g.attributes.uv
 for(let j=0;j<pos.count;j++){
 let d=pos.getZ(j)+m,b=2*d*Math.tan(Math.PI/n)-options['Dilim boşluğu']
 pos.setX(j,pos.getX(j)*b);uv.setXY(j,pos.getX(j)+pos.getY(j),pos.getZ(j))
 }
 g.computeVertexNormals();put(g,'wood',main,m*s,h-.022,m*c,u)
 if(!lod)for(const d of [r+.054,r+w-.054])cyl(.005,.002,'steel',silver,d*s,h,d*c,.005,10)
 }
 for(let i=0;i<f;i++){
 let u=tau*i/f,s=Math.sin(u),c=Math.cos(u),d=r+w*.5
 box(.081,h-.06,.109,'iron',black,d*s,(h-.06)/2,d*c,u,.009)
 box(.18,.018,.22,'iron',black,d*s,.009,d*c,u)
 for(let q of [-1,1])bolt(d*s+.06*c*q,.019,d*c-.06*s*q)
 box(.055,.04,w+.04,'steel',accent,(d-.028)*s,h-.069,(d-.028)*c,u)
 rod(V((r-.033)*s,h-.08,(r-.033)*c),V((r-.11)*s,h+.06+(k-1)*options['Sırt aralığı'],(r-.11)*c),.017,'steel',accent)
 }
 for(let i=0;i<k;i++)ring(r-.014-.075*i/k,i===k-1?.021:.012,'steel',accent,h+.06+i*options['Sırt aralığı'])
 for(const d of [r+.054,r+w-.054])ring(d,.022,'iron',black,h-.066)
 ring(r+w,.014,'steel',accent,h-.043)
})
add('yol','Cadde kesiti',['#ded4be','#fbf9eb'],{'Uzunluk':[12,4,30],'Şerit sayısı':[2,1,5,1],'Şerit eni':[3.25,2.2,4],'Kaldırım':[1.65,.65,4],'Bordür kotu':[.15,.08,.23],'Plaka boyu':[.65,.36,1.2]},(l,n,w,s,h,p)=>{
 let a=n*w;box(a,.24,l,'road','#bbbbbd',0,-.12,0,0,0)
 for(let sign of [-1,1]){
 let x=sign*(a+s)/2
 box(s,h+.2,l,'stone',main,x,(h-.2)/2-.05,0)
 let count=Math.ceil(l/.98),m=Math.ceil((s-.18)/.48),rows=Math.ceil(l/p)
 for(let j=0;j<count;j++)box(.18,h+.06,l/count-.006,'stone',accent,sign*(a/2+.09),(h-.06)/2,(j+.5)*l/count-l/2,0,.012)
 for(let i=0;i<m;i++)for(let j=0;j<rows;j++){
 let d=(s-.18)/m
 box(d-.005,.065,l/rows-.005,i===0?'rock':'stone',main,sign*(a/2+.18+d*(i+.5)),h-.033,(j+.5)*l/rows-l/2,0,.004)
 }
 box(.113,.003,l,'wall',accent,sign*(a/2-.31),.002,0,0,0)
 if(options['Drenaj'])drain(.67,.22,15,sign*(a/2-.124),.003,sign*l*.24)
 }
 if(options['Şerit çizgisi'])for(let i=1;i<n;i++)for(let z=-l/2+1;z<=l/2-1;z+=options['Çizgi aralığı'])box(.12,.004,1.77,'wall',accent,i*w-a/2,.002,z,0,0)
})

add('blok','Apartman ve dükkân',['#fff9e8','#394444'],{'Aks sayısı':[4,2,8,1],'Aks aralığı':[3.25,2.6,4],'Kat adedi':[4,2,7,1],'Kat yüksekliği':[3.1,2.9,4],'Derinlik':[8,5,16],'Cam oranı':[.58,.38,.74],'Balkon derinliği':[1,.55,1.4],'Klimalı kat':[2,0,6,1],'Tente aralığı':[2,1,4,1]},(n,w,k,h,d,f,depth,ac,interval)=>{
 let a=n*w,H=k*h,pitch=options['Çatı eğimi']*Math.PI/180
 box(a,H,d,'wall',main,0,H/2,0,0,.015)
 box(a+.08,.42,d+.08,'rock',silver,0,.21,0)
 box(a+.28,.21,d+.28,'stone',white,0,H,0)
 for(let j=0;j<k;j++)box(a+.12,.108,d+.12,'wall',white,0,(j+1)*h-.08,0)
 for(let i of [-1,1]){
 box(.13,H,.15,'wall',white,i*(a/2-.06),H/2,d/2)
 cyl(.052,H,'steel',silver,i*(a/2-.2),H/2,d/2+.066)
 for(let j=0;j<k;j++)ring(.054,.007,'iron',black,j*h+.75,i*(a/2-.2),d/2+.066)
 }
 // Four independent facade runs. Wrap rear and side windows around the block.
 for(let face=0;face<4;face++){
 let u=face*Math.PI/2,L=face%2?d:a,D=(face%2?a:d)/2,N=face%2?Math.max(2,Math.round(d/w)):n,W=L/N
 const panel=(b,y,z,t,c,x,yy,zz,r=0)=>box(b,y,z,t,c,x*Math.cos(u)+(D+zz)*Math.sin(u),yy,(D+zz)*Math.cos(u)-x*Math.sin(u),u,r)
 for(let j=0;j<k;j++)for(let i=0;i<N;i++){
 let x=(i+.5-N/2)*W,shop=!j&&!face,bal=face===0&&j>0&&options['Balkon düzeni']>0&&(options['Balkon düzeni']===2||i===0||i===N-1)
 let b=W*(shop?.88:f),o=shop||bal?.75*h:.54*h,y=h*j+o/2+(shop||bal?.09:.84)
 panel(b+.2,o+.17,.106,'stone',white,x,y,.052,.008)
 panel(b+.06,o+.06,.07,'paint',accent,x,y,.132)
 panel(b-.08,o-.08,.04,'rubber',rand()>.45?'#485055':'#182226',x,y,.184)
 if(!shop&&lod<2){
 for(let dir of [-1,1])panel(b*.19,o-.14,.025,'wall',rand()>.4?'#eee6d5':'#988775',x+dir*b*.363,y,.214)
 let blind=rand()>.45?Math.floor(rand()*10)+2:0
 for(let slat=0;slat<blind;slat++)panel(b-.11,.049,.019,'paint',white,x,y+o/2-.09-.053*slat,.223)
 }
 panel(b-.072,o-.075,.009,'glass','#769bb0',x,y,.246)
 panel(.065,o,.077,'paint',accent,x,y,.279)
 panel(b,.056,.061,'paint',accent,x,y+o*.26,.28)
 panel(b+.27,.075,.42,'stone',white,x,y-o/2-.052,.16,.008)
 if(shop){
 let shopColor=[accent,'#863625','#3b4651','#906232'][i%4]
 panel(b+.1,.34,.19,'paint',shopColor,x,h-.32,.16,.01)
 if(!lod)for(let shelf=0;shelf<3;shelf++){
 let sy=.48+shelf*.42
 panel(.42*b,.036,.03,'wood',white,x-.24*b,sy,.208)
 for(let q=0;q<7;q++){
 let sh=.1+.21*rand()
 panel(.046*b,sh,.024,'paint',[white,bronze,shopColor][q%3],x+b*(-.41+.055*q),sy+sh*.5,.218)
 }
 }
 if(options['Tente']&&i%interval===0)for(let l=0;l<12;l++){
 let c=l%2?white:shopColor
 box(b/12,.05,.88,'paint',c,x+(l-5.5)*b/12,h-.68,D+.67,0,.006)
 box(b/12,.19,.05,'paint',c,x+(l-5.5)*b/12,h-.77,D+1.085)
 }
 panel(.03,.5,.08,'steel',silver,x+.095,1.07,.34)
 panel(.061,o,.065,'paint',shopColor,x+b*.37,y,.27)
 panel(.86*b,.09,.46,'rock',white,x,.048,.25)
 }
 if(bal){
 let B=W*.86
 panel(B,.14,depth+.29,'stone',white,x,j*h,.5*depth+.12,.018)
 for(let q of [.14,1.02])panel(B,.045,.05,'iron',accent,x,j*h+q,depth+.21,.008)
 for(let q=0;q<=[20,14,6][lod];q++)panel(.024,.91,.024,'iron',accent,x+B*(q/[20,14,6][lod]-.5),j*h+.57,depth+.21)
 for(let side of [-1,1]){
 panel(.045,.045,depth+.21,'iron',accent,x+side*B/2,j*h+1.02,(depth+.21)/2)
 for(let q=0;q<8;q++)panel(.02,.94,.02,'iron',accent,x+side*B/2,j*h+.55,(depth+.21)*q/8)
 }
 }
 }
 }
 for(let j=1;j<=Math.min(ac,k-1);j++){
 let x=w*(Math.max(1,Math.min(n-1,Math.floor(n/2)))-n/2),y=h*j+.52,z=d/2
 box(.74,.49,.32,'paint',white,x,y,z+.23,0,.028)
 rod(V(x-.096,y,z+.386),V(x-.096,y,z+.398),.192,'rubber',black)
 if(!lod)for(let q=1;q<=8;q++){
 const geo=new T.TorusGeometry(q*.023,.0036,5,36)
 put(geo,'steel',silver,x-.096,y,z+.403)
 }
 for(let side of [-1,1]){
 box(.042,.045,.48,'steel',silver,x+side*.26,y-.26,z+.24)
 box(.042,.36,.045,'steel',silver,x+side*.26,y-.09,z+.04)
 }
 for(let s=0;s<9;s++)box(.14,.01,.006,'iron',black,x+.22,y+.13-s*.024,z+.39)
 const route=[V(x+.33,y,z+.2),V(x+.47,y-.05,z+.12),V(x+.46,y+.24,z+.048),V(x+.46,y+.43,z)]
 put(new T.TubeGeometry(new T.CatmullRomCurve3(route),26,.018,10),'paint',white)
 }
 for(let sign of [-1,1]){
 let g=new T.BoxGeometry(a+.7,.16,(d/2+.36)/Math.cos(pitch));g.rotateX(pitch*sign)
 put(g,'stone','#ce7248',0,H+.14+(d/2+.36)*Math.tan(pitch)/2,sign*(d/2+.36)/2,0,a,d/2)
 if(!lod)for(let row=.32;row<d/2+.32;row+=.34){
 const Y=H+.228+row*Math.tan(pitch),Z=sign*(d/2+.36-row)
 rod(V(-a/2-.32,Y,Z),V(a/2+.32,Y,Z),.011,'stone','#a35b3c',.011,6)
 }
 if(lod!==2)for(let i=0;i<=Math.ceil(a/.22);i++){
 let x=(a+.65)*(i/Math.ceil(a/.22)-.5)
 rod(V(x,H+.222,sign*(d/2+.36)),V(x,H+.222+(d/2+.36)*Math.tan(pitch),0),.045,'stone','#dc8356',.045,10)
 }
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([0,0,-d/2,0,0,d/2,0,d/2*Math.tan(pitch)+.18,0],3));geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,d,0,d/2,d*.16],2));geo.setIndex(sign===1?[0,2,1]:[0,1,2]);geo.computeVertexNormals();put(geo,'wall',main,sign*a/2,H,0)
 rod(V(-a/2-.32,H+.09,sign*(d/2+.36)),V(a/2+.32,H+.09,sign*(d/2+.36)),.069,'steel',silver)
 }
 box(.76,1.9,.7,'wall',main,-a*.24,H+.91+d*.34*Math.tan(pitch),-d*.16)
 box(.94,.12,.87,'stone',white,-a*.24,H+1.89+d*.34*Math.tan(pitch),-d*.16)
})
function foliage(tips,size,color){
 let pos=[],uv=[],idx=[],colors=[]
 let ix=0
 for(const origin of tips){
 let dir=V(rand()-.5,rand()-.48,rand()-.5).normalize(),side=V().crossVectors(dir,up).normalize(),normal=V().crossVectors(dir,side).normalize()
 let l=size*(.56+.84*rand()),w=l*(.18+.18*rand()),n=pos.length/3
 if(origin.isPlant)dir.y=Math.abs(dir.y)*.68+.3
 let c=new T.Color(color).offsetHSL(rand()*.05-.025,rand()*.16-.08,rand()*.14-.06)
 if(ix++%[1,2,6][lod])continue
 l*=[1,1.18,1.56][lod];w*=[1,1.36,1.94][lod]
 if(lod){
 for(const [v,j] of [[0,0],[.44,-1],[.44,1],[1,0]]){
 const pt=origin.clone().addScaledVector(dir,v*l).addScaledVector(side,w*j).addScaledVector(normal,Math.abs(j)*.16*w)
 pt.y-=v*v*l*.47;pos.push(...pt.toArray());uv.push((j+1)/2,v);colors.push(...c.toArray())
 }
 idx.push(n,n+1,n+2,n+2,n+1,n+3)
 continue
 }
 for(let i=0;i<4;i++)for(let j=-1;j<=1;j++){
 const v=i/3,pt=origin.clone().addScaledVector(dir,v*l).addScaledVector(side,w*j*(.012+Math.sin(Math.PI*v))).addScaledVector(normal,Math.abs(j)*.24*w)
 pt.y-=v*v*l*.47;pos.push(...pt.toArray());uv.push((j+1)/2,v)
 colors.push(...c.clone().multiplyScalar((j===0?1.23:1)*(.65+.4*v)).toArray())
 if(i&&j>-1){let b=n+i*3+j+1;idx.push(b-4,b-3,b,b-4,b,b-1)}
 }
 }
 let g=new T.BufferGeometry()
 for(const [key,arr,d] of [['position',pos,3],['uv',uv,2],['color',colors,3]])g.setAttribute(key,new T.Float32BufferAttribute(arr,d))
 g.setIndex(idx);g.computeVertexNormals();;(bins.leaf??=[]).push(g)
}
add('agac','Geniş yapraklı ağaç',['#f1ddbf','#88a84c'],{'Gövde boyu':[2.5,1.5,5],'Gövde çapı':[.44,.21,.8],'Taç yarıçapı':[2.35,1.1,4],'Ana dal':[9,5,13,1],'Yaprak boyu':[.21,.1,.32],'Yaprak yoğunluğu':[24,10,38,1]},(h,d,r,n,size,density)=>{
 const leaves=[]
 let trunk=[V(0,0,0),V(-d*.12,h*.26,0),V(.06,h*.63,-.04),V(0,h,0),V(-.17,h+r*.7,.19)]
 let widths=[.72,.5,.45,.36,.09]
 // Continuous cambium with a flared base and shallow longitudinal ridges.
 const path=new T.CatmullRomCurve3(trunk),steps=[32,16,8][lod],sides=[32,18,10][lod]
 const stem=new T.TubeGeometry(path,steps,1,sides,false),p=stem.attributes.position
 for(let i=0;i<=steps;i++){
 const center=path.getPointAt(i/steps)
 const t=path.getUtoTmapping(i/steps)*4,k=Math.min(3,Math.floor(t))
 const rad=d*T.MathUtils.lerp(widths[k],widths[k+1],t-k)
 for(let j=0;j<=sides;j++){
 let a=j*tau/sides,id=i*(sides+1)+j
 const rr=rad*(1+.043*Math.sin(7*a+t*.34)+.034*Math.cos(4*a-t*.9)+.12*Math.cos(a*6)*Math.max(0,1-t*2))
 const v=V().fromBufferAttribute(p,id).sub(center).multiplyScalar(rr).add(center)
 p.setXYZ(id,v.x,v.y,v.z);stem.attributes.uv.setXY(id,j/sides,i/steps)
 }
 }
 stem.computeVertexNormals()
 put(stem,'bark',main,0,0,0,0,d*Math.PI,path.getLength())
 for(let i=0;i<n;i++){
 let u=i*2.399+options['Taç dönüşü']*Math.PI/180,a=V(Math.sin(u),0,Math.cos(u)),o=V(0,h*.84+i*h*.16/n,0)
 let root=a.clone().multiplyScalar(d*(.64+rand()*.46));root.y=-.012
 rod(V(0,d*(.36+.23*rand()),0),root,.31*d,'bark',main,.019)
 let b=o.clone().addScaledVector(a,r*(.16+.31*rand()));b.y+=r*(.27+i*.78/n)
 rod(o,b,d*.21,'bark',main,d*.097)
 for(let j=0;j<5;j++){
 let angle=u+(j-2)*.66*options['Dal yayılımı'],tip=b.clone().addScaledVector(V(Math.sin(angle),.28+rand(),Math.cos(angle)),r*(.22+.24*rand()))
 rod(b,tip,.088*d,'bark',main,d*.035,10)
 for(let z=0;z<6;z++){
 let end=tip.clone().addScaledVector(V(rand()-.5,rand()-.25,rand()-.5),r*.46)
 rod(tip,end,.035*d,'bark',main,.004,7)
 for(let q=0;q<density;q+=4){
 let base=tip.clone().lerp(end,rand()),pt=base.clone().addScaledVector(V(rand()-.5,rand()-.5,rand()-.5),r*.15)
 if(!lod)rod(base,pt,.003,'bark',main,.001,3);else {pt.copy(base);for(let k=0;k<3;k++)rand()}
 for(let j=0;j<Math.min(4,density-q);j++)leaves.push(pt.clone().lerp(base,j/4))
 }
 }
 }
 }
 foliage(leaves,size,accent)
})

function baseplate(r,x,z,t,c){
 cyl(r,.035,t,c,x,.0175,z)
 for(let i=0;i<4;i++)bolt(x+.78*r*Math.cos(i*tau/4+.785),.035,z+.78*r*Math.sin(i*tau/4+.785),.012)
}
add('aydinlatma','LED armatürlü direk',['#74878a','#333f45'],{'Boy':[4.6,2.5,9],'Kol':[1,.55,1.8],'Çap':[.14,.1,.27],'LED sırası':[6,3,10,1]},(h,l,d,n)=>{
 baseplate(d*1.32,0,0,'iron',accent)
 cyl(.58*d,h,'paint',accent,0,h/2,0,.32*d)
 lathe([[d,.035],[d,.09],[d*.72,.15],[d*.72,.69],[d*.55,.76]],'paint',main)
 for(let y of [.115,.68,.72])ring(d*.73,.009,'steel',silver,y)
 box(d*.78,.36,.024,'iron',accent,0,.4,d*.71,0,.011)
 for(let y of [.26,.54])rod(V(0,y,d*.73),V(0,y,d*.73+.017),.007,'steel',silver)
 let path=new T.CatmullRomCurve3([V(0,h-.12,0),V(0,h,0),V(.13,h+.16,0),V(l,h+.26,0)])
 put(new T.TubeGeometry(path,[30,16,8][lod],.036,[12,8,5][lod]),'paint',main,0,0,0,0,l,.2)
 box(.72,.115,options['Armatür genişliği'],'paint',accent,l,h+.26,0,0,.05)
 box(.53,.028,.27,'steel',silver,l+.053,h+.197,0,0,.012)
 if(lod===2)box(.47,.01,.22,'light',white,l+.05,h+.18,0);else for(let i=0;i<n;i++)for(let j=-2;j<=2;j++)cyl(.018,.012,'light',white,l+.05+(i+.5-n/2)*.47/n,h+.18,j*.045,.021,16)
 if(!lod)for(let q=-6;q<=6;q++)box(.018,.036,.245,'iron',accent,l+q*.04,h+.321,0)
})
function drain(l,w,n,x=0,y=.06,z=0){
 box(w,.028,l,'rubber',ink,x,y-.053,z)
 for(let s of [-1,1]){
 box(.023,.06,l,'iron',accent,x+s*(w-.023)/2,y-.03,z)
 box(w-.04,.06,.024,'iron',accent,x,y-.03,z+s*(l-.024)/2)
 for(let q of [-1,1])bolt(x+s*(w-.025)/2,y,z+q*(l/2-.042),.006)
 }
 for(let i=0;i<n;i++)box(w-.04,.037,(l-.05)/n*(options['Kanat oranı']??.55),'iron',main,x,y-.02,z+(i+.5-n/2)*(l-.05)/n,0,.003)
 if(options['Orta kayıt']!==0)box(.012,.041,l-.04,'iron',accent,x,y-.021,z)
}
add('izgara','Döküm kanal ızgarası',['#99948a','#777a75'],{'Boy':[1,.42,2],'En':[.28,.16,.64],'Kanat sayısı':[20,6,36,1]},(l,w,n)=>drain(l,w,n))
add('doseme','Kesme taş döşeme',['#ffecd5','#abbcc2'],{'Sıra':[12,2,24,1],'Sütun':[5,1,12,1],'Taş eni':[.25,.12,.6],'Taş boyu':[.75,.3,1.2],'Derz':[.008,.003,.02,.001],'Pah':[.004,.001,.012,.001]},(n,k,w,l,g,b)=>{
 box(k*l,.064,n*w,'stone','#817e74',0,.032,0)
 for(let i=0;i<n;i++)for(let j=0;j<k;j++)box(l-g,.079,w-g,Math.floor(i/options['Şerit kalınlığı'])%2?'rock':'stone',Math.floor(i/options['Şerit kalınlığı'])%2?accent:main,(j-(k-1)/2)*l,.043+rand()*options['Kot farkı'],(i-(n-1)/2)*w,0,b)
})
add('baba','Reflektörlü baba',['#ffc861','#364750'],{'Boy':[.87,.56,1.4],'Çap':[.156,.09,.24],'Bant sayısı':[2,1,4,1]},(h,d,n)=>{
 let r=d/2;baseplate(d,0,0,'iron',accent)
 lathe([[r*1.48,.03],[r*1.48,.067],[r*1.13,.092],[r,.14],[r,h-.045],[r*.95,h-.023],[r*.73,h-.008],[0,h]],'paint',accent)
 for(let i=0;i<n;i++){
 let y=h-.105-i*options['Bant aralığı']
 cyl(r+.001,options['Bant eni'],'paint',main,0,y,0)
 if(lod<2)for(let s of [-1,1])ring(r,.003,'steel',silver,y+s*(.003+options['Bant eni']/2))
 }
 for(let y of [.1,.127,h-.048])ring(r*1.045,.005,'steel',silver,y)
})
add('saksi','Yivli kent saksısı',['#ecc8a3','#607942'],{'Ağız çapı':[1,.55,2],'Boy':[.68,.3,1.2],'Taban oranı':[.72,.52,.95],'Yiv sayısı':[64,28,104,1],'Bitki boyu':[.4,.15,.75]},(d,h,f,n,l)=>{
 const r=d/2
 lathe([[r*f,0],[r*f,.055],[r*f+.02,.066],[r,h-.08],[r+.014,h-.045],[r+.012,h],[r-.043,h],[r-.048,h-.12]],'stone',main)
 cyl(r-.045,.07,'soil',white,0,h-.105,0)
 for(let i=0;i<n;i++){
 let u=i*tau/n,s=Math.sin(u),c=Math.cos(u)
 rod(V(s*(r*f+.014),.066,c*(r*f+.014)),V(s*r,h-.08,c*r),.009,'stone',main,.009,10)
 }
 ring(r+.009,.009,'stone',main,h-.056)
 const tips=[]
 for(let i=0;i<options['Bitki adedi'];i++){
 let a=i*2.4,b=(r-.09)*Math.sqrt(rand()),p=V(Math.sin(a)*b,h-.09,Math.cos(a)*b),q=p.clone()
 q.x+=.04*Math.cos(a);q.z-=.04*Math.sin(a)
 q.y+=l*(1-.46*b/r)*(.52+.6*rand())
 rod(p,q,.004,'paint',accent,.001,5)
 for(let j=0;j<10;j++){let pt=p.clone().lerp(q,.55+.45*rand());pt.y=Math.max(h+.025,pt.y);pt.isPlant=true;tips.push(pt)}
 }
 foliage(tips,Math.min(l*.43,.18)*options['Yaprak ölçeği'],accent)
})
add('parmaklik','Modüler korkuluk',['#cf985d','#354445'],{'Boy':[2,1,4],'Yükseklik':[1.08,.75,1.6],'Dikme':[12,4,18,1],'Küpeşte çapı':[.066,.045,.09]},(l,h,n,d)=>{
 for(let i=0;i<n;i++){
 let x=l*(i/(n-1)-.5),end=i===0||i===n-1
 if(end)baseplate(.083,x,0,'iron',accent)
 cyl(end?.035:options['Dikme çapı']/2,end?h-.055:h-.28,'paint',accent,x,h/2,0)
 for(let y of [.17,h-.19])cyl(end?.042:.021,.048,'steel',main,x,y,0)
 if(!end&&options['Süsleme']){let g=new T.OctahedronGeometry(.043);g.scale(1,2,1);put(g,'paint',main,x,h/2,0)}
 }
 for(let y of [.14,h-.16,h])rod(V(-l/2-.045,y,0),V(l/2+.045,y,0),y===h?d/2:.018,'paint',y===h?main:accent,undefined,32)
})
add('durak','Cam panelli durak',['#ffc78a','#315559'],{'Uzunluk':[4,2.5,7],'Derinlik':[1.65,1.2,2.5],'Yükseklik':[2.6,2.2,3.5],'Bölme':[3,2,6,1],'Oturma sırası':[5,3,7,1]},(l,d,h,n,k)=>{
 let back=-d/2
 function leg(x,z){
 baseplate(.092,x,z,'iron',black);box(.089,h,.09,'paint',accent,x,h/2,z,0,.009)
 for(let y of [.32,1.84])box(.102,.038,.108,'steel',silver,x,y,z)
 }
 for(let i=0;i<=n;i++){
 let x=l*(i/n-.5);leg(x,back)
 box(.07,.1,d,'paint',accent,x,h-.06,0)
 if(i<n){
 let m=x+l/n/2
 box(l/n-.09,h-.33,.017,'glass','#8abcc4',m,h/2,back)
 for(let y of [1.25,1.34].slice(0,options['Cam şeridi']))box(l/n-.085,.024,.022,'paint',white,m,y,back)
 }
 }
 for(let s of [-1,1]){
 leg(s*l/2,d*.39);box(.019,h-.37,d*.89,'glass','#8abcc4',s*l/2,h/2,-.055*d)
 box(.12,.15,d+.24,'paint',accent,s*l/2,h+.028,0)
 box(l,.09,.07,'steel',silver,0,h+.02,s*d/2)
 }
 for(let j=0;j<n;j++)box(l/n-.01,.055,d+.21,'paint',accent,l*((j+.5)/n-.5),h+.05,0)
 for(let j=0;j<k;j++)box(l*.78,.045,.45/k-.006,'wood',main,0,.46,back+.2+j*.45/k,0,.008)
 for(let j=0;j<options['Sırt tahtası'];j++)box(l*.78,.092,.04,'wood',main,0,.65+j*.107,back+.135,0,.009)
 for(let s of [-1,1]){
 let x=s*l*.33
 box(.06,.42,.38,'paint',accent,x,.21,back+.4)
 box(.06,.85,.055,'paint',accent,x,.445,back+.096)
 box(.06,.075,.48,'paint',accent,x,.405,back+.34)
 }
 box(l*.9,.032,.063,'light',white,0,h-.12,.36)
})
const toggle=[1,0,1,1],glass=[.39,.08,.87],led=[1.2,0,5,.1]
const extras={
 halka:{'Dilim boşluğu':[.006,.002,.015,.001],'Sırt aralığı':[.064,.05,.09,.001]},
 blok:{'Kaba sıva':[0,0,1,1],'Çatı eğimi':[18,10,30,1],'Balkon düzeni':[1,0,2,1],'Tente':toggle,'Cam opaklığı':glass},
 yol:{'Çizgi aralığı':[3,2,6,.1],'Şerit çizgisi':toggle,'Drenaj':toggle},
 agac:{'Taç dönüşü':[0,0,360,1],'Dal yayılımı':[1,.65,1.45]},
 aydinlatma:{'LED gücü':led,'Armatür genişliği':[.32,.29,.53]},
 izgara:{'Kanat oranı':[.55,.3,.89],'Orta kayıt':toggle},
 doseme:{'Şerit kalınlığı':[1,1,6,1],'Kot farkı':[.002,0,.006,.001]},
 baba:{'Bant aralığı':[.075,.061,.094,.001],'Bant eni':[.045,.02,.05,.001]},
 saksi:{'Bitki adedi':[84,10,130,1],'Yaprak ölçeği':[1,.5,1.2]},
 parmaklik:{'Süsleme':toggle,'Dikme çapı':[.026,.015,.04,.001]},
 durak:{'Cam opaklığı':glass,'LED gücü':led,'Sırt tahtası':[3,0,5,1],'Cam şeridi':[2,0,2,1]}
}
export const surfaceParams={'Doku gücü':[1,.15,1.65,.05],'Matlık':[1,.45,1.4,.05],'Doku ölçeği':[1,.4,2.5,.05],'Islaklık':[.05,0,1,.05],'Eskime':[.36,0,1,.01],'Varyasyon':[764,1,9999,1]}
for(const [id,d] of Object.entries(catalog))Object.assign(d.params,extras[id],surfaceParams)
