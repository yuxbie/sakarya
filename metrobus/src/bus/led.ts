// Each integer is the bit mask of one horizontal row.
// Six scan bands, double-width stems, narrow dotless I. No system font.
const glyphs: Record<string, number[]> = {
 A:[63,51,63,51,51,51], B:[62,51,62,51,51,62], C:[31,48,48,48,48,31],
 D:[62,51,51,51,51,62], E:[63,48,62,48,48,63], F:[63,48,62,48,48,48],
 G:[31,48,48,55,51,31], H:[51,51,63,51,51,51], I:[3,3,3,3,3,3],
 J:[15,3,3,3,51,30], K:[51,54,60,60,54,51], L:[24,24,24,24,24,31],
 M:[99,119,127,107,99,99], N:[51,59,63,55,51,51], O:[63,51,51,51,51,30],
 P:[62,51,62,48,48,48], Q:[30,51,51,51,54,29], R:[62,51,62,54,51,51],
 S:[63,48,56,14,3,62], T:[63,12,12,12,12,12], U:[51,51,51,51,51,30],
 V:[51,51,51,51,30,12], W:[99,99,107,127,119,99], X:[51,30,12,12,30,51],
 Y:[51,51,63,12,12,12], Z:[63,3,6,12,24,63],
 0:[30,51,55,59,51,30],1:[6,14,6,6,6,15],2:[62,3,15,60,48,63],
 3:[62,3,30,3,3,62],4:[6,14,30,54,63,6],5:[63,48,62,3,3,62],
 6:[31,48,62,51,51,30],7:[63,3,6,12,24,24],8:[30,51,30,51,51,30],9:[30,51,51,31,3,62],
 '-':[0,0,15,0,0,0],'.':[0,0,0,0,0,3],':':[0,3,0,0,3,0],
 '/':[3,6,12,12,24,48],'!':[3,3,3,3,0,3],'?':[30,51,6,12,0,12],
 '→':[0,4,62,63,6,4],'+':[0,12,63,12,12,0],'&':[28,54,28,55,54,27],
 '(': [3,6,6,6,6,3], ')':[6,3,3,3,3,6]
};
const bases:Record<string,string>={İ:'I',Ü:'U',Ö:'O',Ş:'S',Ç:'C',Ğ:'G'};
export const COLS=156,ROWS=20;
const FLAG=28,START=32,SPACE=COLS-2*START;
function inStar(x:number,y:number){
 const a=Math.atan2(y,-x),sector=Math.PI*2/5;
 const angle=Math.abs(a-sector*Math.round(a/sector));
 return Math.hypot(x,y)*Math.cos(angle-2*Math.PI/5)<=4.65*Math.cos(2*Math.PI/5);
}
export function matrix(message:string){
 const result=new Uint8Array(COLS*ROWS);
 for(let y=0;y<ROWS;y++)for(let x=0;x<FLAG;x++){
  const u=x+.5,v=y+.5-10;
  const moon=Math.hypot(u-11,v)<7.6 && Math.hypot(u-13.5,v)>6.1;
  const color=moon||inStar(u-20,v)?2:1;
  result[y*COLS+x]=result[y*COLS+x+COLS-FLAG]=color;
 }
 const chars=Array.from(message.normalize('NFC').toLocaleUpperCase('tr-TR').trim().replace(/\s+/g,' '));
 const shapes=chars.map(ch=>{
  const bits=glyphs[bases[ch]||ch]||glyphs['?'];
  return {ch,bits,w:ch===' '?4:Math.max(...bits).toString(2).length};
 });
 const letters=shapes.reduce((s,v)=>s+v.w,0);
 const gap=letters+2*(shapes.length-1)<=SPACE?2:1;
 // Reserve an unlit column between letters, even for an 18-character route.
 const room=SPACE-gap*Math.max(0,shapes.length-1);
 const scale=Math.min(1,room/Math.max(1,letters));
 let sum=0;
 const width=Math.round(letters*scale)+gap*Math.max(0,shapes.length-1);
 let left=Math.round((COLS-width)/2);
 for(const {ch,bits,w} of shapes){
  const size=Math.round((sum+w)*scale)-Math.round(sum*scale);
  sum+=w;
  for(let x=0;x<size && ch!==' ';x++){
   const index=Math.floor((x+.5)*w/size);
   const mask=1<<(w-1-index);
   for(let y=0;y<ROWS;y++){
    let lit=y>=4&&y<16&&(bits[(y-4)>>1]&mask)!==0;
    if(ch==='S'&&y>=8&&y<=11)lit=([56,28,14,7][y-8]&mask)!==0;
    if(ch==='N'&&y>=6&&y<14)lit=([59,59,63,63,55,55,51,51][y-6]&mask)!==0;
    if(y===1||y===2){
     if(ch==='İ')lit=true;
     if(ch==='Ü'||ch==='Ö')lit=index<2||index>=w-2;
     if(ch==='Ğ')lit=y===1?index===0||index===w-1:index>0&&index<w-1;
    }
    if((ch==='Ş'||ch==='Ç')&&(y===17||y===18))lit=index===(y===17?3:2)||index===2;
    if(lit)result[y*COLS+left+x]=2;
   }
  }
  left+=size+gap;
 }
 return result;
}

export function drawDisplay(c:HTMLCanvasElement,message:string){
 const pitch=8;
 if(c.width!==COLS*pitch||c.height!==ROWS*pitch){c.width=COLS*pitch;c.height=ROWS*pitch}
 const g=c.getContext('2d')!;
 const data=matrix(message);
 g.fillStyle='#070b0e';g.fillRect(0,0,c.width,c.height);
 // Alternate scan rows remain faintly visible, as in the photographed display.
 const colors=['#1b2024','#fa0b12','#eff7ff','#55070b','#4c5b75'];
 const sprites=colors.map((color,id)=>{
  const s=document.createElement('canvas');s.width=s.height=16;
  const t=s.getContext('2d')!;
  t.fillStyle=color;
  if(id){t.shadowBlur=1.8;t.shadowColor=color}
  t.beginPath();t.arc(8,8,id?3.35:2.95,0,2*Math.PI);t.fill();
  return s;
 });
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
  const i=data[y*COLS+x];
  g.drawImage(sprites[i&&y%2?i+2:i],x*pitch-4,y*pitch-4);
 }
}
