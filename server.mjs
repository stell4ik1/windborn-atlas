import { Hono } from 'hono'
import {serve} from '@hono/node-server'
import {build} from 'esbuild'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,createReadStream,existsSync,statSync} from 'node:fs'
import {Readable} from 'node:stream'
import {fileURLToPath} from 'node:url'
import {randomUUID} from 'node:crypto'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const port=Number(process.env.ATLAS_PORT||4177),host='127.0.0.1:'+port
const video=process.env.ATLAS_VIDEO||(existsSync('video.local')?readFileSync('video.local','utf8').trim():'gameplay.mp4')
const db=new DatabaseSync(process.env.ATLAS_DB||'atlas.sqlite')
db.exec('CREATE TABLE IF NOT EXISTS entries(id TEXT PRIMARY KEY,rev INTEGER,data TEXT); CREATE TABLE IF NOT EXISTS history(id TEXT,rev INTEGER,data TEXT);')
const bundle=(await build({entryPoints:['site.tsx'],bundle:true,minify:true,write:false,jsx:'automatic'})).outputFiles[0].contents
const app=new Hono()
app.use('*',async(c,next)=>{
 const h=c.req.header()
 if(h.host!==host||h.origin&&h.origin!=='http://'+host||['cross-site','same-site'].includes(h['sec-fetch-site']))return c.text('Forbidden',403)
 c.header('Content-Security-Policy',"default-src 'self'; img-src 'self' data: blob: https://windlands.su/img/map7/; style-src 'self' 'unsafe-inline'; media-src 'self' blob:; frame-ancestors 'none'")
 c.header('Cache-Control','no-store')
 await next()
})
app.get('/',c=>c.html('<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WindBorn · Атлас</title><link rel="stylesheet" href="/style.css"><div id="root"></div><script src="/site.js"></script></html>'))
app.get('/site.js',c=>c.body(bundle,200,{'Content-Type':'text/javascript'}))
app.get('/style.css',c=>c.body(readFileSync('style.css'),200,{'Content-Type':'text/css'}))
app.get('/logo.png',c=>c.body(readFileSync('preview/wb_wings.png'),200,{'Content-Type':'image/png'}))
app.get('/video',c=>{
 if(!existsSync(video))return c.notFound()
 const size=statSync(video).size, range=c.req.header('range'),m=/^bytes=(\d+)-(\d*)$/.exec(range||'')
 const start=m?Number(m[1]):0,end=m?Math.min(size-1,m[2]?Number(m[2]):start+4194303):size-1
 if(start>end)return c.text('',416)
 const headers={'Accept-Ranges':'bytes','Content-Type':'video/mp4','Content-Length':String(end-start+1)}
 if(m)headers['Content-Range']='bytes '+start+'-'+end+'/'+size
 return new Response(Readable.toWeb(createReadStream(video,{start,end})),{status:m?206:200,headers})
})
for(const path of ['world/index.html','world/map.js','world/zones.js','world/world.png',...[425,973,1184,1187,1197,1198,1199,1200,1212,1217,1844,1848,1931].map(n=>'map-review/'+n+'.png')]){
 app.get('/'+path,c=>{
  if(!existsSync(path))return c.notFound()
  if(path.endsWith('.html')){
   const frames=existsSync('map-review/425.png')
   return c.html(readFileSync(path,'utf8').replace('<html lang="ru">','<html lang="ru" data-frames="'+frames+'">'))
  }
  return c.body(readFileSync(path),200,{'Content-Type':path.endsWith('.png')?'image/png':'text/javascript; charset=utf-8'})
 })
}
const rows=()=>db.prepare('SELECT data FROM entries ORDER BY rowid DESC').all().map(x=>JSON.parse(x.data))
app.get('/api',c=>c.json(rows()))
app.get('/backup',c=>{c.header('Content-Disposition','attachment; filename="WindBorn-'+new Date().toISOString().slice(0,10)+'.json"');return c.json({version:1,entries:rows(),history:db.prepare('SELECT data FROM history').all().map(x=>JSON.parse(x.data))})})
app.post('/api',async c=>{
 if(c.req.header('content-type')!=='application/json')return c.text('JSON',400)
 const x=await c.req.json()
 if(!x.name?.trim()||!x.category||JSON.stringify(x).length>4000000)return c.text('Проверь название и размер изображения',400)
 const old=x.id&&db.prepare('SELECT * FROM entries WHERE id=?').get(x.id)
 if(x.id&&old?.rev!==x.rev)return c.text('Версия изменилась. Обнови страницу.',409)
 const data={...x,id:old?.id||randomUUID(),rev:(old?.rev||0)+1,updated:new Date().toISOString()}
 db.exec('BEGIN IMMEDIATE')
 try{
 if(old)db.prepare('INSERT INTO history VALUES (?,?,?)').run(old.id,old.rev,old.data)
 db.prepare('INSERT OR REPLACE INTO entries VALUES (?,?,?)').run(data.id,data.rev,JSON.stringify(data))
 db.exec('COMMIT')
 }catch(e){db.exec('ROLLBACK');throw e}
 return c.json(data)
})
serve({fetch:app.fetch,hostname:'127.0.0.1',port},()=>console.log('http://'+host))
