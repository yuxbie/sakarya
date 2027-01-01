import {deflateSync,crc32} from 'node:zlib'
// Original tileable microstructure and leaf-vein maps, generated at build time.
function number(x){const b=Buffer.alloc(4);b.writeUInt32BE(x);return b}
function chunk(id,data){
 const bytes=Buffer.concat([Buffer.from(id),data])
 return Buffer.concat([number(data.length),bytes,number(crc32(bytes))])
}
let n=512
function encode(rgb){
 const data=Buffer.alloc(n*(n*3+1))
 for(let i=0;i<n*n;i++)for(let k=0;k<3;k++)data[i*3+k+1+Math.floor(i/n)]=Math.max(0,Math.min(255,Math.round(rgb[i*3+k])))
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([number(n),number(n),Buffer.from([8,2,0,0,0])])),chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))]).toString('base64')
}
export function surfaces(resolution=512){
 n=resolution
 let seed=125,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const files={}
 for(let name of ['patina','veins']){
 let leaf=name==='veins',height=[],color=[],arm=[],normal=[]
 for(let j=0;j<n;j++){
 const line=rand()-.5
 for(let i=0;i<n;i++){
 let u=Math.abs(i/n-.5)*2,v=j/n,noise=rand()-.5
 if(leaf){
 let mid=Math.exp(-u*u*2300)*(1-.65*v)
 let side=Math.pow(Math.max(0,Math.cos(44*v-5*u-2*u*u)),33)*(1-u)
 let detail=Math.sin(310*u+47*Math.sin(9*v))*Math.sin(340*v+18*Math.cos(18*u))
 let vein=mid*1.3+side*.6,val=160+noise*23+detail*8+v*29+vein*49-25*u
 color.push(val+vein*30,val+9,val-8);arm.push(245,192+noise*28,0)
 height.push(vein*1.18+detail*.05+noise*.16)
 }else{
 let grain=noise*13+line*15+Math.sin(i*.048+j*.018)*1.4
 let pit=rand()>.993?rand():0,brushed=grain+4*Math.cos(i*.024+line*3)
 color.push(213+brushed-pit*98,216+brushed-pit*94,219+brushed-pit*96)
 arm.push(255-pit*130,171+grain*2+pit*80,237-pit*70)
 height.push(grain*.009-pit*.65)
 }
 }}
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
 let at=(x,y)=>height[((j+y+n)%n)*n+(i+x+n)%n],x=at(-1,0)-at(1,0),y=at(0,-1)-at(0,1),s=127/Math.hypot(x,y,1)
 normal.push(128+x*s,128+y*s,128+s)
 }
 for(let [key,pixels] of Object.entries({Diffuse:color,arm,nor_gl:normal}))files[name+'-'+key]=encode(pixels)
 }
 return files
}
