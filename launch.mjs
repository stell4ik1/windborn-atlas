import {spawn} from 'node:child_process'
const url='http://127.0.0.1:4177'
async function ready(){
 try{return (await (await fetch(url)).text()).includes('WindBorn · Атлас')}catch{return false}
}
if(!await ready())await import('./server.mjs')
for(let i=0;i<50&&!await ready();i++)await new Promise(r=>setTimeout(r,150))
if(!await ready())throw Error('Не удалось запустить Атлас')
spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true})
