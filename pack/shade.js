import {Box3,Vector3} from 'three'

// Bake exposure to the upper hemisphere. A depth buffer per direction measures
// what fraction of the sky is visible, without ray casting per fragment.
export function shadeGeometry(model,settings,lod){
 const box=new Box3().setFromObject(model),center=box.getCenter(new Vector3())
 const radius=box.getSize(new Vector3()).length()/2
 const size=[192,112,80][lod],depth=new Float32Array(size*size)
 const meshes=model.children.filter(m=>m.name!=='glass'&&m.name!=='light').map(m=>{
 const {position,normal,color}=m.geometry.attributes
 return {type:m.name,p:position.array,n:normal.array,c:color.array,idx:m.geometry.index.array,screen:new Float32Array(position.array.length),samples:new Float32Array(position.count),hits:new Float32Array(position.count)}
 })
 const rays=[12,7,4][lod]
 for(let ray=0;ray<rays;ray++){
 const y=(ray+.5)/rays,r=Math.sqrt(1-y*y),a=ray*2.399963
 const x=Math.cos(a)*r,z=Math.sin(a)*r,scale=(size-4)/2/radius
 const u=new Vector3(z,0,-x).normalize().multiplyScalar(scale),v=new Vector3(x,y,z).cross(u)
 depth.fill(-Infinity)
 for(const {p,screen:s,idx} of meshes){
 for(let i=0;i<p.length;i+=3){
 const X=p[i]-center.x,Y=p[i+1]-center.y,Z=p[i+2]-center.z
 s[i]=X*u.x+Z*u.z+size/2;s[i+1]=X*v.x+Y*v.y+Z*v.z+size/2;s[i+2]=X*x+Y*y+Z*z
 }
 for(let i=0;i<idx.length;i+=3){
 const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3
 const ax=s[a],ay=s[a+1],bx=s[b]-ax,by=s[b+1]-ay,cx=s[c]-ax,cy=s[c+1]-ay,det=bx*cy-by*cx
 if(Math.abs(det)<.002)continue
 const xmin=Math.ceil(Math.min(ax,s[b],s[c])),xmax=Math.max(ax,s[b],s[c]),ymin=Math.ceil(Math.min(ay,s[b+1],s[c+1])),ymax=Math.max(ay,s[b+1],s[c+1])
 for(let j=ymin;j<=ymax;j++)for(let k=xmin;k<=xmax;k++){
 const f=((k-ax)*cy-(j-ay)*cx)/det,g=(bx*(j-ay)-by*(k-ax))/det
 if(f>=0&&g>=0&&f+g<=1){
 const h=s[a+2]*(1-f-g)+s[b+2]*f+s[c+2]*g
 if(h>depth[j*size+k])depth[j*size+k]=h
 }
 }
 }
 }
 for(const {n,screen:s,hits,samples,type} of meshes){
 for(let i=0,k=0;i<n.length;i+=3,k++){
 const weight=type==='leaf'?1:Math.max(.04,x*n[i]+y*n[i+1]+z*n[i+2])
 samples[k]+=weight
 const delta=depth[Math.round(s[i+1])*size+Math.round(s[i])]-s[i+2]
 if(delta>radius*2.3/size)hits[k]+=weight
 }
 }
 }
 const wear=settings.Eskime
 for(const {p,n,c,hits,samples,type} of meshes){
 for(let i=0,k=0;i<p.length;i+=3,k++){
 const y=Math.max(0,p[i+1]-box.min.y),x=p[i],z=p[i+2]
 const irregular=.5+.22*Math.sin(x*16+z*23+y*2)+.14*Math.cos(x*55-z*47+y*9)+.09*Math.sin(z*4+x*8)
 const dirt=wear*(.16+irregular*.84)*Math.exp(-y/Math.min(.65,radius*.28))
 const ao=1-(type==='leaf'?.61:.49)*hits[k]/samples[k]
 const falloff=.8+.2*Math.max(0,n[i+1])
 const brightness=ao*falloff*(1-.6*dirt)*(1+(irregular-.5)*wear*.24)
 for(let j=0;j<3;j++)c[i+j]=Math.min(1,Math.max(0,c[i+j]*brightness*(1-dirt*j*.12)))
 }
 }
}
