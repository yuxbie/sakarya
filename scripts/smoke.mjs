import {readFileSync,writeFileSync} from 'node:fs'
const app=readFileSync('build/Sakarya.html','utf8')
const file='build/test.html'
const check=String.raw`
<script>
(async()=>{
 const el=id=>document.getElementById(id)
 const select=(id,value)=>{el(id).value=value;el(id).onchange()}
 const expect=(v,text)=>{if(!v)throw Error(text)}
 function change(){
 const n=document.querySelector('#params input[type=number]')
 n.value='0.87';n.onchange()
 }
 const files=[]
 const original=URL.createObjectURL
 URL.createObjectURL=blob=>{files.push(blob);return original.call(URL,blob)}
 HTMLAnchorElement.prototype.click=()=>{}
 el('lab').click()
 select('preset','0');expect(+document.querySelector('#params input[type=number]').value===.52,'preset')
 change()
 el('recipe').click()
 expect(files[0]?.size>0,'JSON')
 select('asset','blok')
 select('quality','1')
 expect(el('measure').textContent.includes('LOD 1'),'mid')
 select('asset','halka')
 expect(+document.querySelector('#params input[type=number]').value===.87,'history')
 el('reset').click()
 await el('import').onchange({target:{files:[files[0]]}})
 expect(+document.querySelector('#params input[type=number]').value===.87,'restore')
 select('quality','2')
 expect(el('measure').textContent.includes('LOD 2'),'far')
 el('mesh').click();el('mesh').click()
 select('sceneMode','sunset')
 await el('save').onclick()
 const bytes=await files.at(-1).arrayBuffer()
 const len=new DataView(bytes).getUint32(12,true)
 const meta=JSON.parse(new TextDecoder().decode(bytes.slice(20,20+len)))
 expect(meta.images.length===2,'maps')
 console.log('SMOKE PASS '+bytes.byteLength+' bytes')
})().catch(e=>console.error('SMOKE ERROR '+e.message))
</script>`
writeFileSync(file,app+check)
