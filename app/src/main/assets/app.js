'use strict';
const $=s=>document.querySelector(s),native=window.Device;
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const today=()=>{let t=new Date();return new Date(+t-t.getTimezoneOffset()*60000).toISOString().slice(0,10)};
const moods='기쁨 설렘 평온 감사 뿌듯함 안도 흥미 놀람 그리움 아쉬움 서운함 막막함 외로움 슬픔 불안 화남 답답함 당황 지루함 무덤덤함 행복 즐거움 반가움 고마움 사랑 애틋함 신남 통쾌함 짜릿함 만족 자신감 기대 감동 경이로움 호기심 감탄 부러움 질투 시기 분노 짜증 억울함 실망 후회 죄책감 수치심 부끄러움 민망함 어색함 불편함 불쾌함 거부감 긴장 초조함 걱정 두려움 공포 혼란 황당함 의심 피곤함 지침 무기력 허무함 공허함 우울함 쓸쓸함 안타까움 미안함 여유 편안함 홀가분함 아련함 복잡함 싱숭생숭함'.split(' ');
let data={version:1,days:{},times:['08:00','12:30','18:00','21:30'],enabled:false},db,page,day,entry,work,timer,origin='home',query='',filter='';
const days=()=>data.days, list=()=>days()[day]?.items||[],session=()=>days()[day]?.session;
const ready=new Promise((ok,fail)=>{
 let req=indexedDB.open('Curielle',1);
 req.onupgradeneeded=()=>req.result.createObjectStore('journal');
 req.onerror=fail;
 req.onsuccess=()=>{
   db=req.result;
   let r=db.transaction('journal').objectStore('journal').openCursor();
   r.onerror=fail;
   r.onsuccess=()=>{
     let c=r.result;
     if(c){if(c.key==='prefs')Object.assign(data,c.value);else days()[c.key]=c.value;c.continue();return}
     home();ok();
     if(native&&!localStorage.getItem('asked')){
       localStorage.setItem('asked','yes');
       ask('하루 세 번 기록하고 저녁에 생각을 정리할 수 있도록 알림을 켤까요? 시간은 설정에서 바꿀 수 있어요.',async()=>{
         data.enabled=true;await persist('prefs');native.alarms(data.times.join(','));home()
       },'알림 켜기')
     }
   };
 };
}).catch(()=>{$('main').textContent='저장 공간을 열 수 없어요. 일반 브라우저에서 열어 주세요.'});
function persist(key=day,all=false){
 return new Promise((resolve,reject)=>{
   let tx=db.transaction('journal','readwrite'),s=tx.objectStore('journal');
   tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
   if(all){s.clear();for(let k of Object.keys(days()))s.put(days()[k],k)}
   else if(key!=='prefs')s.put(days()[key],key);
   if(key==='prefs'||all)s.put({enabled:data.enabled,times:data.times},'prefs');
 });
}
window.onunhandledrejection=()=>toast('저장에 실패했어요. 공간을 확인하고 다시 시도해 주세요.',8000);
function toast(s,n=2400){clearTimeout(timer);$('output').textContent=s;timer=setTimeout(()=>$('output').textContent='',n)}
function ask(msg,action,label='계속'){
 let d=$('dialog');d.innerHTML=`<h3>${esc(msg)}</h3><div class="row"><button class="soft">취소</button><button class="primary">${label}</button></div>`;
 d.querySelector('.soft').onclick=()=>d.close();d.querySelector('.primary').onclick=()=>{d.close();action()};d.showModal()
}
const paths={home:'M3 11L12 3L21 11V21H15V14H9V21H3Z',album:'M3 4H21V20H3ZM3 16L9 10L14 15L17 12L21 16M16 8h.1',settings:'M3 6H9M13 6H21M3 18H12M16 18H21M9 4H13V8H9ZM12 16H16V20H12Z',pen:'M4 16L16 4L20 8L8 20L3 21ZM13 7L17 11',camera:'M2 7H7L9 4H15L17 7H22V20H2ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13',back:'M15 5L8 12L15 19',next:'M9 5L16 12L9 19'};
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[k]}"/></svg>`;
function show(name,body,nav=false){
 page=name;document.body.dataset.page=name;$('main').innerHTML=body;
 $('nav').innerHTML=nav?['home','album','settings'].map((k,i)=>`<button class="${name===k?'active':''}" onclick="${k}()">${icon(k)}${['오늘','앨범','설정'][i]}</button>`).join(''):'';
 scrollTo(0,0);
}
const head=t=>`<header><button aria-label="뒤로" onclick="back()">${icon('back')}</button><h2>${t}</h2><small>${day.slice(5).replace('-','.')}</small></header>`;
const photo=r=>r.photo?`<img class="photo" alt="기록 사진" src="${esc(r.photo)}">`:'';
const title=r=>r.key||r.note||r.em.join(' · ')||'사진 기록';
function tile(r,fn,info=''){
 return `<button class="tile" onclick="${fn}">${r.photo?`<img class="thumb" alt="" src="${esc(r.photo)}">`:`<span class="thumb">${icon('pen')}</span>`}<div><small>${esc(info)} ${esc(r.time)}</small><b>${esc(title(r))}</b><small>${esc(r.em.join(' · ')||r.note)}</small></div>${icon('next')}</button>`
}
function home(){
 day=today();origin='home';let items=list(),s=session();
 let date=new Date().toLocaleDateString('ko-KR',{month:'long',day:'numeric',weekday:'long'});
 show('home',`<header><div class="logo">Curielle<span> ✦</span></div><button class="plain" onclick="settings()">${native&&data.enabled&&native.allowed()?'알림 켜짐':'알림 설정'} ${icon('settings')}</button></header>
 <div class="row space"><h2>${date}</h2><span class="tag">${items.length}건</span></div>
 <div class="feed">${items.map((r,i)=>`<button class="strip" onclick="detail(${i})">${r.photo?`<img alt="" src="${esc(r.photo)}">`:`<small>${esc(title(r))}</small>`}<time>${esc(r.time)}</time></button>`).join('')||'<div class="empty">아직 오늘의 기록이 없어요.</div>'}</div>
 <button class="soft" onclick="edit()">${icon('camera')} 기록 입력</button>
 <button class="primary" onclick="choose()" ${items.length?'':'disabled'}>${s?.done?'오늘의 생각 다시 보기':s?'생각 정리 이어쓰기':'오늘의 생각 정리하기'} ${icon('next')}</button>
 <p class="sub">기록 하나를 골라 발상과 표현을 하루 한 번 연습해요.</p>`,true)
}
function launch(slot){
 if(!['home','album','settings'].includes(page))return toast('작성 중인 내용을 먼저 마무리해 주세요.');
 if($('dialog').open)$('dialog').close();
 home();if(slot===3)choose();else edit(-1,true)
}
function back(){
 if($('dialog').open)return $('dialog').close();
 if(page==='home')return native?.exit();
 if(page==='train')persist();
 if(page==='edit')return ask('저장하지 않은 변경을 버릴까요?',()=>entry<0?home():detail(entry),'버리기');
 if(page==='detail'&&origin==='album')return album();
 if(page==='editAnswer')return detail(entry);
 home()
}
function edit(idx=-1,camera=false){
 entry=idx;work=idx<0?{key:'',em:[],note:'',time:new Date().toTimeString().slice(0,5),photo:''}:JSON.parse(JSON.stringify(list()[idx]));
 show('edit',head('순간 기록')+`<div id="preview">${photo(work)}</div>
 <input type="file" id="cam" accept="image/*" capture="environment" hidden onchange="attach(this)">
 <input type="file" id="pic" accept="image/*" hidden onchange="attach(this)">
 <div class="row"><button onclick="$('#cam').click()">${icon('camera')} 촬영</button><button onclick="$('#pic').click()">${icon('album')} 사진 선택</button></div>
 <button id="remove" class="plain" style="display:${work.photo?'flex':'none'}" onclick="work.photo='';$('#preview').innerHTML='';this.style.display='none'">사진 빼기</button>
 <label for="key">키워드</label><input id="key" placeholder="떠오르는 단어나 짧은 제목" value="${esc(work.key)}">
 <div class="feel"><button id="mood" aria-expanded="false" onclick="toggleMood()">감정 선택</button>
 <div id="tray" hidden><div id="rail"></div><div class="row"><input id="custom" placeholder="직접 입력" maxlength="24"><button onclick="customMood()">추가</button><button onclick="toggleMood()">완료</button></div></div></div>
 <label for="note">메모</label><textarea id="note" placeholder="그때의 상황이나 생각을 자유롭게 적어 보세요.">${esc(work.note)}</textarea>
 <button id="save" class="primary" onclick="saveEntry()">기록 저장</button>`);
 drawMood();if(camera)$('#cam').click()
}
async function attach(input){
 let f=input.files[0];if(!f)return;
 let save=$('#save');save.disabled=true;
 try{
   let img=await createImageBitmap(f),scale=Math.min(1,1440/Math.max(img.width,img.height)),c=document.createElement('canvas');
   c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));
   c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();
   if(save.isConnected){
     if(entry<0&&input.id==='cam')work.time=new Date().toTimeString().slice(0,5);
     work.photo=c.toDataURL('image/jpeg',.81);$('#preview').innerHTML=photo(work);$('#remove').style.display='flex'}
 }catch{toast('사진을 읽지 못했어요. 다른 사진을 선택해 주세요.')}
 finally{save.disabled=false;input.value=''}
}
async function saveEntry(){
 work.key=$('#key').value.trim();work.note=$('#note').value.trim();
 if($('#custom').value.trim())customMood();
 if(!work.key&&!work.note&&!work.photo&&!work.em.length)return toast('하나 이상 남겨 주세요.');
 days()[day]??={items:[]};
 const idx=entry<0?list().length:entry;list()[idx]=work;
 $('#save').disabled=true;
 try{await persist()}catch(e){$('#save').disabled=false;entry=idx;throw e}
 if(entry<0)home();else detail(idx)
}

