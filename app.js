const $=s=>document.querySelector(s),scr=$('#screen'),KEY='winos3';
const today=()=>L.iso(new Date()),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(s,o)=>new Intl.DateTimeFormat('de-DE',o).format(L.parse(s));
// ---- Speicher ----
function load(){let raw=null;try{raw=localStorage.getItem(KEY);if(!raw)return L.DEF();const d=JSON.parse(raw);if(d&&d.v===1)return L.clean(d)}catch(e){console.error('Laden fehlgeschlagen',e)}
 try{localStorage.setItem(KEY+'-defekt',raw)}catch{}recovered=true;return L.DEF()}
let recovered=false,warned=false,S=load(),view=S.settings.startv,sel=today(),month=sel.slice(0,7),type='todo';
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){if(!warned){warned=true;alert('Speichern fehlgeschlagen (Speicher voll oder Privatmodus). Exportiere bitte ein Backup.')}}}
// ---- Darstellung ----
const NM=k=>S.settings.names[k];
const subH=t=>S.settings.showSub?`<p class="sub">${esc(t)}</p>`:'<div style="height:20px"></div>',hd=k=>`<h1>${esc(S.settings.titles[k])}</h1>`+subH(S.settings.subs[k]);
function row(kind,it,date){
 const on=kind==='habit'?L.done(S,it,date):!!it.done,ev=kind==='event',lv=kind==='habit'?L.level(S,it,date):null,lvd=lv!=null&&it.levels&&it.levels[lv];
 const tm=it.time?(it.end?`${it.time}–${it.end}`:it.time):'';
 const sub=kind==='habit'?[lvd?esc(lvd.n):'',S.settings.streak?`Serie ${L.streak(S,it,today())}`:''].filter(Boolean).join(' · '):it.note?esc(it.note):'';
 return `<div class="it ${ev?'ev':''} ${on?'dn':''}"><button class="ck ${on?'on':''}" ${on&&kind==='habit'?`style="--ac:${lvd?lvd.c:it.color||S.settings.accent}"`:''} ${ev?'disabled':`data-ck="${kind}:${it.id}:${date}"`} aria-label="${ev?'Termin':on?'Als offen markieren':'Als erledigt markieren'}"><i></i></button>
 <div><span class="t">${esc(it.title)}</span>${sub?`<small>${sub}</small>`:''}</div><span class="tm">${tm}</span>
 <span></span><button class="del" data-del="${kind}:${it.id}" aria-label="${esc(it.title)} löschen">×</button></div>`}
function dayBody(date){
 const g=L.agenda(S,date),s=S.settings,r={m:[s.mS,s.mE],d:[s.mE,s.dE],e:[s.dE,s.eE]};
 const n=new Date(),nm=n.getHours()*60+n.getMinutes(),isT=date===today();
 const list=a=>a.map(x=>row(x.kind,x.it,date)).join('');
 const blocks=['m','d','e'].map(b=>`<section class="blk ${S.settings.cur&&isT&&nm>=L.mins(r[b][0])&&nm<L.mins(r[b][1])?'cur':''}"><div class="bh" data-open="${b}" role="button" tabindex="0"><h2>${esc(NM(b))}</h2><span>${r[b][0]}–${r[b][1]}</span></div>${g[b].length?list(g[b]):'<div class="none">Nichts geplant</div>'}</section>`).join('');
 return blocks+`<section class="blk"><div class="bh" data-open="free" role="button" tabindex="0"><h2>${esc(NM('free'))}</h2><span></span></div>${g.free.length?list(g.free):'<div class="none">Keine offenen To-dos ohne Zeit</div>'}</section>`
 +`<section class="blk sec"><div class="bh" data-open="always" role="button" tabindex="0"><h2>${esc(NM('always'))}</h2><span></span></div>${g.always.length?list(g.always):'<div class="none">Keine Gewohnheiten für diesen Tag</div>'}</section>`}
function panel(d=sel,force,hn){const n=new Date(),t=d===today(),s=L.stats(S,d,t?n.getHours()*60+n.getMinutes():null),p=s.total?Math.round(s.done/s.total*100):0;
 if(!s.total||(!force&&!S.settings.panel))return'';
 const nx=s.next?`<small>Als Nächstes</small><b><span class="tm">${s.next.it.time}</span>  ${esc(s.next.it.title)}</b>`:`<small>Als Nächstes</small><b>${t?'Heute nichts mehr mit Uhrzeit':'Nichts mit Uhrzeit'}</b>`;
 return `<section class="pn" aria-label="Tagesübersicht"><div class="pr"><div><div class="big">${s.done}<span>/${s.total}</span></div><small>${s.total?(s.done===s.total?'Alles erledigt':'erledigt'):'Nichts zu erledigen'}</small></div>${hn?'':`<div class="nx">${nx}</div>`}</div><div class="bar" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p}%"></i></div></section>`}
function dayView(){const t=sel===today();
 scr.innerHTML=`<div class="top"><div><h1>${t?esc(S.settings.titles.day):fmt(sel,{weekday:'long'})}</h1>${subH(t&&S.settings.subs.day?S.settings.subs.day:fmt(sel,{day:'numeric',month:'long',year:'numeric'}))}</div>
 <div class="step">${t?'':'<button class="link" data-go="today">Heute</button>'}<button data-step="-1" aria-label="Vorheriger Tag">‹</button><button data-step="1" aria-label="Nächster Tag">›</button></div></div>${panel()}${dayBody(sel)}`}
