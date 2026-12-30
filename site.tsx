import {useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Sword,MapPin,Skull,BookOpen,Layers,Plus,Download,Camera,Clock,Search,Shield,Mountain,Route,Flame,ChevronRight,Save,Play,Check,Star,Video,ChevronLeft} from 'lucide-react'
const categories=['Споты','Маршруты','Предметы','Мобы','Боссы','Локации','Подземелья','Рецепты','Классы и билды','Заметки']
const icons=[MapPin,Route,Sword,Flame,Skull,Mountain,Shield,Layers,Star,BookOpen]
const fields=[['Уровни','Координаты X Y Z','Мобы','Добыча'],['Уровни','Регион','Начало','Конец'],['Уровень','Редкость','Характеристики','Где получить'],['Уровень','Здоровье','Координаты X Y Z','Добыча'],['Уровень','Здоровье','Локация','Добыча'],['Уровни','Координаты X Y Z'],['Уровни','Вход','Боссы','Награды'],['Результат','Ингредиенты'],['Класс','Уровни','Навыки','Снаряжение'],[]]
const blank=(category=categories[0])=>({category,name:'',notes:'',status:'Не проверено',attrs:{},links:[]})
const stamp=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
function App(){
 const [rows,setRows]=useState<any[]>([]),[x,set]=useState<any>(()=>JSON.parse(localStorage.draft||'null')||blank()),[filter,group]=useState(''),[q,search]=useState(''),[msg,tell]=useState(''),[busy,lock]=useState(false),[pos,time]=useState(0),[src,source]=useState('/video'),[file,filename]=useState('Minecraft 2026.12.28 - 23.29.37.03.mp4'),[err,error]=useState(false)
 const v=useRef<HTMLVideoElement>(null),dirty=useRef(!!localStorage.draft)
 useEffect(()=>{fetch('/api').then(r=>r.json()).then(setRows).catch(()=>tell('База недоступна'))},[])
 function change(p){let a={...x,...p};set(a);dirty.current=true;tell('');try{localStorage.draft=JSON.stringify(a)}catch{tell('Не удалось сохранить черновик. Сохрани карточку.')}}
 function open(a){if(dirty.current&&!confirm('Отменить несохранённые изменения?'))return;dirty.current=false;localStorage.removeItem('draft');set(a);tell('');if(a.file===file&&a.at!=null)seek(a.at)}
 function seek(t){let el=v.current;if(el){el.pause();el.currentTime=Math.max(0,t)}}
 async function save(e){e.preventDefault();if(busy)return;lock(true)
 try{const res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(x)})
 if(!res.ok)throw Error(await res.text());let a=await res.json();setRows([a,...rows.filter(b=>b.id!==a.id)]);set(a);group('');search('');dirty.current=false;localStorage.removeItem('draft');tell('Сохранено · версия '+a.rev)
 }catch(e){tell(e.message)}finally{lock(false)}}
 function capture(){const el=v.current;if(!el?.videoWidth)return;el.pause();let c=document.createElement('canvas');c.width=Math.min(1280,el.videoWidth);c.height=c.width*el.videoHeight/el.videoWidth;c.getContext('2d').drawImage(el,0,0,c.width,c.height);change({photo:c.toDataURL('image/jpeg',.86),file,at:el.currentTime})}
 let visible=rows.filter(a=>(!filter||a.category===filter)&&[a.name,a.notes,...Object.values(a.attrs)].join(' ').toLowerCase().includes(q.toLowerCase()))
 return <><header><img src="/logo.png"/><b>WindBorn</b><span>Атлас гильдии</span><em>Локальная база</em><a href="/backup"><Download/>Экспорт JSON</a></header>
 <div className="shell"><aside><button className="primary" onClick={()=>open(blank(filter||x.category))}><Plus/>Новая карточка</button>
 <a href="/world/index.html" target="_blank" rel="noopener" style={{padding:'16px 12px',whiteSpace:'nowrap'}}><MapPin/>Карта мира</a>
 <h4>Разделы</h4>{['',...categories].map((s,i)=>{let I=i?icons[i-1]:BookOpen;return <button key={s} className={filter===s?'active':''} onClick={()=>{group(s);search('')}}><I/>{s||'Все записи'}<small>{rows.filter(a=>!s||s===a.category).length}</small></button>})}</aside>
 <main><article><div className="bar"><h2><Video/>Запись игры</h2><label className="pick">Выбрать видео<input hidden type="file" accept="video/*" onChange={e=>{let f=e.target.files[0];if(f){if(src!='/video')URL.revokeObjectURL(src);source(URL.createObjectURL(f));filename(f.name);error(false)}}}/></label></div>
 <video ref={v} controls preload="metadata" src={src} onError={()=>error(true)} onTimeUpdate={()=>time(v.current.currentTime)}/>
 {err&&<p>Выбери запись Minecraft на компьютере.</p>}
 <div className="tools"><button onClick={()=>seek(pos-5)}><ChevronLeft/>5 с</button><button onClick={()=>seek(pos+5)}>5 с<ChevronRight/></button><button disabled={busy} onClick={()=>change({at:pos,file,photo:null})}><Clock/>{stamp(pos)}</button><button disabled={busy} className="gold" onClick={capture}><Camera/>Взять кадр</button></div>
 <div className="bar"><h2>{filter||'Все записи'}</h2><label className="search"><Search/><input placeholder="Найти запись" value={q} onChange={e=>search(e.target.value)}/></label></div>
 {!visible.length&&<p>{rows.length?'По этому запросу записей нет.':'Здесь появятся сохранённые карточки. Начни с названия и добавь момент из записи.'}</p>}
 {visible.map(a=><button className="record" key={a.id} onClick={()=>open(a)}>{a.photo?<img src={a.photo}/>:<BookOpen/>}<strong>{a.name}</strong><span>{a.category}</span>{a.at!=null&&<small>{stamp(a.at)}</small>}<ChevronRight/></button>)}</article>
 <form onSubmit={save}><fieldset disabled={busy}><div className="bar"><h2>{x.id?'Редактирование':'Новая карточка'}</h2>{dirty.current&&<small>Черновик</small>}</div>
 <div className="fields"><label>Раздел<select value={x.category} onChange={e=>change({category:e.target.value})}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
 <label>Статус<select value={x.status} onChange={e=>change({status:e.target.value})}><option>Не проверено</option><option>Проверено</option></select></label></div>
 <label>Название<input required maxLength={160} placeholder="Как называется в игре?" value={x.name} onChange={e=>change({name:e.target.value})}/></label>
 <div className="fields">{fields[categories.indexOf(x.category)].map(f=><label key={f}>{f}<input value={x.attrs[f]||''} onChange={e=>change({attrs:{...x.attrs,[f]:e.target.value}})}/></label>)}</div>
 <label>{x.category==='Маршруты'?'Этапы маршрута':'Комментарий'}<textarea placeholder="Добавь детали и советы для гильдии" value={x.notes} onChange={e=>change({notes:e.target.value})}/></label>
 {rows.some(a=>a.id!==x.id)&&<details><summary>Связанные записи ({x.links.length})</summary>{rows.filter(a=>a.id!==x.id).map(a=><label key={a.id}><input type="checkbox" checked={x.links.includes(a.id)} onChange={e=>change({links:e.target.checked?[...x.links,a.id]:x.links.filter(id=>id!==a.id)})}/>{a.name}</label>)}</details>}
 {x.at!=null&&<div className="source">{x.photo&&<a href={x.photo} download="windborn.jpg"><img src={x.photo}/></a>}<button type="button" onClick={()=>file===x.file?seek(x.at):tell('Открой видео '+x.file)}><Play/>{stamp(x.at)}</button><button type="button" onClick={()=>change({photo:null,file:null,at:null})}>Убрать</button></div>}
 <button className="primary" disabled={!x.name.trim()}><Save/>{busy?'Сохранение…':'Сохранить карточку'}</button>
 <output>{msg}</output></fieldset></form></main></div></>}
createRoot(document.querySelector('#root')).render(<App/>)