function choose(){
 if(day!==today())home();
 if(!list().length)return toast('오늘의 기록을 먼저 남겨 주세요.');
 let s=session();
 if(s)return s.done?detail(s.idx):train();
 show('choose',head('생각 정리')+'<h1>어떤 순간을 더 들여다볼까요?</h1><p class="sub">오늘 남긴 기록 중 하나를 골라 주세요.</p>'+list().map((r,i)=>tile(r,`begin(${i})`)).join(''))
}
function assign(idx,i=-1,avoid=-1){
 const history=Object.fromEntries(Object.entries(days()).filter(([,d])=>d.session).map(([k,d])=>[k,d.session]));
 return pick(day,history,list()[idx],i,avoid)
}
async function begin(idx){
 if(session()?.done)return detail(session().idx);
 days()[day].session={idx,...assign(idx),a:'',b:'',step:2,done:false};
 train();await persist()
}
function resetSelection(){
 ask('작성 중인 답변을 지우고 기록을 다시 고를까요?',async()=>{delete days()[day].session;await persist();choose()})
}
function reroll(){
 let s=session(),first=s.step===2;
 async function replace(){
   Object.assign(s,first?assign(s.idx,-1,s.i):assign(s.idx,s.i,s.f));
   if(first)s.a='';
   s.b='';s.prefer='';train();await persist()
 }
 if(s.b||first&&s.a)ask(first?'발상과 표현 답변을 지우고 질문을 바꿀까요?':'표현 답변을 지우고 질문을 바꿀까요?',replace);
 else replace()
}
const promptBox=q=>`<div class="card prompt"><div class="tag">${esc(q[0])}</div><h2>${esc(q[1])}</h2>${q[2]?`<div class="sub">(예: ${esc(q[2])})</div>`:''}</div>`;
function train(){
 let s=session(),a=s.step===2,r=list()[s.idx];
 if(s.done)return detail(s.idx);
 show('train',head(a?'STEP 2 · 발상':'STEP 3 · 표현')+
 `<div class="card"><div class="row space" style="flex-wrap:wrap"><span class="tag" style="flex:1;min-width:120px">${esc(r.time)} · ${esc(r.em.join(' · '))}</span>${a?'<button class="plain" onclick="resetSelection()">다시 선택</button>':''}</div>
 ${photo(r)}<b>${esc(r.key)}</b><div class="pre">${esc(r.note)}</div>${a?'':`<hr><span class="tag">나의 생각</span><div class="pre">${esc(s.a)}</div>`}</div>
 ${promptBox(a?s.idea:s.form)}
 <textarea aria-label="답변" placeholder="여기에 자유롭게 적어 보세요." oninput="draft(this.value)">${esc(a?s.a:s.b)}</textarea>
 ${!a&&s.f===7?`<label>더 마음에 드는 표현</label><select id="prefer" onchange="session().prefer=this.value;persist()"><option value="">선택하기</option><option ${s.prefer==='처음 표현'?'selected':''}>처음 표현</option><option ${s.prefer==='새 표현'?'selected':''}>새 표현</option></select>`:''}
 <div class="row space"><button class="plain" onclick="reroll()">다른 질문 받기</button><small id="status">자동 저장</small></div>
 <button class="primary" onclick="advance()">${a?'표현으로 넘어가기':'오늘의 생각 저장'}</button>
 ${a?'':'<button class="soft" onclick="previous()">발상 수정</button>'}`)
}
let wait;
function draft(v){
 let s=session();s[s.step===2?'a':'b']=v;
 $('#status').textContent='저장 중';clearTimeout(wait);
 wait=setTimeout(async()=>{await persist();if($('#status'))$('#status').textContent='저장됨'},350)
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&page==='train')persist();
 if(!document.hidden&&page==='home'&&today()!==day)home()
});
setInterval(()=>{if(page==='home'&&today()!==day)home()},30000);
async function previous(){session().step=2;train();await persist()}
async function advance(){
 let s=session();if(s.done)return;
 if(!(s.step===2?s.a:s.b).trim())return toast('생각을 적어 주세요.');
 if(s.step===3&&s.f===7&&!s.prefer)return toast('마음에 드는 표현을 골라 주세요.');
 if(s.step===2){s.step=3;await persist();return train()}
 s.done=true;
 try{await persist()}catch(e){s.done=false;throw e}
 native?.done(day);detail(s.idx);toast('오늘의 생각을 앨범에 담았어요.')
}
function detail(idx){
 entry=idx;let r=list()[idx],s=session(),selected=s?.idx===idx;
 show('detail',head('기록 보기')+`<small>${day} · ${esc(r.time)}</small><h1>${esc(r.key||'순간 기록')}</h1>
 ${photo(r)}<div class="pre">${esc(r.note)}</div><div class="wrap">${r.em.map(m=>`<span class="tag">${esc(m)}</span>`).join('')}</div>
 <div class="row"><button class="plain" onclick="edit(entry)">기록 수정</button>${selected?'':'<button class="plain danger" onclick="erase()">기록 삭제</button>'}</div>
 ${selected?['idea','form'].map((k,j)=>`<section class="card"><div class="tag">STEP ${j+2} · ${esc(s[k][0])}</div><small>${esc(s[k][1])}</small><p class="pre">${esc(j?s.b:s.a)}</p></section>`).join('')+esc(s.prefer?`선택한 표현 · ${s.prefer}`:'')+(s.done?'<button class="soft" onclick="revise()">답변 수정</button>':day===today()?'<button class="primary" onclick="train()">생각 정리 이어쓰기</button>':''):''}
 <button class="primary" onclick="back()">${origin==='album'?'앨범으로':'오늘로 돌아가기'}</button>`)
}
function revise(){
 let s=session();
 show('editAnswer',head('답변 수정')+promptBox(s.idea)+`<textarea id="a">${esc(s.a)}</textarea>`+promptBox(s.form)+`<textarea id="b">${esc(s.b)}</textarea><button class="primary" onclick="commitAnswers()">수정 저장</button>`)
}
async function commitAnswers(){
 if(!$('#a').value.trim()||!$('#b').value.trim())return toast('두 답변을 모두 작성해 주세요.');
 Object.assign(session(),{a:$('#a').value,b:$('#b').value});await persist();detail(entry)
}
function erase(){
 ask('사진과 기록을 삭제할까요?',async()=>{
   let s=session();if(s?.idx===entry)return;
   list().splice(entry,1);if(s&&s.idx>entry)s.idx--;await persist();back()
 },'삭제')
}
function album(){
 origin='album';
 show('album',`<header><h1>앨범</h1><small>기록과 생각</small></header>
 <input id="search" type="search" value="${esc(query)}" placeholder="키워드, 감정, 날짜, 답변 검색" oninput="query=this.value;results()">
 <select style="margin-top:10px" onchange="filter=this.value;results()"><option value="">모든 기록</option>${['사진 있음','생각 정리 완료',...ideas.map(x=>x[0]),...forms.map(x=>x[0])].map(k=>`<option ${filter===k?'selected':''}>${k}</option>`).join('')}</select><div id="results"></div>`,true);
 results()
}
function results(){
 let out='';
 for(let k of Object.keys(days()).sort().reverse()){
   let d=days()[k];
   d.items.forEach((r,j)=>{
     let s=d.session?.idx===j?d.session:null;
     if(filter&&!(filter==='사진 있음'?r.photo:filter==='생각 정리 완료'?s?.done:[s?.idea[0],s?.form[0]].includes(filter)))return;
     let hay=[k,r.key,r.note,...r.em,s?.a,s?.b,s?.idea[0],s?.form[0]].join(' ').toLowerCase();
     if(!query.trim().toLowerCase().split(/\s+/).every(t=>hay.includes(t)))return;
     out+=tile(r,`day='${k}';detail(${j})`,k+(s?.done?' ✦':''))
   })
 }
 $('#results').innerHTML=out||'<p class="card">표시할 기록이 없어요.</p>'
}
function refreshPermission(){
 if($('#exact'))$('#exact').textContent=native.exact()?'정확한 알람 허용됨':'정확한 알람 허용하기';
 if(!native)return;
 if(page==='home'&&$('header .plain'))$('header .plain').innerHTML=(data.enabled&&native.allowed()?'알림 켜짐':'알림 설정')+' '+icon('settings');
 if($('#perm'))$('#perm').textContent='기기 알림 권한 · '+(native.allowed()?'허용':'꺼짐')
}
function settings(){
 show('settings',`<header><h1>설정</h1><small>Curielle 0.1.1</small></header>
 <section class="card"><h2>하루 알림</h2>
 ${native?`<label class="row space">매일 알림 받기<input id="enabled" type="checkbox" ${data.enabled?'checked':''}></label><button id="exact" class="soft" onclick="Device.requestExact()">${native.exact()?"정확한 알람 허용됨":"정확한 알람 허용하기"}</button><p id="perm" class="sub">기기 알림 권한 · ${native.allowed()?'허용':'꺼짐'}</p>`:'<p class="sub">브라우저 체험판에서는 알림을 보내지 않아요. 예약 알림은 Android 앱에서 사용할 수 있어요.</p>'}
 ${data.times.map((t,i)=>`<label class="row space">${['첫 번째 기록','두 번째 기록','세 번째 기록','생각 정리'][i]}<input style="width:58%" type="time" value="${t}"></label>`).join('')}
 <button class="primary" onclick="schedule()">시간 저장</button><p class="sub">절전 상태에서는 알림이 늦어질 수 있어요.</p></section>
 <section class="card"><h2>기록 관리</h2><p class="sub">사진과 답변은 이 기기에 저장돼요. 앱 삭제나 브라우저 데이터 초기화 전에 백업해 주세요. 백업 파일은 암호화되지 않아요.</p>
 <button class="soft" onclick="backup()">사진 포함 백업</button>
 <button class="soft" onclick="$('#restore').click()">백업 복원</button>
 <input type="file" id="restore" accept="application/json" hidden onchange="restore(this)"></section>`,true)
}
async function schedule(){
 let times=Array.from(document.querySelectorAll('[type=time]'),e=>e.value);
 if(times.some((t,i)=>!t||i&&t<=times[i-1]))return toast('시간을 이른 순서대로 지정해 주세요.');
 data.times=times;data.enabled=!!$('#enabled')?.checked;
 await persist('prefs');native?.alarms(data.enabled?times.join(','):'');toast('설정을 저장했어요.')
}
function backup(){
 const s=JSON.stringify(data);
 if(native){
   for(let i=0;i<s.length;){
     let end=Math.min(i+64000,s.length);
     if(/[\uD800-\uDBFF]/.test(s[end-1]))end--;
     if(!native.write(s.slice(i,end),!i,end===s.length))return toast('백업할 공간을 확인해 주세요.');
     i=end
   }
 }else{
   let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([s],{type:'application/json'}));a.download='Curielle-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
}
async function restore(input){
 const file=input.files[0];if(!file)return;input.value='';
 try{
   let v=JSON.parse(await file.text()),str=x=>typeof x==='string';
   if(v.version!==1||!Array.isArray(v.times)||v.times.length!==4||!v.times.every(t=>str(t)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t))||v.days?.constructor!==Object)throw Error();
   for(let [k,d] of Object.entries(v.days)){
     if(!/^\d{4}-\d\d-\d\d$/.test(k)||!Array.isArray(d.items)||!d.items.every(r=>[r.key,r.note,r.time,r.photo].every(str)&&(!r.photo||/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(r.photo))&&Array.isArray(r.em)&&r.em.every(str)))throw Error();
     let s=d.session;
     if(s&&(!Number.isInteger(s.idx)||!d.items[s.idx]||![2,3].includes(s.step)||!ideas[s.i]||!forms[s.f]||![s.a,s.b].every(str)||![s.idea,s.form].every(q=>Array.isArray(q)&&q.length>=2&&q.every(str))))throw Error()
   }
   ask('현재 기록 전체를 백업 파일의 기록으로 교체할까요?',async()=>{
     let old=data;data=v;data.enabled=false;
     try{await persist('prefs',true)}catch(e){data=old;throw e}
     native?.alarms('');native?.done(days()[today()]?.session?.done?today():'');home();toast('복원 완료 · 알림은 설정에서 다시 켜 주세요.')
   },'복원')
 }catch{toast('Curielle 백업 파일을 확인해 주세요.')}
}
function drawMood(){
 const rail=$('#rail'),x=rail.scrollLeft;
 $('#mood').textContent=(work.em.join(' · ')||'감정 선택')+'  ▾';
 const choices=[...new Set([...moods,...work.em])];
 rail.innerHTML=choices.map(m=>`<button class="chip ${work.em.includes(m)?'on':''}" aria-pressed="${work.em.includes(m)}">${esc(m)}</button>`).join('');
 rail.scrollLeft=x;
 rail.onclick=e=>{
   if(!e.target.matches('.chip'))return;
   const m=e.target.textContent;
   work.em=work.em.includes(m)?work.em.filter(x=>x!==m):[...work.em,m];
   drawMood()
 }
}
function customMood(){
 const v=$('#custom').value.trim();
 if(v&&!work.em.includes(v))work.em.push(v);
 $('#custom').value='';drawMood()
}
function toggleMood(){
 const panel=$('#tray');panel.hidden=!panel.hidden;
 $('#mood').setAttribute('aria-expanded',String(!panel.hidden))
}
document.addEventListener('pointerdown',e=>{
 if(page==='edit'&&!e.target.closest('.feel')&&!$('#tray').hidden)toggleMood()
});
function reveal(){
 const el=document.activeElement;
 if(el?.matches('textarea,input:not([type=file])'))requestAnimationFrame(()=>el.scrollIntoView({block:'nearest'}))
}
window.addEventListener('resize',reveal);
window.visualViewport?.addEventListener('resize',reveal);
document.addEventListener('focusin',()=>setTimeout(reveal,250));
