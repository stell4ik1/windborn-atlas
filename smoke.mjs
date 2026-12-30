import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
const srv=spawn(process.execPath,['server.mjs'],{env:{...process.env,ATLAS_PORT:'4183',ATLAS_DB:':memory:'},stdio:['ignore','pipe','inherit']})
let browser
try{
await new Promise(ok=>srv.stdout.once('data',ok))
browser=await chromium.launch({channel:'msedge',headless:true})
let page=await browser.newPage({viewport:{width:1360,height:840}})
page.on('pageerror',e=>console.log(e.message))
page.on('console',m=>console.log(m.text().slice(0,150)))
await page.goto('http://127.0.0.1:4183/',{waitUntil:'domcontentloaded'})
await page.waitForSelector('form',{timeout:8000})
await page.waitForFunction(()=>document.querySelector('video').readyState>=2,null,{timeout:16000})
await page.getByText('Взять кадр').click()
await page.getByPlaceholder('Как называется в игре?').fill('Контроль')
await page.getByText('Сохранить карточку').click()
await page.getByText('Сохранено · версия 1').waitFor({timeout:5000})
await page.reload({waitUntil:'domcontentloaded'})
await page.locator('.record').click()
assert.equal(await page.locator('.source img').count(),1)
await page.locator('textarea').fill('Проверка')
await page.getByText('Сохранить карточку').click()
await page.getByText('Сохранено · версия 2').waitFor({timeout:5000})
let backup=await (await page.request.get('http://127.0.0.1:4183/backup')).json()
assert.equal(backup.history.length,1)
assert.equal(backup.entries[0].notes,'Проверка')
console.log('PASS',backup.entries[0].photo.length)
}finally{await browser?.close();srv.kill()}