// ---- Fortschritt ----
let pick=null,pmonth=today().slice(0,7);
const hcol=(h,i)=>i!=null&&h.levels&&h.levels[i]?h.levels[i].c:(h.color||S.settings.accent);
function progView(){const hs=S.habits,head=hd('prog');
 if(!hs.length){scr.innerHTML=head+'<div class="none">Noch keine Gewohnheit. Lege mit + eine an.</div>';return}
 if(!hs.some(h=>h.id===pick))pick=hs[0].id;const h=hs.find(x=>x.id===pick),T=today(),st=L.habitStats(S,h,T),nL=h.levels?h.levels.length:0;
 const days=Array.from({length:30},(_,i)=>{const d=L.parse(T);d.setDate(d.getDate()-29+i);return L.iso(d)});
 const bars=days.map((d,i)=>{const z=L.dayState(S,h,d,T);if(z==='none')return'';
  if(z==='done'){const lv=L.level(S,h,d),f=nL&&lv!=null?(lv+1)/nL:1,ht=Math.round(8+62*f);return `<rect x="${i*10}" y="${80-ht}" width="7" height="${ht}" rx="2" fill="${hcol(h,lv)}"/>`}
  return `<rect x="${i*10}" y="77" width="7" height="3" rx="1.5" style="fill:${z==='miss'?'var(--miss)':'var(--ln)'}"/>`}).join('');
 const[y,m]=pmonth.split('-').map(Number),off=(new Date(y,m-1,1).getDay()+6)%7;let cells='';
 for(let i=0;i<42;i++){const d=new Date(y,m-1,i-off+1);if(d.getMonth()!==m-1){cells+='<span></span>';continue}const ds=L.iso(d),z=L.dayState(S,h,ds,T),lv=L.level(S,h,ds);
  cells+=`<button class="pcl" ${z==='none'||ds>T?'disabled':`data-pd="${ds}"`} aria-label="${fmt(ds,{day:'numeric',month:'long'})}"><span class="n">${d.getDate()}</span><i class="dot ${{done:'d',miss:'m',pending:'p',future:'f',none:'x'}[z]}" style="--c:${hcol(h,lv)}"></i></button>`}
 const lg=nL?h.levels.map(l=>`<span><i class="dot d" style="--c:${l.c}"></i>${esc(l.n)}</span>`).join(''):`<span><i class="dot d" style="--c:${hcol(h)}"></i>Erledigt</span>`;
 scr.innerHTML=head+`<div class="chips">${hs.map(x=>`<button class="chip ${x.id===pick?'on':''}" data-pick="${x.id}">${esc(x.title)}</button>`).join('')}</div>
 <section class="pn"><div class="st"><div><b>${st.cur}</b><small>Serie</small></div><div><b>${st.best}</b><small>Beste</small></div><div><b>${st.rate==null?'–':st.rate+'%'}</b><small>30 Tage</small></div><div><b>${st.total}</b><small>Gesamt</small></div></div></section>
 <section class="blk"><div class="bh"><h2>Letzte 30 Tage</h2></div><svg class="cht" viewBox="0 0 297 84" role="img" aria-label="Balkendiagramm der letzten 30 Tage"><line x1="0" x2="297" y1="81" y2="81" style="stroke:var(--ln)"/>${bars}</svg><div class="cl"><span>${fmt(days[0],{day:'numeric',month:'short'})}</span><span>Heute</span></div></section>
 <section class="blk"><div class="bh"><h2>${fmt(pmonth+'-01',{month:'long',year:'numeric'})}</h2><span><button class="mb" data-pmon="-1" aria-label="Vorheriger Monat">‹</button><button class="mb" data-pmon="1" aria-label="Nächster Monat">›</button></span></div>
 <div class="pc">${['Mo','Di','Mi','Do','Fr','Sa','So'].map(x=>`<div class="w">${x}</div>`).join('')}${cells}</div>
 <div class="lg">${lg}<span><i class="dot m"></i>Verpasst</span><span><i class="dot p"></i>Heute offen</span></div><p class="none">Tippe auf einen Tag, um ihn nachzutragen oder zu ändern.</p></section>`}
// ---- Stufen und Abhaken ----
let LT=null;
function openLv(h,date){LT={id:h.id,date};$('#lvT').textContent=`${h.title} · ${fmt(date,{day:'numeric',month:'long'})}`;
 $('#lvB').innerHTML=h.levels.map((l,i)=>`<button type="button" class="lvb" data-lv="${i}"><i style="background:${l.c}"></i>${esc(l.n)}</button>`).join('')+(L.done(S,h,date)?'<button type="button" class="lvb" data-lv="-1">Zurücksetzen</button>':'');$('#lvd').showModal()}
function setLv(id,date,i){const a=S.logs[id]||(S.logs[id]=[]),k=a.indexOf(date),m=S.lv[id]||(S.lv[id]={});
 if(i<0){if(k>=0)a.splice(k,1);delete m[date]}else{if(k<0)a.push(date);m[date]=i}save();render()}
function markHabit(id,date){const h=S.habits.find(x=>x.id===id);if(!h)return;
 if(h.levels&&h.levels.length)return openLv(h,date);
 const a=S.logs[id]||(S.logs[id]=[]),i=a.indexOf(date);i<0?a.push(date):a.splice(i,1);save();render()}
$('#lvd').onclick=e=>{const b=e.target.closest('[data-lv]');if(b&&LT){$('#lvd').close();setLv(LT.id,LT.date,Number(b.dataset.lv))}};$('#lvX').onclick=()=>$('#lvd').close();
function calView(){const[y,m]=month.split('-').map(Number),off=(new Date(y,m-1,1).getDay()+6)%7,days=new Date(y,m,0).getDate();
 let c='';for(let i=0;i<42;i++){const d=new Date(y,m-1,i-off+1),s=L.iso(d),inM=d.getMonth()===m-1;
  c+=`<button data-date="${s}" class="${inM?'':'o'} ${s===today()?'td':''} ${s===sel?'sl':''} ${L.hasItems(S,s)?'hi':''}" aria-label="${fmt(s,{day:'numeric',month:'long'})}">${d.getDate()}</button>`}
 scr.innerHTML=`${hd('cal')}<div class="mh"><button data-mon="-1" aria-label="Vorheriger Monat">‹</button><b>${fmt(month+'-01',{month:'long',year:'numeric'})}</b><button data-mon="1" aria-label="Nächster Monat">›</button></div>
 <div class="g">${['Mo','Di','Mi','Do','Fr','Sa','So'].map(x=>`<div class="w">${x}</div>`).join('')}${c}</div>
 <div class="top" style="margin-top:20px"><b>${fmt(sel,{weekday:'long',day:'numeric',month:'long'})}</b><button class="link" data-go="day">Im Tag öffnen</button></div>${dayBody(sel)}`}
