const data=[
['world','Весь материк','Обзор','На востоке видны зоны 9–13 и 10–14, на западе — 78–81 и 86–89. Для деталей выбери кадр слева.'],
[425,'Стартовая Долина','07:04','Вепрь и Малый волк 2–5. Видны граница выделенной области, NPC и озеро с рыбалкой 0–6.'],
[973,'Восток','16:12','Увеличенный участок. Виден переход от зоны 2–5 к зонам 10–13 и 13–17.'],
[1184,'Осенний лес','19:43','Ворона и Глумкин 42–46. Подсказка показывает расстояние и время бега.'],
[1187,'Долина · 36–42','19:46','Зубоцвет, Вепрь и Бешеный вепрь 36–40, Матёрый вепрь 38–42. Внизу отдельно показана особая добыча.'],
[1197,'Нефритовый змей','19:56','35–40. В списке мобов поблизости. Сравни подсветку с другими мобами на этом же участке.'],
[1198,'Холмовой огр','19:57','36–42. Области подсветки уходят далеко за пределы выбранной точки.'],
[1199,'Пугало','19:58','37–41. Несколько раздельных областей на востоке и западе.'],
[1200,'Глумкин','19:59','37–41 в списке рядом с Долиной. В Осеннем лесу виден другой диапазон для того же названия.'],
[1212,'Бешеный вепрь','20:11','36–40. Список местных мобов и подсветка при наведении.'],
[1217,'Поиск пути','20:16','Игра сообщает «Путь не найден» и предлагает повторить поиск.'],
[1844,'Север и боссы','30:43','Ледяная виверна, Горный дракон, Древний волк. Красные значки отделены от подписей уровней.'],
[1848,'Запад · Болото','30:47','Комариный рой и Жабоглот 75–79, Жабоглот-вожак 77–81. Подсказка под курсором относится к Болоту, открытая панель слева — к Долине.'],
[1931,'Своя метка','32:10','X 3597, Z −3221. Можно изменить название и цвет, убрать метку или выбрать «Бежать сюда».']]
const el=id=>document.getElementById(id),map=el('map'),stage=el('stage')
const mini=el('mini'),box=el('box'),items=el('items'),pointers=new Map()
let w=1,h=1,base=1,frame=0,worldView=null,current=0,loaded=false
let cam={x:0,y:0,z:1},target={...cam}
const limit=(v,min,max)=>Math.max(min,Math.min(max,v))
const home=()=>({x:map.naturalWidth/2,y:map.naturalHeight/2,z:1})
function clamp(a){
 a.z=limit(a.z,1,30)
 a.x=limit(a.x,0,map.naturalWidth)
 a.y=limit(a.y,0,map.naturalHeight)
 return a
}
function draw(){
 const k=base*cam.z
 map.style.transform='translate3d('+(w/2-cam.x*k)+'px,'+(h/2-cam.y*k)+'px,0) scale('+k+')'
 el('factor').textContent=Number(cam.z.toFixed(1))+'×'
 el('plus').disabled=target.z>=30;el('minus').disabled=target.z<=1
 if(!current)renderLayers(k,w/2-cam.x*k,h/2-cam.y*k)
 mini.hidden=cam.z<1.04||!items.hidden
 const mw=map.naturalWidth,mh=map.naturalHeight
 const l=Math.max(0,cam.x-w/2/k),t=Math.max(0,cam.y-h/2/k)
 Object.assign(box.style,{left:l/mw*100+'%',top:t/mh*100+'%',width:(Math.min(mw,cam.x+w/2/k)-l)/mw*100+'%',height:(Math.min(mh,cam.y+h/2/k)-t)/mh*100+'%'})
}
function tick(){
 frame=0
 const d=matchMedia('(prefers-reduced-motion: reduce)').matches?1:.26
 const z=cam.z+(target.z-cam.z)*d
 for(const p of ['x','y'])cam[p]+=(target[p]-cam[p])*d*target.z/z
 cam.z=z
 if(Math.abs(z-target.z)+Math.abs(cam.x-target.x)+Math.abs(cam.y-target.y)<.003)cam={...target}
 else frame=requestAnimationFrame(tick)
 draw()
}
function go(a,instant=false){
 if(!loaded)return
 target=clamp(a)
 if(instant){cancelAnimationFrame(frame);frame=0;cam={...target};draw()}
 else if(!frame)frame=requestAnimationFrame(tick)
}
function zoom(f,x=w/2,y=h/2){
 const z=limit(target.z*f,1,30)
 if(z===1&&f<1)return go(home())
 const delta=(1/target.z-1/z)/base
 go({x:target.x+(x-w/2)*delta,y:target.y+(y-h/2)*delta,z})
}
function measure(){
 w=stage.clientWidth;h=stage.clientHeight
 if(!loaded)return
 base=Math.min(w/map.naturalWidth,h/map.naturalHeight);draw()
}
new ResizeObserver(measure).observe(stage)
const point=e=>{const r=stage.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
stage.addEventListener('wheel',e=>{
 e.preventDefault()
 const units=e.deltaMode===1?16:e.deltaMode===2?h:1
 zoom(Math.exp(-limit(e.deltaY*units,-240,240)*(e.ctrlKey?.008:.0024)),...point(e))
},{passive:false})
function gesture(){
 const [a,b]=pointers.values()
 return b?[(a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))]:[...a,1]
}
stage.onpointerdown=e=>{
 if(!loaded||e.button>1)return
 closeMenu();stage.focus({preventScroll:true});go({...cam},true)
 stage.setPointerCapture(e.pointerId);pointers.set(e.pointerId,point(e));stage.classList.add('drag')
}
stage.onpointermove=e=>{
 if(!pointers.has(e.pointerId))return
 const [x,y,r]=gesture();pointers.set(e.pointerId,point(e))
 const [nx,ny,nr]=gesture(),z=limit(cam.z*nr/r,1,30)
 go({x:cam.x+(x-w/2)/base/cam.z-(nx-w/2)/base/z,y:cam.y+(y-h/2)/base/cam.z-(ny-h/2)/base/z,z},true)
}
stage.onlostpointercapture=stage.onpointercancel=stage.onpointerup=e=>{
 pointers.delete(e.pointerId);if(!pointers.size)stage.classList.remove('drag')
}
stage.ondblclick=e=>zoom(e.shiftKey?.5:2,...point(e))
el('fit').onclick=()=>go(home())
el('plus').onclick=()=>zoom(1.5)
el('minus').onclick=()=>zoom(1/1.5)
mini.onpointerdown=e=>{mini.setPointerCapture(e.pointerId);relocate(e)}
mini.onpointermove=e=>{if(mini.hasPointerCapture(e.pointerId))relocate(e)}
function relocate(e){
 const r=mini.getBoundingClientRect()
 go({x:(e.clientX-r.left)/r.width*map.naturalWidth,y:(e.clientY-r.top)/r.height*map.naturalHeight,z:target.z},true)
}
el('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
el('full').hidden=!document.fullscreenEnabled
window.onkeydown=e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return
 const keys={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}
 if(e.key==='Escape')return closeMenu()
 if(e.target.tagName==='INPUT')return
 if(keys[e.key]){const [x,y]=keys[e.key];go({x:target.x+x*95/base/target.z,y:target.y+y*95/base/target.z,z:target.z})}
 else if(e.key==='+'||e.key==='=')zoom(1.5)
 else if(e.key==='-')zoom(1/1.5)
 else if(e.key==='Home'||e.key==='0')go(home())
 else return
 e.preventDefault()
}
function closeMenu(){items.hidden=true;if(loaded)draw()}
function show(i,view){
 if(current===0&&loaded&&i)worldView={...target}
 closeMenu();current=i
 const [id,label,time,desc]=data[i]
 el('title').textContent=label;el('caption').textContent=i?time+' · '+desc:'Тяни карту мышью, крути колесо или разведи два пальца. Двойной щелчок приближает.'
 el('back').hidden=!i;stage.classList.toggle('world',!i)
 el('mobs').hidden=el('layers').hidden=!!i
 if(!i)info()
 if(map.dataset.id===String(id)&&loaded){go(view||home());return}
 loaded=false;cancelAnimationFrame(frame);frame=0;mini.hidden=true
 clearTimeout(timer);tiles.replaceChildren();marks.replaceChildren()
 map.onload=()=>{loaded=true;cam=target=view||home();measure();go({...cam},true);if(!i)info()}
 map.onerror=()=>{
  if(!i&&!offline){offline=true;mini.firstElementChild.src=map.src='world.png'}
  else el('caption').textContent='Не удалось загрузить карту'
 }
 map.dataset.id=id;map.alt=label
 mini.firstElementChild.referrerPolicy='no-referrer'
 mini.firstElementChild.src=map.src=i?'../map-review/'+id+'.png':offline?'world.png':source+'z0/0_0.webp'
}
el('back').onclick=()=>show(0,worldView)
const regions=[['Весь материк',550,530,1],['Стартовая Долина',899,655,10],['Север · Ледяная виверна',435,155,3],['Запад · Гидра',290,595,3],['Восток · Древний волк',768,269,3],['Юг · Фараон',325,801,3],['Юго-восток · Король вепрей',730,715,3]]
function menu(mode){
 if(!items.hidden&&items.dataset.mode===mode)return closeMenu()
 items.dataset.mode=mode;items.hidden=false;mini.hidden=true;items.replaceChildren()
 if(mode==='mobs'||mode==='layers')return options(mode)
 const entries=mode==='regions'?regions:data
 entries.forEach((a,i)=>{
  const b=document.createElement('button')
  b.textContent=mode==='regions'?a[0]:a[1]
  if(mode==='frames'){let s=document.createElement('small');s.textContent=a[2];b.append(s);if(i===current)b.className='active'}
  b.onclick=()=>mode==='regions'?show(0,a[3]===1?null:{...project(a[1],a[2]),z:a[3]}):show(i)
  items.append(b)
 })
}
el('regions').onclick=()=>menu('regions');el('frames').onclick=()=>menu('frames')
if(location.protocol==='file:')el('editor').href='http://127.0.0.1:4177/'
const source='https://windlands.su/img/map7/',tiles=el('tiles'),marks=el('marks')
let offline=false,timer,selected=null
const visible={boss:true,level:true}
const project=(x,y)=>offline?{x,y}:{x:(.52*x-26.6)*1024/533,y:(.52*y-3)*1024/533}
const bosses=[[97,146,'Горный дракон'],[283,89,'Ледяная виверна'],[503,172,'Древний волк'],[461,212,'Всадник без головы'],[556,210,''],[513,233,'Девятихвостая лиса'],[194,390,'Гидра'],[476,462,'Король вепрей'],[330,503,'Вождь орков'],[211,524,'Фараон']]
const levels=[[369,112,'64–67'],[495,112,'51–55'],[432,185,'46–49'],[178,203,'74–79'],[305,203,'62–67'],[116,294,'78–81'],[242,294,'67–71'],[369,294,'43–48'],[495,294,'26–31'],[622,294,'21–26'],[52,385,'86–89'],[178,367,'73–78'],[305,385,'53–58'],[432,385,'24–27'],[558,385,'9–13'],[116,476,'76–79'],[242,476,'65–69'],[369,476,'39–44'],[495,494,'23–27'],[622,476,'10–14'],[178,566,'75–80'],[305,566,'53–58'],[432,566,'38–42'],[558,566,'25–29'],[369,660,'54–57']]
function renderLayers(k,left,top){
 const size=1024*k
 function place(img){
  const side=size/img.dataset.n
  Object.assign(img.style,{left:left+side*img.dataset.x+'px',top:top+side*img.dataset.y+'px',width:side+.4+'px',height:side+.4+'px'})
 }
 for(const img of tiles.children)place(img)
 clearTimeout(timer)
 if(!offline)timer=setTimeout(()=>{
  const pixels=size*Math.min(2,devicePixelRatio)
  const z=pixels>4096?3:pixels>2048?2:pixels>1024?1:0
  const n=[0,4,8,20][z],side=size/n
  const old=new Map([...tiles.children].map(img=>[img.src,img]))
  for(let x=Math.max(0,Math.floor(-left/side));x<Math.min(n,(w-left)/side);x++)
   for(let y=Math.max(0,Math.floor(-top/side));y<Math.min(n,(h-top)/side);y++){
    const url=source+'z'+z+'/'+x+'_'+y+'.webp'
    if(old.delete(url))continue
    const img=new Image()
    img.referrerPolicy='no-referrer';img.decoding='async';img.alt=''
    Object.assign(img.dataset,{x,y,n});place(img)
    img.onerror=()=>img.remove();img.src=url;tiles.append(img)
   }
  for(const img of old.values())img.remove()
 },95)
 const overlay=!offline&&visible.level?levelOverlay(k,left,top):null
 let svg=overlay?.layer||''
 if(selected){
  const adjust=offline?'translate(51.154 5.769) scale(1.0009765625)':''
  svg+='<g transform="translate('+left+' '+top+') scale('+k+') '+adjust+'"><path fill-rule="evenodd" d="'+selected.d+'"/></g>'
 }
 const used=[]
 function labels(entries,boss){
  for(const [u,v,name] of entries){
   const p=project(u*1100/720,v*1100/720),x=left+p.x*k,y=top+p.y*k
   if(x<0||y<0||x>w||y>h)continue
   if(boss)svg+='<circle cx="'+x+'" cy="'+y+'" r="6" fill="#ad3021" stroke="#ffce98" stroke-width="2"/>'
   if(!name||boss&&cam.z<1.45)continue
   const cy=y-(boss?17:0),r=name.length*4.5
   if(used.some(a=>Math.abs(a.y-cy)<18&&Math.abs(a.x-x)<r+a.r))continue
   used.push({x,y:cy,r})
   svg+='<text class="'+(boss?'boss':'level')+'" x="'+x+'" y="'+(cy+5)+'">'+name+'</text>'
  }
 }
 if(!offline&&visible.boss)labels(bosses,true)
 if(overlay)labels(overlay.entries,false)
 marks.innerHTML='<svg>'+svg+'</svg>'
}
function button(parent,text,click,active=false){
 const b=document.createElement('button')
 b.textContent=text;b.onclick=click;b.classList.toggle('active',active);parent.append(b)
 return b
}
function info(){
 const caption=el('caption')
 el('mobs').classList.toggle('active',!!selected)
 el('title').textContent=selected?selected.name+' · '+selected.level:'Весь материк'
 caption.textContent=offline?'Резервная карта ЗБТ. ':''
 if(!selected){
  if(!offline&&visible.level){
   if(filterLevel)caption.append(tiers.some(t=>t.some(([,,s])=>{const [a,b]=s.split('–').map(Number);return a<=filterLevel&&filterLevel<=b}))?'Уровень '+filterLevel+' · ':'Нет данных для уровня '+filterLevel+' · ')
   caption.append(filterLevel>5?'Показаны подходящие подписи из ЗБТ.':'Уровни из ЗБТ · светлым контуром отмечена стартовая Долина.')
  }else caption.append('Тяни мышью, приближай колесом. Выбери моба, чтобы увидеть его зоны.')
  return
 }
 caption.append('Долина · примерные зоны по записи ЗБТ.')
 if(!el('frames').hidden)button(caption,'Сверить кадр',()=>show(data.findIndex(a=>a[0]===selected.frame)))
 button(caption,'Скрыть',()=>{selected=null;info();draw()})
}
function focusMob(m){
 selected=m
 m.d=m.paths.map(path=>'M'+path.join('L')+'Z').join('')
 const points=m.paths.flat(),xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
 const x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2
 const scale=.72*Math.min(w/(Math.max(...xs)-Math.min(...xs)),h/(Math.max(...ys)-Math.min(...ys)))
 closeMenu();info()
 go({x:offline?x*1.001+51:x,y:offline?y*1.001+6:y,z:scale/base})
}
function options(mode){
 if(mode==='layers'){
  if(offline){items.textContent='На резервной карте подписи встроены в кадр.';return}
  for(const [key,title] of [['boss','Боссы'],['level','Уровни зон']]){
   const b=button(items,title,()=>{visible[key]=!visible[key];update();info();draw()})
   function update(){b.textContent=title+(visible[key]?'   ✓':'   —');b.setAttribute('aria-pressed',visible[key])}
   update()
  }
  return
 }
 const q=document.createElement('input'),list=document.createElement('div')
 q.placeholder='Найти моба';q.type='search';items.append(q,list)
 q.oninput=()=>{
  list.replaceChildren()
  for(const m of sightings)if(m.name.toLowerCase().includes(q.value.trim().toLowerCase())){
   const b=button(list,m.name,()=>focusMob(m),selected===m)
   const s=document.createElement('small');s.textContent=m.level;b.append(s)
  }
  if(!list.childElementCount)list.textContent='В этой записи нет такой зоны'
 }
 q.oninput();q.focus()
}
el('mobs').onclick=()=>menu('mobs')
el('layers').onclick=()=>menu('layers')
// Coordinates in the 720px overview. Each row is transcribed from a video frame.
// Keep overview points in places where the recording never zoomed in.
const tiers=[levels]
function detailTier(previous,spacing,frames){
 const added=[]
 for(const [ox,oy,s,rows] of frames)for(const [v,u,step,line] of rows){
  line.split(' ').forEach((pair,i)=>{
   if(pair==='.')return
   added.push([ox+(u+i*step)*s,oy+v*s,pair.replace('-','–')])
  })
 }
 return added.concat(previous.filter(([x,y])=>!added.some(([a,b])=>Math.hypot(x-a,y-b)<spacing)))
}
tiers.push(detailTier(levels,59,[
 // 1183, 973
 [108,87,1,[
 [54,301,79,'58-61 49-53 47-51'],[66,66,78,'86-89 74-77 65-68'],
 [110,105,78.5,'73-77 63-67 54-58 45-48 39-43 36-39'],
 [167,66,78.5,'74-77 66-70 51-55 43-47 33-36 28-32'],
 [223,26,78.6,'78-81 67-72 53-57 42-47 31-35 . 18-22'],[235,419,0,'23-26'],
 [279,66,78.5,'71-76 58-63 46-50 33-37 23-26 10-13'],
 [336,26,78.6,'78-83 63-68 52-57 38-43 23-27 13-17 2-5'],
 [393,66,78.5,'71-76 59-64 44-47 31-35 20-25 11-14']]],
 // 1849 and 975
 [-174,244,.804,[[153,330,0,'84-87'],[365,379,98.3,'79-84 67-72 54-59 42-47'],[435,429,98,'76-80 62-65 52-56']]],
 [215,197,.804,[[424,290,98,'30-34 22-26 17-20']]],
 [0,0,1,[[660,369,0,'54-57']]]
]))
tiers.push(detailTier(tiers[1],34,[
 // 1845, north-west
 [-41,56,.517,[[32,651,96,'77-80 72-76'],[101,315,96,'86-90 86-90 . 75-78 70-73'],
 [170,363,96,'86-90 81-84 74-77 68-71 63-66'],[238,411,96,'82-85 75-78 67-70 62-65'],
 [307,459,96,'75-78 68-71 62-65 55-58'],[377,315,96,'85-88 76-79 69-73 63-66 54-58']]],
 // 422, eastern coast
 [368,317,.5,[[66,46,79,'. . 27-30 22-25 17-20 17-20'],
 [123,480,0,'13-16'],[179,46,79,'39-42 . 21-25 . .'],
 [235,85,79,'34-37 26-29 19-22 9-13 1-4'],[292,46,79,'. . 23-26 . 7-10'],
 [303,282,0,'14-18'],[349,85,79,'37-40 29-32 21-24 14-17 11-14 15-18'],
 [405,46,79,'42-45 35-38 28-31 22-25 18-21 17-20']]]
]))
tiers.push(detailTier(tiers[2],14,[
 // 425, starter valley
 [527,399,.14,[[75,91,91.5,'10-13 . 5-8 2-5 1-4'],[141,45,91.5,'11-14 . . 3-6 2-4 1-4'],
 [206,91,91.5,'9-12 7-10 . 2-5 . 2-5'],[272,45,91.5,'10-13 8-11 . 2-5 . 1-4'],
 [337,91,91.5,'9-12 . 5-8 . 2-5 2-6 6-9'],[403,45,91.5,'10-13 9-12 7-10 5-8 4-7 4-7 5-8 7-10']]],
 // 1915, 1931, 1181
 [415,219,.143,[[86,293,112,'39-43 39-42 38-41 36-40 36-39'],[167,237,112,'38-42 38-42 36-40 36-39 34-38'],[247,293,112,'37-41 36-39 35-38 34-37 33-36']]],
 [457,213,.069,[[44,319,109,'35-38 34-37 33-37 33-36 33-36'],[122,265,109,'35-38 34-37 33-37 33-36 32-35'],[201,319,109,'33-37 33-36 32-35 31-35 31-35'],[279,265,109,'33-37 . 31-34 31-34 31-34'],[358,319,109,'32-35 30-34 30-34 29-33 29-33'],[436,265,109,'31-35 30-34 30-33 29-33']]],
 [495,280,.069,[[37,333,109,'26-30 26-29 25-28 25-28 24-28'],[115,60,109,'28-31 26-30 26-30 26-29 25-29 24-28 24-27'],[193,115,109,'26-30 26-29 25-29 24-28 24-27 23-27 23-27'],[271,60,109,'26-30 25-29 25-28 24-27 . 23-26 22-26'],[349,115,109,'24-28 24-27 23-27 23-26 22-25 21-25 21-25'],[428,60,109,'25-28 24-27 23-27 23-26 22-25 21-24 20-24']]]
]))
// Starter valley traced from frame 424, aligned with the coastline in 973.
// Level labels are samples only. Do not infer territory borders from them.
const valley='M354 142 Q367 116 383 106 Q397 98 414 105 L438 118 Q450 125 458 147 L478 181 Q495 202 495 223 L494 276 Q492 302 478 319 Q465 336 440 340 Q428 341 413 332 L380 310 Q359 296 345 269 Q339 258 344 241 L358 203 Q363 183 355 162 Q351 150 354 142Z'
function levelOverlay(k,left,top){
 const scale=k*1100/720*.52*1024/533,o=project(0,0)
 const tier=cam.z<1.7?0:cam.z<3?1:cam.z<6?2:3
 const matches=([,,name])=>{const [lo,hi]=name.split('–').map(Number);return lo<=filterLevel&&filterLevel<=hi}
 const entries=filterLevel?(tiers.slice().reverse().find(t=>t.some(matches))||[]).filter(matches):tiers[tier]
 let layer=''
 if(!filterLevel||filterLevel<=5){
  const x=left+o.x*k+503*scale,y=top+o.y*k+384*scale
  layer='<path class="valley" transform="translate('+x+' '+y+') scale('+scale*.204+')" d="'+valley+'"/>'
 }
 return {entries,layer}
}

let filterLevel=0
const levelInput=el('levelFilter')
levelInput.oninput=()=>{
 filterLevel=Number(levelInput.value)||0
 if(filterLevel)visible.level=true
 closeMenu()
 if(loaded&&!current)info()
}
el('clearLevel').onclick=()=>{levelInput.value='';levelInput.oninput()}
el('frames').hidden=document.documentElement.dataset.frames==='false'
show(0)
