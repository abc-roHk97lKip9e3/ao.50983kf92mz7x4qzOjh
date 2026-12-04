// Reine Logik ohne DOM (testbar). Wird im Browser als window.L bereitgestellt.
const L=(()=>{
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse=s=>new Date(s+'T12:00');
const mins=t=>{const[h,m]=t.split(':').map(Number);return h*60+m};
const DEF=()=>({v:1,todos:[],events:[],habits:[],logs:{},lv:{},pages:[],settings:{mS:'06:00',mE:'11:00',dE:'17:00',eE:'22:00',theme:'dark',accent:'#4d7cff',fs:16,radius:10,dens:'2',fields:true,border:true,fo:60,cur:true,panel:true,streak:true,del:true,no:100,bgFade:85,bgBlur:0,cBg:'',cTx:'',cMu:'',cLn:'',cFld:'',progMiss:'#ff6b5e',bgZoom:100,bgX:50,bgY:50,look:'classic',startv:'home',navHome:true,hOrder:'hello,progress,next,habits,week,todos,quick,note,count',hOff:'week,todos,note,count',hName:'',hNote:'',hCdT:'',hCdD:'',glass:false,gblur:16,showSub:true,h1s:44,navh:56,navfs:11,navCal:true,navProg:true,names:{m:'Morgens',d:'Mittags',e:'Abends',free:'Ohne Zeit',always:'Immer'},titles:{day:'Heute',cal:'Kalender',prog:'Fortschritt',more:'Mehr'},subs:{home:'',day:'',cal:'Punkte markieren Tage mit Einträgen.',prog:'Wähle eine Gewohnheit und sieh, wie konsequent du bist.',more:'Alles lässt sich anpassen. Änderungen gelten sofort.'},navl:{home:'Start',day:'Tag',cal:'Kalender',prog:'Fortschritt',more:'Mehr'}}});
// Blockgrenzen müssen streng aufsteigend sein: Start Morgens < Ende Morgens < Ende Mittags < Ende Abends
const checkBlocks=s=>{const a=[s.mS,s.mE,s.dE,s.eE].map(mins);return a.every((x,i)=>!i||x>a[i-1])};
// Zuordnung: Uhrzeit hat Vorrang vor Block. Zeiten außerhalb der Blöcke landen im nächstgelegenen (vor Start: Morgens, nach Ende: Abends).
const blockOf=(it,s)=>it.time?(mins(it.time)<mins(s.mE)?'m':mins(it.time)<mins(s.dE)?'d':'e'):(it.block||null);
const due=(h,date)=>{if(date<h.from)return false;const w=parse(date).getDay();
 return h.repeat==='weekdays'?w>0&&w<6:h.repeat==='weekly'?w===parse(h.from).getDay():true};
const done=(S,h,date)=>(S.logs[h.id]||[]).includes(date);
// Streak: nur an fälligen Tagen; ein noch offener heutiger Tag bricht die Serie nicht.
function streak(S,h,today){let n=0,d=parse(today);for(let i=0;i<400;i++,d.setDate(d.getDate()-1)){const s=iso(d);
 if(!due(h,s))continue;if(done(S,h,s))n++;else if(s!==today)break}return n}
const byTime=(a,b)=>(a.time?0:1)-(b.time?0:1)||(a.time||'').localeCompare(b.time||'')||a.title.localeCompare(b.title);
function agenda(S,date){const g={m:[],d:[],e:[],free:[],always:[]};
 const put=(it,kind)=>{const b=blockOf(it,S.settings);(b?g[b]:kind==='habit'?g.always:g.free).push({kind,it})};
 S.todos.filter(t=>t.date===date).forEach(t=>put(t,'todo'));
 S.events.filter(e=>e.date===date).forEach(e=>put(e,'event'));
 S.habits.filter(h=>due(h,date)).forEach(h=>put(h,'habit'));
 for(const k in g)g[k].sort((a,b)=>byTime(a.it,b.it));return g}
const hasItems=(S,date)=>S.todos.some(t=>t.date===date)||S.events.some(e=>e.date===date)||S.habits.some(h=>due(h,date));
// Tagesstatistik: erledigbare Einträge (To-dos, Gewohnheiten), Fortschritt und nächster Eintrag mit Uhrzeit (nowMin=null: kein Zeitfilter, z. B. für andere Tage)
function stats(S,date,nowMin){const g=agenda(S,date),all=[...g.m,...g.d,...g.e,...g.free,...g.always],isDone=x=>x.kind==='habit'?done(S,x.it,date):x.kind==='todo'&&x.it.done;
 const c=all.filter(x=>x.kind!=='event'),next=all.filter(x=>x.it.time&&!isDone(x)&&(nowMin==null||mins(x.it.time)>=nowMin)).sort((a,b)=>a.it.time.localeCompare(b.it.time))[0]||null;
 return{total:c.length,done:c.filter(isDone).length,next}}
const level=(S,h,date)=>(S.lv&&S.lv[h.id]&&S.lv[h.id][date])??null;
// Zustand eines Tages für eine Gewohnheit: none (nicht fällig) | done | miss (vergangen, offen) | pending (heute, offen) | future
const dayState=(S,h,date,today)=>!due(h,date)?'none':done(S,h,date)?'done':date>today?'future':date===today?'pending':'miss';
// Kennzahlen: aktuelle und beste Serie (nur fällige Tage), Gesamtzahl, Quote der letzten 30 Tage (heutiger offener Tag zählt nicht)
function habitStats(S,h,today){const end=parse(today),cut=new Date(end);cut.setDate(cut.getDate()-29);let best=0,run=0,total=0,dueN=0,doneN=0;
 for(const d=parse(h.from);d<=end;d.setDate(d.getDate()+1)){const s=iso(d);if(!due(h,s))continue;const dn=done(S,h,s);
  if(dn){run++;total++;best=Math.max(best,run)}else if(s!==today)run=0;if(d>=cut&&(dn||s!==today)){dueN++;if(dn)doneN++}}
 return{cur:streak(S,h,today),best,total,rate:dueN?Math.round(doneN/dueN*100):null}}
// ---- Datenbereinigung: macht jede geladene oder importierte Datei sicher (Typen, Wertebereiche, Formate) ----
const rD=/^\d{4}-\d{2}-\d{2}$/,rT=/^([01]\d|2[0-3]):[0-5]\d$/,rI=/^[\w-]{1,40}$/,rC=/^#[0-9a-f]{6}$/i,str=(v,n=140)=>typeof v==='string'?v.trim().slice(0,n):'',arr=a=>Array.isArray(a)?a:[];
const WGI=['hello','progress','next','habits','week','todos','quick','note','count'],STR={hName:20,hNote:140,hCdT:40},PTY=['notes','list','counter','timer'];
const CL={fs:[10,28],radius:[0,40],fo:[0,100],no:[0,100],bgFade:[0,95],bgBlur:[0,40],bgZoom:[100,300],bgX:[0,100],bgY:[0,100],gblur:[0,40],h1s:[24,72],navh:[40,80],navfs:[9,18]},OBJ=['names','titles','subs','navl'],TM=['mS','mE','dE','eE'];
function cleanSettings(ss){const D=DEF().settings,s={...D};
 for(const k in D){const dv=D[k],v=ss[k];
  if(OBJ.includes(k)){s[k]={...dv};if(v&&typeof v==='object')for(const n in dv)if(typeof v[n]==='string'&&(v[n].trim()||k==='subs'))s[k][n]=v[n].trim().slice(0,k==='subs'?90:20)}
  else if(k in STR){if(typeof v==='string')s[k]=v.trim().slice(0,STR[k])}
  else if(typeof dv==='number'){if(typeof v==='number'&&isFinite(v))s[k]=Math.min(CL[k][1],Math.max(CL[k][0],v))}
  else if(typeof dv==='boolean'){if(typeof v==='boolean')s[k]=v}
  else if(typeof v==='string'){const ok=TM.includes(k)?rT.test(v):k==='theme'?v==='light'||v==='dark':k==='look'?['classic','glass','v2'].includes(v):k==='hCdD'?(v===''||rD.test(v)):k==='startv'?v==='home'||v==='day':k==='hOrder'||k==='hOff'?/^[a-z,]*$/.test(v)&&v.length<100:k==='dens'?['1','2','3'].includes(v):(v===''&&/^c[A-Z]/.test(k))||rC.test(v);if(ok)s[k]=v}}
 {const ids=[...new Set(s.hOrder.split(',').filter(x=>WGI.includes(x)))];WGI.forEach(x=>{if(!ids.includes(x))ids.push(x)});s.hOrder=ids.join(',');s.hOff=[...new Set(s.hOff.split(',').filter(x=>WGI.includes(x)))].join(',')}
 if(!checkBlocks(s))TM.forEach(k=>s[k]=D[k]);return s}
const int=(v,a,b,d)=>Number.isFinite(v)?Math.min(b,Math.max(a,Math.round(v))):d;
function cleanPages(a){return arr(a).filter(x=>x&&typeof x==='object'&&typeof x.id==='string'&&rI.test(x.id)&&PTY.includes(x.type)).slice(0,8).map(x=>({id:x.id,type:x.type,name:str(x.name,24)||'Seite',nav:!!x.nav,target:int(x.target,1,99999,8),unit:str(x.unit,10),step:int(x.step,1,1000,1),min:int(x.min,1,180,25),
 items:arr(x.items).filter(i=>i&&typeof i.id==='string'&&rI.test(i.id)&&str(i.text,200)).slice(0,500).map(i=>({id:i.id,text:str(i.text,200),done:!!i.done})),
 days:Object.fromEntries(Object.entries(x.days&&typeof x.days==='object'?x.days:{}).filter(([d,n])=>rD.test(d)&&Number.isFinite(n)&&n>=0).map(([d,n])=>[d,Math.min(1e6,Math.round(n))]))}))}
function clean(raw){const r=raw&&typeof raw==='object'?raw:{},s=cleanSettings(r.settings&&typeof r.settings==='object'?r.settings:{}),ok=x=>x&&typeof x==='object'&&typeof x.id==='string'&&rI.test(x.id)&&str(x.title),
 tb=x=>({time:rT.test(x.time)?x.time:'',block:['m','d','e'].includes(x.block)?x.block:''});
 const o={v:1,settings:s,
  todos:arr(r.todos).filter(x=>ok(x)&&rD.test(x.date)).map(x=>({id:x.id,title:str(x.title,90),date:x.date,...tb(x),done:!!x.done})),
  events:arr(r.events).filter(x=>ok(x)&&rD.test(x.date)&&rT.test(x.time)).map(x=>({id:x.id,title:str(x.title,90),date:x.date,time:x.time,end:rT.test(x.end)&&x.end>x.time?x.end:'',note:str(x.note)})),
  habits:arr(r.habits).filter(x=>ok(x)&&rD.test(x.from)).map(x=>({id:x.id,title:str(x.title,90),from:x.from,repeat:['daily','weekdays','weekly'].includes(x.repeat)?x.repeat:'daily',...tb(x),color:rC.test(x.color)?x.color:s.accent,levels:arr(x.levels).filter(l=>l&&str(l.n)).slice(0,5).map(l=>({n:str(l.n,14),c:rC.test(l.c)?l.c:'#888888'}))})),logs:{},lv:{},pages:cleanPages(r.pages)};
 for(const h of o.habits){o.logs[h.id]=[...new Set(arr(r.logs&&r.logs[h.id]).filter(d=>rD.test(d)))];o.lv[h.id]={};const m=r.lv&&r.lv[h.id];
  if(m&&typeof m==='object')for(const d in m)if(rD.test(d)&&Number.isInteger(m[d])&&m[d]>=0&&m[d]<h.levels.length)o.lv[h.id][d]=m[d]}
 return o}
return{clean,level,dayState,habitStats,stats,pad,iso,parse,mins,DEF,checkBlocks,blockOf,due,done,streak,agenda,hasItems}})();
if(typeof module!=='undefined')module.exports=L;