const OPT=[
 ['Darstellung',[['look','Design','sel',[['classic','Klassisch (schwarz)'],['glass','Frosted Glass'],['v2','winOS 2 (blau)']]],['theme','Farbschema','sel',[['dark','Dunkel'],['light','Hell']]],['fs','Schriftgröße (px)','range',[13,20,1]],['radius','Eckenradius (px)','range',[0,24,1]],['dens','Zeilenabstand','sel',[['1','Kompakt'],['2','Normal'],['3','Großzügig']]]]],
 ['Farben',[['accent','Akzentfarbe','color'],['cBg','Hintergrund','color'],['cFld','Felder','color'],['cTx','Text','color'],['cMu','Zweittext','color'],['cLn','Linien','color'],['progMiss','Fortschritt: verpasst','color']]],
 ['Glas-Effekt',[['glass','Glas-Effekt aktivieren','tog'],['gblur','Unschärfe (px)','range',[0,40,1]],['fo','Felder: Deckkraft (%)','range',[0,100,5]],['no','Untere Leiste: Deckkraft (%)','range',[0,100,5]]]],
 ['Tagesplan',[['fields','Jeder Block als eigenes Feld','tog'],['border','Feldrahmen anzeigen','tog'],['cur','Aktuellen Block hervorheben','tog'],['panel','Tagesübersicht anzeigen','tog'],['streak','Serie bei Gewohnheiten zeigen','tog'],['del','Löschen-Knöpfe anzeigen','tog']]],
 ['Namen der Bereiche',[['names.m','Block 1','txt'],['names.d','Block 2','txt'],['names.e','Block 3','txt'],['names.free','Bereich ohne Zeit','txt'],['names.always','Bereich für Dauerhaftes','txt']]],
 ['Überschriften',[['showSub','Untertitel anzeigen','tog'],['h1s','Überschriftengröße (px)','range',[24,72,1]],['titles.day','Tag: Überschrift (heute)','txt'],['subs.day','Tag: Untertitel (leer = Datum)','txt'],['titles.cal','Kalender: Überschrift','txt'],['subs.cal','Kalender: Untertitel','txt'],['titles.prog','Fortschritt: Überschrift','txt'],['subs.prog','Fortschritt: Untertitel','txt'],['titles.more','Mehr: Überschrift','txt'],['subs.more','Mehr: Untertitel','txt']]],
 ['Untere Leiste',[['navh','Höhe (px)','range',[40,80,1]],['navfs','Schriftgröße (px)','range',[9,18,1]],['startv','Beim Öffnen zeigen','sel',[['home','Start'],['day','Tag']]],['navHome','Start-Tab anzeigen','tog'],['navCal','Kalender-Tab anzeigen','tog'],['navProg','Fortschritt-Tab anzeigen','tog'],['navl.home','Beschriftung Start','txt'],['navl.day','Beschriftung Tag','txt'],['navl.cal','Beschriftung Kalender','txt'],['navl.prog','Beschriftung Fortschritt','txt'],['navl.more','Beschriftung Mehr','txt']]],
 ['Hintergrund',[['bgFade','Bild abblassen (%)','range',[0,95,5]],['bgBlur','Weichzeichnen (px)','range',[0,24,1]],['bgZoom','Bild skalieren (%)','range',[100,300,5]],['bgX','Bildposition horizontal (%)','range',[0,100,5]],['bgY','Bildposition vertikal (%)','range',[0,100,5]]]]];
const NOTE={'Darstellung':'Frosted Glass ist ein eigenes Design mit Glasflächen. Hell oder Dunkel stellst du mit dem Farbschema ein.','Glas-Effekt':'Halbtransparente Felder mit Unschärfe, ohne Schatten-Spielereien. Am schönsten mit einem Hintergrundbild.','Hintergrund':'Das Bild bleibt nur auf diesem Gerät. Es wird nicht hochgeladen und ist nicht Teil der Webseite.','Untere Leiste':'Tag und Mehr bleiben immer sichtbar.'};
const EXTRA={'Darstellung':'<div class="r"><span>Alle Darstellungs-Optionen</span><button class="btn" id="resetUI">Zurücksetzen</button></div>','Farben':'<div class="r"><span>Alle Farben</span><button class="btn" id="resetC">Zurücksetzen</button></div>','Glas-Effekt':'<div class="r"><span>Glas-Look</span><button class="btn" id="glassP">Voreinstellung</button></div>','Hintergrund':'<div class="r"><span>Bild</span><span><button class="btn" id="bgPick">Auswählen</button> <button class="btn" id="bgDel">Entfernen</button></span><input id="bgFile" type="file" accept="image/*" hidden></div>'};
function ctl([k,l,t,o]){const w='style="width:150px"';
 if(t==='txt'){const pp=k.split('.'),val=pp.length>1?S.settings[pp[0]][pp[1]]:S.settings[k],ml=k==='hNote'?140:k==='hName'||k==='hCdT'?40:pp[0]==='subs'?90:20;return `<div class="r"><label for="x-${pp.join('-')}">${l}</label><input id="x-${pp.join('-')}" maxlength="${ml}" value="${esc(val)}" style="width:${ml>40?190:150}px"></div>`}
 const v=S.settings[k],id='o-'+k;
 const c=t==='tog'?`<input id="${id}" type="checkbox" ${v?'checked':''}>`:t==='sel'?`<select id="${id}" ${w}>${o.map(([a,b])=>`<option value="${a}" ${String(v)===a?'selected':''}>${b}</option>`).join('')}</select>`:t==='color'?`<input id="${id}" type="color" value="${pal(S.settings)[k]}">`:`<input id="${id}" type="range" min="${o[0]}" max="${o[1]}" step="${o[2]}" value="${v}" ${w}>`;
 return `<div class="r"><label for="${id}">${l}</label>${c}</div>`}
