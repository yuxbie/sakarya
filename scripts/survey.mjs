import {writeFileSync} from 'node:fs'
export function sheet(f){
 const pts=f.pts.slice(0,-1)
 const cx=pts.reduce((s,p)=>s+p[0],0)/pts.length,cy=pts.reduce((s,p)=>s+p[1],0)/pts.length
 const xy=pts.map(([x,y])=>[400+15*(x-cx),400+15*(y-cy)])
 const edges=xy.map(([x,y],i)=>{
 const [X,Y]=xy[(i+1)%xy.length],dx=X-x,dy=Y-y,len=Math.hypot(dx,dy),u=-dy/len,v=dx/len
 let angle=Math.atan2(dy,dx)*180/Math.PI
 if(angle>90)angle-=180
 if(angle< -90)angle+=180
 const a=(X+x)/2+u*57,b=(Y+y)/2+v*57
 return `<path d="M${x},${y}l${u*46},${v*46} M${X},${Y}l${u*46},${v*46} M${x+u*37},${y+v*37}l${dx},${dy}" stroke="#8a988f" fill="none"/>
 <circle cx="${x}" cy="${y}" r="5" fill="#db7135"/><text x="${x+(400-x)*.14}" y="${y+(400-y)*.14+5}" text-anchor="middle">${'ABCD'[i]}</text>
 <text x="${a}" y="${b+5}" text-anchor="middle" transform="rotate(${angle} ${a} ${b})">${(len/15).toFixed(2).replace('.',',')} m</text>`
 }).join('')
 writeFileSync('build/Orhan.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 840" width="800" height="840" font-family="Segoe UI, sans-serif" font-size="16" fill="#203937">
 <rect width="800" height="840" fill="#f5f4ee"/><text x="42" y="45" letter-spacing="3">SAKARYA   /   ADAPAZARI     01</text>
 <text x="40" y="91" font-size="34">Orhan Camii · OSM sınır çizimi</text>
 <text x="705" y="91">K ↑</text>
 <polygon points="${xy.join(' ')}" stroke="#225c53" stroke-width="2" fill="#d5e7dd"/>${edges}
 <path d="M45 676v12h150v-12 M120 676v12" stroke="#203937" stroke-width="2" fill="none"/>
 <text x="44" y="711">0</text><text x="115" y="711">5</text><text x="186" y="711">10 m</text>
 <text x="42" y="753" font-weight="bold">Saha ölçümü değildir. Uzunluklar yalnızca haritadaki çizgiye aittir.</text>
 <text x="42" y="782">OSM way 155248585 · v${f.version} · Yatay izdüşüm · Kot ve yükseklik bilinmiyor.</text>
 <text x="42" y="811">© OpenStreetMap contributors · ODbL 1.0 · openstreetmap.org/copyright</text></svg>`)
}