function moreView(){const s=S.settings,i=(k,l)=>`<div class="r"><label for="s-${k}">${l}</label><input id="s-${k}" type="time" value="${s[k]}" style="width:130px"></div>`;
 const pg=S.pages.length?`<section class="set"><h2>Meine Seiten</h2>${S.pages.map(p=>`<div class="r"><button class="link" data-view="p:${p.id}">${esc(p.name)} öffnen ›</button></div>`).join('')}</section>`:'';
 const mp=`<section class="set"><h2>Eigene Seiten</h2><p>Füge Seiten mit eigenen Funktionen hinzu. Ein Tab in der Leiste ist optional, sonst findest du sie oben auf dieser Seite.</p><div class="r"><label for="np-type">Typ</label><select id="np-type" style="width:170px">${Object.entries(PT).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('')}</select></div><div class="r"><label for="np-name">Name</label><input id="np-name" maxlength="24" style="width:170px"></div><button class="btn" id="npAdd">Seite hinzufügen</button>${S.pages.map(p=>`<div class="r"><input id="pn-${p.id}" value="${esc(p.name)}" maxlength="24" style="width:130px" aria-label="Name"><span class="wc"><label>In Leiste <input id="pnv-${p.id}" type="checkbox" ${p.nav?'checked':''}></label><button class="mb" data-pdel="${p.id}" aria-label="Seite löschen">×</button></span></div>`).join('')}</section>`;
 const hs=()=>{const off=s.hOff.split(','),o=s.hOrder.split(',');return `<section class="set"><h2>Startseite</h2><p>Wähle, was auf der Startseite erscheint, und ordne es mit den Pfeilen.</p>${o.map((k,i)=>`<div class="r"><label for="w-${k}">${WG[k]}</label><span class="wc"><button class="mb" data-wmv="${k}:-1" ${i?'':'disabled'} aria-label="nach oben">↑</button><button class="mb" data-wmv="${k}:1" ${i<o.length-1?'':'disabled'} aria-label="nach unten">↓</button><input id="w-${k}" data-won="${k}" type="checkbox" ${off.includes(k)?'':'checked'}></span></div>`).join('')}${ctl(['hName','Dein Name','txt'])}${ctl(['subs.home','Untertitel (leer = Datum)','txt'])}${ctl(['hNote','Notiz oder Motto','txt'])}${ctl(['hCdT','Countdown: Titel','txt'])}<div class="r"><label for="o-hCdD">Countdown: Datum</label><input id="o-hCdD" type="date" value="${s.hCdD}" style="width:150px"></div></section>`};
 const grp=g=>`<section class="set"><h2>${g[0]}</h2>${NOTE[g[0]]?`<p>${NOTE[g[0]]}</p>`:''}${EXTRA[g[0]]||''}${g[1].map(ctl).join('')}</section>`;
 scr.innerHTML=hd('more')+pg+[0,1,2,3].map(n=>grp(OPT[n])).join('')+hs()+[4,5,6].map(n=>grp(OPT[n])).join('')+mp+`
 <section class="set"><h2>Zeiten der Blöcke</h2><p>Die Blöcke schließen lückenlos aneinander an. Der Mittag beginnt, wenn der Morgen endet.</p>${i('mS','Block 1 beginnt')}${i('mE','Block 1 endet')}${i('dE','Block 2 endet')}${i('eE','Block 3 endet')}<p id="setErr" role="alert" style="color:#ff6b5e"></p><button class="btn" id="saveSet">Zeiten speichern</button></section>
 ${grp(OPT[7])}
 <section class="set"><h2>Daten</h2><p>Alles liegt nur in diesem Browser. Das Hintergrundbild ist nicht im Backup enthalten.</p><div class="r"><span>Backup</span><button class="btn" id="exp">Exportieren</button></div><div class="r"><span>Backup laden</span><button class="btn" id="impB">Importieren</button><input id="imp" type="file" accept="application/json" hidden></div><div class="r"><span>Alles entfernen</span><button class="btn danger" id="wipe">Löschen</button></div></section>`}
function render(){document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('on',b.dataset.view===view));
 try{(view.startsWith('p:')?()=>pageView(view.slice(2)):{home:homeView,day:dayView,cal:calView,prog:progView,more:moreView}[view])();if(view==='more')bindMore();if(view.startsWith('p:'))bindPage();if(ob&&$('#bkd').open)renderBlock()}catch(e){console.error(e);scr.innerHTML='<h1>Fehler</h1><p class="sub">Diese Seite konnte nicht angezeigt werden. Deine Daten sind nicht verloren.</p><button class="btn" data-view="day">Zur Tagesansicht</button>'}}
// ---- Formular ----
function setType(t){type=t;document.querySelectorAll('#types button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
 document.querySelectorAll('form label[data-t]').forEach(l=>l.hidden=!l.dataset.t.split(' ').includes(t));
 const tl=$('#f-time').closest('label');tl.hidden=!(t==='event'||(['todo','habit'].includes(t)&&$('#f-slot').value==='t'));
 $('#l-date').textContent=t==='habit'?'Beginn':'Datum';const o=$('#f-slot').options,N=S.settings.names;o[1].text=N.m;o[2].text=N.d;o[3].text=N.e;o[0].text=t==='habit'?N.always:N.free;$('#f-time').required=!tl.hidden;$('#lvbox').hidden=!(t==='habit'&&$('#f-lv').checked);$('#hint').textContent=HINT[t];$('#err').textContent=''}
const HINT={todo:'Eine Aufgabe für einen Tag, optional mit Uhrzeit oder Block.',event:'Ein Termin mit Beginn und optionalem Ende.',habit:'Wiederholt sich automatisch an den passenden Tagen.'};
function openSheet(p,t){$('#form').reset();$('#f-date').value=sel;$('#f-hcol').value=pal(S.settings).accent;setType(t||(p==='always'?'habit':'todo'));if(p&&'mde'.includes(p))$('#f-slot').value=p;setType(type);$('#dlg').showModal()}
$('#form').onsubmit=e=>{e.preventDefault();const title=$('#f-title').value.trim(),date=$('#f-date').value,slot=$('#f-slot').value,time=$('#f-time').value,end=$('#f-end').value,note=$('#f-note').value.trim(),err=m=>{$('#err').textContent=m};
 if(!title)return err('Bitte gib einen Titel ein.');
 if(type==='event'&&end&&end<=time)return err('Das Ende muss nach dem Beginn liegen.');
 const tb={time:slot==='t'?time:'',block:'mde'.includes(slot)&&slot?slot:''},id=uid();
 if(type==='todo')S.todos.push({id,title,date,...tb,done:false});
 else if(type==='event')S.events.push({id,title,date,time,end,note});
 else if(type==='habit'){let levels=[];if($('#f-lv').checked){levels=[...document.querySelectorAll('#lvbox .lr')].map(r=>({n:r.children[0].value.trim(),c:r.children[1].value})).filter(l=>l.n);if(levels.length<2)return err('Lege mindestens zwei Stufen mit Namen an.')}S.habits.push({id,title,from:date,repeat:$('#f-repeat').value,...tb,color:$('#f-hcol').value,levels})}
 
 save();$('#dlg').close();sel=date;month=date.slice(0,7);view=view==='cal'?'cal':'day';render()};
$('#f-slot').onchange=()=>setType(type);$('#f-lv').onchange=()=>setType(type);
const DL=[['Wenig','#e5a24a'],['Mittel','#4d9de0'],['Viel','#3fbf7f'],['','#a06be0'],['','#e0507a']];
$('#lvbox').innerHTML='<p style="color:var(--mu);font-size:13px;margin-bottom:8px">Name und Farbe je Stufe. Leere Namen werden ignoriert.</p>'+DL.map(([n,c])=>`<div class="lr"><input maxlength="14" placeholder="Stufe" value="${n}"><input type="color" value="${c}"></div>`).join('');$('#types').onclick=e=>{const b=e.target.closest('[data-t]');if(b)setType(b.dataset.t)};
$('#x').onclick=()=>$('#dlg').close();$('#add').onclick=()=>openSheet();
// ---- Einstellungen & Daten ----
const BGK='winos-bg';
function applyBg(){let u=null;try{u=localStorage.getItem(BGK)}catch{}$('#bg').style.backgroundImage=u?`url(${u})`:'';document.body.classList.toggle('hasimg',!!u);applyTheme()}
function pal(s){const lt=s.theme==='light',D=L.DEF().settings,k=s.look,i=lt?1:0;
 const M={classic:[{cBg:'#000000',cTx:'#f2f2f0',cMu:'#8a8a88',cLn:'#262626',inp:'#111111'},{cBg:'#f5f5f3',cTx:'#111111',cMu:'#6b6b68',cLn:'#d6d6d2',inp:'#ffffff'}],
  glass:[{cBg:'#1D211D',cTx:'#EEEFEB',cMu:'#a2aa9f',cLn:'#3a423a',inp:'#252a25'},{cBg:'#F2F1EB',cTx:'#1D211D',cMu:'#5c645a',cLn:'#d3d6cb',inp:'#EEEFEB'}],
  v2:[{cBg:'#0d1117',cTx:'#eef2f7',cMu:'#8995a5',cLn:'#28313d',inp:'#0e141b',fld:'#141a22'},{cBg:'#eef1f6',cTx:'#101722',cMu:'#5d6b7e',cLn:'#d3dae4',inp:'#ffffff',fld:'#ffffff'}]}[k][i];
 const AC={glass:[['#B7C8A9','#1D211D'],['#354A36','#F2F1EB']],v2:[['#91b3ff','#101722'],['#3f66c9','#ffffff']]}[k],[ac,act]=AC?AC[i]:[null,null];
 const o={cBg:s.cBg||M.cBg,cTx:s.cTx||M.cTx,cMu:s.cMu||M.cMu,cLn:s.cLn||M.cLn,accent:ac&&s.accent===D.accent?ac:s.accent,progMiss:k==='glass'&&s.progMiss===D.progMiss?'#b9705f':s.progMiss,acd:ac||s.cTx||M.cTx,acdt:act||s.cBg||M.cBg};
 o.cFld=s.cFld||M.fld||o.cBg;o.inp=s.cFld||M.inp;return o}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(',');
function applyTheme(){const s=S.settings,p=pal(s),r=document.documentElement.style;
 Object.entries({'--bg':p.cBg,'--bgrgb':rgb(p.cBg),'--fldrgb':rgb(p.cFld),'--tx':p.cTx,'--mu':p.cMu,'--ln':p.cLn,'--inp':p.inp,'--ac':p.accent,'--miss':p.progMiss,'--txrgb':rgb(p.cTx),'--gb':s.gblur+'px','--h1':s.h1s+'px','--nh':s.navh+'px','--nfs':s.navfs+'px','--r':(s.look==='glass'?Math.min(28,Math.max(18,s.radius)):s.look==='v2'?Math.max(14,s.radius):s.radius)+'px','--acd':p.acd,'--acdt':p.acdt,'--ga':s.fo/100*(s.theme==='light'?.62:.18),'--fs':s.fs+'px','--fo':s.fo/100,'--no':s.no/100}).forEach(([k,v])=>r.setProperty(k,v));
 r.colorScheme=s.theme==='light'?'light':'dark';const c=document.body.classList;c.toggle('fields',!!s.fields);c.toggle('glass',!!s.glass&&s.look!=='glass');c.toggle('look-g',s.look==='glass');c.toggle('look-2',s.look==='v2');c.toggle('dk',s.theme!=='light');c.toggle('nob',!s.border);c.toggle('nodel',!s.del);c.remove('dn1','dn2','dn3');c.add('dn'+s.dens);
 const b=$('#bg');b.style.setProperty('--dim',s.bgFade/100);b.style.filter=s.bgBlur?`blur(${s.bgBlur}px)`:'';b.style.transformOrigin=`${s.bgX}% ${s.bgY}%`;b.style.backgroundPosition=`${s.bgX}% ${s.bgY}%`;b.style.transform=`scale(${s.bgZoom/100})`;
 document.querySelector('meta[name=theme-color]').content=p.cBg;applyNav()}
function applyNav(){const s=S.settings,nav=$('nav');nav.querySelectorAll('[data-dyn]').forEach(b=>b.remove());
 S.pages.filter(p=>p.nav).forEach(p=>{const b=document.createElement('button');b.dataset.view='p:'+p.id;b.dataset.dyn='1';b.textContent=p.name;nav.insertBefore(b,nav.querySelector('[data-view=more]'))});
 nav.querySelectorAll('[data-view]').forEach(b=>{const v=b.dataset.view;if(!v.startsWith('p:')){b.textContent=s.navl[v];b.hidden=(v==='cal'&&!s.navCal)||(v==='prog'&&!s.navProg)||(v==='home'&&!s.navHome)}b.classList.toggle('on',v===view)});
 if((view==='cal'&&!s.navCal)||(view==='prog'&&!s.navProg))view='day'}
// Bild wird verkleinert (max. 1400 px) und als JPEG lokal abgelegt, damit der Browser-Speicher nicht überläuft.
function setBg(f){const im=new Image(),u=URL.createObjectURL(f);im.onload=()=>{const k=Math.min(1,1400/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
 try{localStorage.setItem(BGK,c.toDataURL('image/jpeg',.8));applyBg()}catch{alert('Das Bild konnte nicht gespeichert werden. Wähle ein kleineres Bild.')}};im.onerror=()=>alert('Diese Datei ist kein lesbares Bild.');im.src=u}
function bindMore(){
 $('#bgPick').onclick=()=>$('#bgFile').click();$('#bgFile').onchange=e=>{if(e.target.files[0])setBg(e.target.files[0])};
 $('#bgDel').onclick=()=>{try{localStorage.removeItem(BGK)}catch{}applyBg()};
 document.querySelectorAll('[id^=o-]').forEach(el=>{el.oninput=()=>{S.settings[el.id.slice(2)]=el.type==='checkbox'?el.checked:el.type==='range'?Number(el.value):el.value;applyTheme()};el.onchange=()=>{if(el.id==='o-look'){const P={glass:{radius:22,fo:60,no:55,gblur:28,fields:true,border:true},v2:{radius:17,fo:100,no:96,fields:true,border:true,glass:false},classic:{radius:10,fo:60,no:100,glass:false}}[el.value];if(P)Object.assign(S.settings,P)}save();if(el.id==='o-look'){applyTheme();render()}}});
 document.querySelectorAll('[id^=x-]').forEach(el=>el.onchange=()=>{const[,g,n]=el.id.split('-');if(n===undefined)S.settings[g]=el.value.trim();else S.settings[g][n]=el.value.trim()||(g==='subs'?'':L.DEF().settings[g][n]);save();applyNav()});
 document.querySelectorAll('[data-won]').forEach(el=>el.onchange=()=>{const off=S.settings.hOff.split(',').filter(x=>x&&x!==el.dataset.won);if(!el.checked)off.push(el.dataset.won);S.settings.hOff=off.join(',');save()});
 $('#npAdd').onclick=()=>{if(S.pages.length>=8)return alert('Maximal 8 Seiten.');const ty=$('#np-type').value;S.pages.push({id:uid(),type:ty,name:($('#np-name').value.trim()||PT[ty][0]).slice(0,24),nav:false,target:8,unit:ty==='counter'?'Mal':'',step:1,min:25,items:[],days:{}});save();applyNav();render()};
 S.pages.forEach(p=>{$('#pn-'+p.id).onchange=e=>{p.name=e.target.value.trim().slice(0,24)||p.name;save();applyNav()};$('#pnv-'+p.id).onchange=e=>{p.nav=e.target.checked;save();applyNav()}});
 $('#glassP').onclick=()=>{Object.assign(S.settings,{glass:true,gblur:18,fo:28,no:45,fields:true,border:true});save();applyTheme();render()};
 $('#resetC').onclick=()=>{const D=L.DEF().settings;['cBg','cTx','cMu','cLn','cFld'].forEach(k=>S.settings[k]='');S.settings.accent=D.accent;S.settings.progMiss=D.progMiss;save();applyTheme();render()};
 $('#resetUI').onclick=()=>{const D=L.DEF().settings;['theme','accent','fs','radius','dens','fields','border','fo','cur','panel','streak','del','no','bgFade','bgBlur','bgZoom','bgX','bgY','glass','look','gblur','showSub','h1s','navh','navfs','navCal','navProg'].forEach(k=>S.settings[k]=D[k]);save();applyTheme();render()};
 $('#saveSet').onclick=()=>{const n={...S.settings};['mS','mE','dE','eE'].forEach(k=>n[k]=$('#s-'+k).value);
  if(Object.values(n).some(v=>!v)||!L.checkBlocks(n)){$('#setErr').textContent='Die Zeiten müssen aufsteigend sein: Morgens-Start vor Morgens-Ende vor Mittags-Ende vor Abends-Ende.';return}
  S.settings=n;save();$('#setErr').style.color='var(--ac)';$('#setErr').textContent='Gespeichert.'};
 $('#exp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,2)],{type:'application/json'}));a.download=`winos-backup-${today()}.json`;a.click();URL.revokeObjectURL(a.href)};
 $('#impB').onclick=()=>$('#imp').click();
 $('#imp').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(!d||d.v!==1)throw 0;
  if(confirm('Aktuelle Daten durch das Backup ersetzen?')){S=L.clean(d);save();applyTheme();render()}}catch{alert('Diese Datei ist kein gültiges winOS-Backup.')}};
 $('#wipe').onclick=()=>{if(confirm('Alle Daten unwiderruflich löschen?')){S=L.DEF();save();try{localStorage.removeItem(BGK)}catch{}applyBg();render()}}}
// ---- Startseite (frei konfigurierbare Widgets) ----
const WG={hello:'Begrüßung',progress:'Tagesfortschritt',next:'Als Nächstes',habits:'Gewohnheiten heute',week:'Woche im Überblick',todos:'Offene To-dos',quick:'Schnellaktionen',note:'Notiz oder Motto',count:'Countdown'};
const wk=(v,d)=>`<div class="wk">${v.map((x,i)=>`<div><div class="wb"><i style="height:${x}%"></i></div><small>${fmt(d[i],{weekday:'narrow'})}</small></div>`).join('')}</div>`;
const last7=T=>Array.from({length:7},(_,i)=>{const d=L.parse(T);d.setDate(d.getDate()-6+i);return L.iso(d)});
function homeView(){const s=S.settings,off=s.hOff.split(','),T=today(),n=new Date(),nm=n.getHours()*60+n.getMinutes(),g=L.agenda(S,T),all=[...g.m,...g.d,...g.e,...g.free,...g.always],hb=all.filter(x=>x.kind==='habit');
 const W={
 hello:()=>`<div class="hw"><h1>${nm<660?'Guten Morgen':nm<1020?'Guten Tag':'Guten Abend'}${s.hName?', '+esc(s.hName):''}</h1>${subH(s.subs.home||fmt(T,{weekday:'long',day:'numeric',month:'long'}))}</div>`,
 progress:()=>panel(T,true,!off.includes('next')),
 next:()=>{const x=L.stats(S,T,nm).next;return `<section class="pn"><small>Als Nächstes</small><div class="nx2">${x?`<span class="tm">${x.it.time}</span>  ${esc(x.it.title)}`:'Heute nichts mehr mit Uhrzeit'}</div></section>`},
 habits:()=>{const d=hb.filter(x=>L.done(S,x.it,T)).length;return `<section class="blk"><div class="bh"><h2>${esc(WG.habits)}</h2><span>${hb.length?`${d}/${hb.length}`:''}</span></div>${hb.length?hb.map(x=>row('habit',x.it,T)).join(''):'<div class="none">Heute keine Gewohnheiten</div>'}</section>`},
 week:()=>{const d=last7(T),v=d.map(x=>{const h=S.habits.filter(y=>L.due(y,x));return h.length?Math.round(h.filter(y=>L.done(S,y,x)).length/h.length*100):0});return `<section class="blk"><div class="bh"><h2>${esc(WG.week)}</h2></div>${wk(v,d)}</section>`},
 todos:()=>{const a=g.free.filter(x=>x.kind==='todo'&&!x.it.done).slice(0,6);return `<section class="blk"><div class="bh"><h2>${esc(WG.todos)}</h2></div>${a.length?a.map(x=>row('todo',x.it,T)).join(''):'<div class="none">Nichts offen</div>'}</section>`},
 quick:()=>`<div class="qa hw"><button class="btn pri" data-q="todo">+ To-do</button><button class="btn" data-q="event">+ Termin</button><button class="btn" data-q="habit">+ Gewohnheit</button></div>`,
 note:()=>`<section class="blk"><p style="font-size:1.1em">${s.hNote?esc(s.hNote):'Dein Motto steht unter Mehr → Startseite.'}</p></section>`,
 count:()=>{if(!s.hCdD)return `<section class="blk"><div class="bh"><h2>${esc(WG.count)}</h2></div><div class="none">Titel und Datum unter Mehr → Startseite festlegen.</div></section>`;const dd=Math.round((L.parse(s.hCdD)-L.parse(T))/864e5);return `<section class="blk"><div class="bh"><h2>${esc(s.hCdT||WG.count)}</h2></div><div class="cdn">${dd>0?`noch ${dd} ${dd===1?'Tag':'Tage'}`:dd===0?'Heute':`vor ${-dd} ${dd===-1?'Tag':'Tagen'}`}</div></section>`}};
 scr.innerHTML=s.hOrder.split(',').filter(k=>W[k]&&!off.includes(k)).map(k=>W[k]()).join('')||'<div class="none">Alle Widgets sind ausgeblendet. Aktiviere welche unter Mehr → Startseite.</div>'}
// ---- Vergrößerte Ansicht eines Blocks ----
let ob=null;
function openBlock(k){ob={k};$('#bkd').showModal();renderBlock()}
function renderBlock(){const k=ob.k,a=L.agenda(S,sel)[k],s=S.settings,r={m:[s.mS,s.mE],d:[s.mE,s.dE],e:[s.dE,s.eE]}[k],c=a.filter(x=>x.kind!=='event'),d=c.filter(x=>x.kind==='habit'?L.done(S,x.it,sel):x.it.done).length,p=c.length?Math.round(d/c.length*100):0;
 $('#bkT').textContent=fmt(sel,{weekday:'long',day:'numeric',month:'long'});
 $('#bkB').innerHTML=`<h1>${esc(NM(k))}</h1>${subH(r?`${r[0]}–${r[1]}`:'')}${c.length?`<div class="bar" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p}%"></i></div><p class="sub" style="margin:8px 0 14px">${d} von ${c.length} erledigt</p>`:''}${a.length?a.map(x=>row(x.kind,x.it,sel)).join(''):'<div class="none">Nichts geplant.</div>'}`}
// ---- Eigene Seiten: Notizen, Liste, Zähler, Fokus-Timer ----
const PT={notes:['Notizen','Schnelle Notizen festhalten.'],list:['Liste','Eine Checkliste, z. B. für den Einkauf.'],counter:['Zähler','Ein Tagesziel zählen, z. B. Wasser.'],timer:['Fokus-Timer','Konzentrierte Arbeitsphasen.']};
let TM={id:null,end:0,left:0,run:false};
const mmss=n=>`${L.pad(Math.floor(n/60))}:${L.pad(n%60)}`,tmLeft=p=>TM.id===p.id?(TM.run?Math.max(0,Math.ceil((TM.end-Date.now())/1000)):TM.left):p.min*60;
const cfgRow=(k,l,v,t)=>`<div class="r"><label for="c-${k}">${l}</label><input id="c-${k}" data-cfg="${k}" ${t==='n'?'type="number" inputmode="numeric" min="1"':'maxlength="10"'} value="${esc(v)}" style="width:110px"></div>`;
function pageView(id){const p=S.pages.find(x=>x.id===id);if(!p){view='day';return dayView()}
 const T=today(),d7=last7(T),head=`<h1>${esc(p.name)}</h1>${subH(PT[p.type][1])}`;let b='';
 if(p.type==='notes'||p.type==='list'){const nt=p.type==='notes',a=nt?[...p.items].reverse():p.items;
  b=`<section class="blk"><div class="pa"><input id="pi" maxlength="200" enterkeyhint="done" autocomplete="off" placeholder="${nt?'Neue Notiz':'Neuer Eintrag'}" aria-label="${nt?'Neue Notiz':'Neuer Eintrag'}"><button class="btn pri" data-padd="${p.id}">Hinzufügen</button></div>${a.length?a.map(i=>`<div class="it ${i.done&&!nt?'dn':''}">${nt?'<span></span>':`<button class="ck ${i.done?'on':''}" data-pck="${p.id}:${i.id}" aria-label="Abhaken"><i></i></button>`}<div><span class="t">${esc(i.text)}</span></div><span class="tm"></span><button class="del" data-pdi="${p.id}:${i.id}" aria-label="Löschen">×</button></div>`).join(''):'<div class="none">Noch leer.</div>'}${!nt&&p.items.some(i=>i.done)?`<button class="link" data-pclear="${p.id}">Erledigte entfernen</button>`:''}</section>`}
 else if(p.type==='counter'){const n=p.days[T]||0,pc=Math.min(100,Math.round(n/p.target*100));
  b=`<section class="pn"><div class="pr"><div><div class="big">${n}<span>/${p.target}</span></div><small>${esc(p.unit)}</small></div><div class="qa"><button class="btn" data-pc="${p.id}:-1" aria-label="weniger">−</button><button class="btn pri" data-pc="${p.id}:1" aria-label="mehr">+ ${p.step}</button></div></div><div class="bar"><i style="width:${pc}%"></i></div></section><section class="blk"><div class="bh"><h2>Letzte 7 Tage</h2></div>${wk(d7.map(x=>Math.min(100,Math.round((p.days[x]||0)/p.target*100))),d7)}</section><section class="blk"><div class="bh"><h2>Anpassen</h2></div>${cfgRow('target','Tagesziel',p.target,'n')}${cfgRow('unit','Einheit',p.unit)}${cfgRow('step','Schritt pro Tippen',p.step,'n')}</section>`}
 else{const run=TM.run&&TM.id===p.id,mx=Math.max(1,...d7.map(x=>p.days[x]||0));
  b=`<section class="pn"><div class="tmr" id="tmv">${mmss(tmLeft(p))}</div><div class="qa" style="justify-content:center"><button class="btn pri" data-pt="${p.id}:${run?'pause':'start'}">${run?'Pause':'Start'}</button><button class="btn" data-pt="${p.id}:reset">Zurücksetzen</button></div><p class="sub" style="text-align:center;margin:12px 0 0">Heute: ${p.days[T]||0} abgeschlossen</p></section><section class="blk"><div class="bh"><h2>Letzte 7 Tage</h2></div>${wk(d7.map(x=>Math.round((p.days[x]||0)/mx*100)),d7)}</section><section class="blk"><div class="bh"><h2>Anpassen</h2></div>${cfgRow('min','Minuten pro Phase',p.min,'n')}</section>`}
 scr.innerHTML=head+b}
function bindPage(){const p=S.pages.find(x=>x.id===view.slice(2));if(!p)return;document.querySelectorAll('[data-cfg]').forEach(el=>el.onchange=()=>{const k=el.dataset.cfg;p[k]=k==='unit'?el.value.trim().slice(0,10):Math.max(1,Math.min(k==='min'?180:k==='step'?1000:99999,parseInt(el.value)||1));if(k==='min'&&TM.id===p.id)TM={id:null,end:0,left:0,run:false};save();render()})}
setInterval(()=>{if(!TM.run)return;const p=S.pages.find(x=>x.id===TM.id);if(!p){TM.run=false;return}const l=tmLeft(p),el=$('#tmv');if(el&&view==='p:'+p.id)el.textContent=mmss(l);
 if(l<=0){TM={id:null,end:0,left:0,run:false};const T=today();p.days[T]=(p.days[T]||0)+1;save();if(view==='p:'+p.id)render();if(navigator.vibrate)navigator.vibrate(300)}},500);
function extra(d){
 if(d.q)openSheet(null,d.q);
 else if(d.padd){const p=S.pages.find(x=>x.id===d.padd),i=$('#pi'),v=i&&i.value.trim();if(p&&v&&p.items.length<500){p.items.push({id:uid(),text:v.slice(0,200),done:false});save();render();const n=$('#pi');if(n)n.focus()}}
 else if(d.pck){const[a,b]=d.pck.split(':'),p=S.pages.find(x=>x.id===a),i=p&&p.items.find(x=>x.id===b);if(i){i.done=!i.done;save();render()}}
 else if(d.pdi){const[a,b]=d.pdi.split(':'),p=S.pages.find(x=>x.id===a);if(p){p.items=p.items.filter(x=>x.id!==b);save();render()}}
 else if(d.pclear){const p=S.pages.find(x=>x.id===d.pclear);if(p){p.items=p.items.filter(x=>!x.done);save();render()}}
 else if(d.pc){const[a,v]=d.pc.split(':'),p=S.pages.find(x=>x.id===a),T=today();if(p){p.days[T]=Math.max(0,(p.days[T]||0)+Number(v)*p.step);save();render()}}
 else if(d.pt){const[a,v]=d.pt.split(':'),p=S.pages.find(x=>x.id===a);if(!p)return;
  if(v==='start'){const l=TM.id===a&&TM.left?TM.left:p.min*60;TM={id:a,run:true,end:Date.now()+l*1000,left:l}}
  else if(v==='pause'){TM.left=tmLeft(p);TM.run=false}else TM={id:null,end:0,left:0,run:false};render()}
 else if(d.wmv){const[k,v]=d.wmv.split(':'),o=S.settings.hOrder.split(','),i=o.indexOf(k),j=i+Number(v);if(i>=0&&j>=0&&j<o.length){[o[i],o[j]]=[o[j],o[i]];S.settings.hOrder=o.join(',');save();render()}}
 else if(d.pdel){const p=S.pages.find(x=>x.id===d.pdel);if(p&&confirm(`Seite „${p.name}“ mit allen Inhalten löschen?`)){S.pages=S.pages.filter(x=>x.id!==d.pdel);if(view==='p:'+d.pdel)view='more';save();applyNav();render()}}}
document.addEventListener('keydown',e=>{const o=e.target.closest&&e.target.closest('[data-open]');if(o&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openBlock(o.dataset.open)}else if(e.key==='Enter'&&e.target.id==='pi'){const b=document.querySelector('[data-padd]');if(b)b.click()}});
$('#bkX').onclick=()=>$('#bkd').close();$('#bkAdd').onclick=()=>openSheet(ob&&ob.k);$('#bkd').addEventListener('close',()=>{ob=null});
// ---- Interaktion (Event-Delegation) ----
document.addEventListener('click',e=>{const o=e.target.closest('[data-open]');if(o){openBlock(o.dataset.open);return}const t=e.target.closest('button');if(!t)return;const d=t.dataset;
 if(d.view){view=d.view;if(view==='day')sel=sel;render();scrollTo(0,0)}
 else if(d.ck){const[k,id,date]=d.ck.split(':');
  if(k==='todo'){const it=S.todos.find(x=>x.id===id);if(it)it.done=!it.done}
  else return markHabit(id,date);
  save();render()}
 else if(d.pick){pick=d.pick;render()}
 else if(d.pmon){const[y,m]=pmonth.split('-').map(Number);pmonth=L.iso(new Date(y,m-1+Number(d.pmon),1)).slice(0,7);render()}
 else if(d.pd)markHabit(pick,d.pd)
 else if(d.del){const[k,id]=d.del.split(':'),key={todo:'todos',event:'events',habit:'habits'}[k];
  if(confirm(k==='habit'?'Gewohnheit samt Verlauf löschen?':'Eintrag löschen?')){S[key]=S[key].filter(x=>x.id!==id);if(k==='habit'){delete S.logs[id];delete S.lv[id]}save();render()}}
 else if(d.step){const x=L.parse(sel);x.setDate(x.getDate()+Number(d.step));sel=L.iso(x);render()}
 else if(d.go){if(d.go==='today')sel=today();else view='day';render()}
 else if(d.mon){const[y,m]=month.split('-').map(Number),x=new Date(y,m-1+Number(d.mon),1);month=L.iso(x).slice(0,7);render()}
 else if(d.date){sel=d.date;render()}
 else extra(d)});
let lastT=today();
function tick(){const t=today();if(t!==lastT){if(sel===lastT)sel=t;lastT=t}if(!$('#dlg').open&&!$('#lvd').open&&(view==='day'||view==='home'||view==='prog'||view==='cal'))render()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});setInterval(()=>{if(!document.hidden&&(view==='day'||view==='home'))tick()},60000);
['#dlg','#lvd','#bkd'].forEach(q=>$(q).addEventListener('click',e=>{if(e.target===$(q))$(q).close()}));
if('serviceWorker'in navigator&&location.protocol!=='file:')addEventListener('load',()=>navigator.serviceWorker.register('service-worker.js').catch(()=>{}));
applyBg();render();if(recovered)alert('Deine gespeicherten Daten waren beschädigt. Die App startet leer, eine Kopie liegt im Browser-Speicher unter winos3-defekt.');
