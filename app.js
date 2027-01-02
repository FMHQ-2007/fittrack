'use strict';
const KEY='fittrack-v1';
const $=s=>document.querySelector(s);
const DB=(()=>{try{return JSON.parse(localStorage.getItem(KEY))}catch(e){return null}})()||{goals:{kcal:2400,p:140,c:250,f:70},food:{},work:{},customFoods:[]};
const save=()=>localStorage.setItem(KEY,JSON.stringify(DB));
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();

const EX={
'صدر':['Barbell Bench Press','Incline Barbell Bench Press','Dumbbell Bench Press','Incline Dumbbell Press','Decline Bench Press','Chest Fly (Dumbbell)','Cable Crossover','Pec Deck','Push-Up','Chest Dip','Machine Chest Press'],
'ظهر':['Deadlift','Pull-Up','Chin-Up','Lat Pulldown','Barbell Row','Dumbbell Row','Seated Cable Row','T-Bar Row','Face Pull','Straight-Arm Pulldown','Back Extension'],
'أكتاف':['Overhead Press','Dumbbell Shoulder Press','Arnold Press','Lateral Raise','Front Raise','Rear Delt Fly','Upright Row','Machine Shoulder Press','Barbell Shrug','Dumbbell Shrug'],
'بايسبس':['Barbell Curl','Dumbbell Curl','Hammer Curl','Preacher Curl','Incline Dumbbell Curl','Cable Curl','Concentration Curl'],
'ترايسبس':['Triceps Pushdown','Skull Crusher','Overhead Triceps Extension','Close-Grip Bench Press','Triceps Dip','Rope Pushdown','Kickback'],
'أرجل':['Back Squat','Front Squat','Leg Press','Romanian Deadlift','Walking Lunge','Bulgarian Split Squat','Leg Extension','Lying Leg Curl','Seated Leg Curl','Hack Squat','Hip Thrust','Goblet Squat'],
'سمانة':['Standing Calf Raise','Seated Calf Raise','Leg Press Calf Raise'],
'بطن':['Crunch','Hanging Leg Raise','Plank','Cable Crunch','Russian Twist','Ab Wheel Rollout','Sit-Up'],
'كارديو':['Treadmill','Running','Cycling','Rowing Machine','Elliptical','Stair Climber','Jump Rope','Swimming']
};
const MEALS=['وجبة','سناك','عصير','قهوة','أخرى'];
const FOODS=[['Chicken breast 100g',165,31,0,4],['Cooked rice 100g',130,3,28,0.3],['Egg (1 large)',72,6,0.4,5],['Banana',105,1,27,0.4],['Oats 40g',150,5,27,3],['Whey scoop',120,24,3,1],['Milk 250ml',120,8,12,5],['Bread slice',80,3,15,1],['Tuna can',120,26,0,1],['Almonds 28g',165,6,6,14],['Greek yogurt 170g',100,17,6,0.7],['Apple',95,0.5,25,0.3],['Dates (3)',200,1,54,0],['Olive oil 1 tbsp',119,0,0,14],['Beef 100g',250,26,0,15]];

const AR_D=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const AR_M=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const parse=s=>{const[a,b,c]=s.split('-');return new Date(+a,+b-1,+c)};
const addD=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return iso(d)};
const fmt=s=>{const d=parse(s);return AR_D[d.getDay()]+' '+d.getDate()+' '+AR_M[d.getMonth()]+' '+d.getFullYear()};
const nf=n=>Math.round(n).toLocaleString('en-US');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

let tab='today',date=iso(new Date()),muscle='صدر',timer=null;
const TABS=[['today','🍽️','اليوم'],['work','🏋️','تمارين'],['review','📊','المراجعة'],['set','⚙️','الإعدادات']];

function nav(){$('#tabs').innerHTML=TABS.map(t=>`<button class="${tab===t[0]?'on':''}" data-t="${t[0]}"><b>${t[1]}</b>${t[2]}</button>`).join('');
 $('#tabs').querySelectorAll('button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;render()})}
function render(){nav();({today:vToday,work:vWork,review:vReview,set:vSet})[tab]();scrollTo(0,0)}
function dateBar(){return `<div class="row" style="margin-bottom:12px"><button id="nx">‹</button><div style="text-align:center"><h1>${fmt(date)}</h1><div class="mu">${date===iso(new Date())?'اليوم':`<a id="td" style="color:var(--ac)">الرجوع لليوم</a>`}</div></div><button id="pv">›</button></div>`}
function bindDate(){$('#pv').onclick=()=>{date=addD(date,-1);render()};$('#nx').onclick=()=>{date=addD(date,1);render()};const t=$('#td');if(t)t.onclick=()=>{date=iso(new Date());render()}}
function modal(h){const m=$('#modal');m.innerHTML=`<div class="sheet">${h}</div>`;m.hidden=false;m.onclick=e=>{if(e.target===m)closeM()}}
function closeM(){$('#modal').hidden=true}

const tot=a=>a.reduce((s,x)=>({k:s.k+x.kcal,p:s.p+x.p,c:s.c+x.c,f:s.f+x.f}),{k:0,p:0,c:0,f:0});

function vToday(){
 const L=DB.food[date]||[],T=tot(L),G=DB.goals,pct=Math.min(1,T.k/G.kcal),R=70,C=2*Math.PI*R;
 const mac=(n,v,g)=>`<div class="card"><div class="mu">${n}</div><b>${nf(v)}</b><span class="mu"> / ${g} غ</span><div class="bar"><i style="width:${Math.min(100,v/g*100)}%"></i></div></div>`;
 $('#view').innerHTML=dateBar()+`<div class="card"><div class="ring"><svg width="170" height="170"><circle cx="85" cy="85" r="${R}" fill="none" stroke="#1d2521" stroke-width="13"/><circle cx="85" cy="85" r="${R}" fill="none" stroke="${T.k>G.kcal?'#f5a524':'#22c880'}" stroke-width="13" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-pct)}"/></svg><div><big>${nf(T.k)}</big><span class="mu">من ${nf(G.kcal)} سعرة</span><span class="mu">المتبقي ${nf(Math.max(0,G.kcal-T.k))}</span></div></div></div>
 <div class="g3">${mac('بروتين',T.p,G.p)}${mac('كارب',T.c,G.c)}${mac('دهون',T.f,G.f)}</div>
 <div class="row"><h2>الوجبات</h2><button class="p" id="add">+ إضافة</button></div>
 <div class="card">${L.length?L.map(x=>`<div class="item"><div><b>${esc(x.name)}</b> <span class="mu">· ${esc(x.type)}</span><div class="mu">ب ${nf(x.p)} · ك ${nf(x.c)} · د ${nf(x.f)}</div></div><div><b>${nf(x.kcal)}</b> <button class="d" data-d="${x.id}">✕</button></div></div>`).join(''):'<div class="mu">ما سجلت شي بعد. اضغط "إضافة" كل ما تاكل شي.</div>'}</div>`;
 bindDate();$('#add').onclick=()=>addFood();
 document.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{DB.food[date]=L.filter(x=>x.id!==b.dataset.d);save();render()});
}
function addFood(pre){
 const all=[...DB.customFoods,...FOODS];
 modal(`<h1>إضافة للأكل</h1><div class="chips" id="ty" style="margin:10px 0">${MEALS.map((m,i)=>`<button class="${i?'':'on'}" data-m="${m}">${m}</button>`).join('')}</div>
 <input id="q" placeholder="ابحث عن أكلة... (أو اكتب اسم جديد)"><div id="res" style="max-height:140px;overflow:auto"></div>
 <input id="n" placeholder="الاسم"><div class="g3"><input id="k" type="number" inputmode="decimal" placeholder="سعرات"><input id="p" type="number" inputmode="decimal" placeholder="بروتين"><input id="c" type="number" inputmode="decimal" placeholder="كارب"></div><input id="f" type="number" inputmode="decimal" placeholder="دهون (غ)">
 <label class="mu"><input type="checkbox" id="sv" style="width:auto"> احفظها في أطعماتي</label>
 <div class="row" style="margin-top:10px"><button id="x">إلغاء</button><button class="p" id="ok" style="flex:1">حفظ</button></div>`);
 let type='وجبة';
 document.querySelectorAll('#ty button').forEach(b=>b.onclick=()=>{type=b.dataset.m;document.querySelectorAll('#ty button').forEach(x=>x.classList.toggle('on',x===b))});
 const show=()=>{const q=$('#q').value.trim().toLowerCase();$('#res').innerHTML=all.filter(f=>!q||f[0].toLowerCase().includes(q)).slice(0,8).map((f,i)=>`<div class="item" data-i="${all.indexOf(f)}"><span>${esc(f[0])}</span><span class="mu">${f[1]} سعرة</span></div>`).join('');
  document.querySelectorAll('#res .item').forEach(e=>e.onclick=()=>{const f=all[+e.dataset.i];$('#n').value=f[0];$('#k').value=f[1];$('#p').value=f[2];$('#c').value=f[3];$('#f').value=f[4]})};
 $('#q').oninput=show;show();$('#x').onclick=closeM;
 $('#ok').onclick=()=>{const name=$('#n').value.trim()||$('#q').value.trim();const kcal=+$('#k').value||0;if(!name&&!kcal)return;
  const e={id:uid(),type,name:name||type,kcal,p:+$('#p').value||0,c:+$('#c').value||0,f:+$('#f').value||0,t:Date.now()};
  (DB.food[date]=DB.food[date]||[]).push(e);
  if($('#sv').checked&&name)DB.customFoods.unshift([name,e.kcal,e.p,e.c,e.f]);
  save();closeM();render()};
}

function vWork(){
 const L=DB.work[date]||[];
 $('#view').innerHTML=dateBar()+`<div class="chips">${Object.keys(EX).map(m=>`<button class="${m===muscle?'on':''}" data-m="${m}">${m}</button>`).join('')}</div>
 <div class="card">${EX[muscle].map(e=>`<div class="item" data-e="${esc(e)}"><div><b dir="ltr">${e}</b>${(()=>{const p=lastSets(e);return p?`<div class="mu" dir="ltr" style="text-align:right">آخر مرة: ${p[0].w}kg × ${p[0].r}${p.length>1?' ...':''}</div>`:''})()}</div><span class="mu">+ تسجيل</span></div>`).join('')}</div>
 <h2>تمارين هذا اليوم</h2><div class="card">${L.length?L.map(w=>`<div style="padding:8px 0;border-bottom:1px solid #222c27"><div class="row"><b dir="ltr">${esc(w.ex)}</b><button class="d" data-r="${w.id}">✕</button></div><div class="mu">${w.muscle} · ${w.sets.length} جلسات</div><div class="mu" dir="ltr" style="text-align:right">${w.sets.map(s=>s.r?`${s.w}kg×${s.r}`:'').join('  ')}</div></div>`).join(''):'<div class="mu">ما سجلت تمارين لهذا اليوم.</div>'}</div>
 <div class="card row"><span>⏱️ مؤقت الراحة <b id="tm"></b></span><span><button data-s="60">1:00</button> <button data-s="90">1:30</button> <button data-s="120">2:00</button></span></div>`;
 bindDate();
 document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{muscle=b.dataset.m;render()});
 document.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>logEx(b.dataset.e));
 document.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{DB.work[date]=L.filter(x=>x.id!==b.dataset.r);save();render()});
 document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>startTimer(+b.dataset.s));
}
function startTimer(s){clearInterval(timer);let t=s;const el=()=>$('#tm');const tick=()=>{if(el())el().textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');if(t--<=0){clearInterval(timer);if(el())el().textContent='خلص!';if(navigator.vibrate)navigator.vibrate([300,100,300])}};tick();timer=setInterval(tick,1000)}
function lastSets(ex){const ds=Object.keys(DB.work).filter(d=>d<date).sort().reverse();for(const d of ds){const w=DB.work[d].find(x=>x.ex===ex);if(w){const s=w.sets.slice();s.d=d;return s}}return null}
function logEx(ex){
 const prev=lastSets(ex);let n=prev?prev.length:2;const rows=()=>Array.from({length:n},(_,i)=>`<span class="mu">${i+1}</span><input type="number" inputmode="decimal" placeholder="كجم" class="w" value="${prev&&prev[i]?prev[i].w:''}"><input type="number" inputmode="numeric" placeholder="تكرار" class="r" value="${prev&&prev[i]?prev[i].r:''}"><span></span>`).join('');
 modal(`<h1 dir="ltr" style="text-align:right">${ex}</h1><div class="mu">${prev?`<div class="card" style="background:var(--card2);margin:8px 0">⏮️ <b>آخر مرة</b> (${fmt(prev.d)}):<div dir="ltr" style="text-align:right;margin-top:4px"><b>${prev.map(t=>t.w+'kg × '+t.r).join('  ·  ')}</b></div><div class="mu">الخانات معبّأة بنفس الأرقام، عدّلها حسب وزنك الحين.</div></div>`:'أول مرة تسجله'}</div><div class="sets" id="st" style="margin:10px 0">${rows()}</div>
 <button id="ms">+ جلسة (Set)</button><div class="row" style="margin-top:12px"><button id="x">إلغاء</button><button class="p" id="ok" style="flex:1">حفظ التمرين</button></div>`);
 $('#ms').onclick=()=>{const v=[...document.querySelectorAll('#st input')].map(i=>i.value);n++;$('#st').innerHTML=rows();document.querySelectorAll('#st input').forEach((i,k)=>{if(v[k]!==undefined)i.value=v[k]})};
 $('#x').onclick=closeM;
 $('#ok').onclick=()=>{const w=[...document.querySelectorAll('#st .w')],r=[...document.querySelectorAll('#st .r')];const sets=w.map((x,i)=>({w:+x.value||0,r:+r[i].value||0})).filter(s=>s.r>0);if(!sets.length)return;
  (DB.work[date]=DB.work[date]||[]).push({id:uid(),ex,muscle,sets});save();closeM();render();startTimer(90)};
}

function weekStart(s){const d=parse(s);d.setDate(d.getDate()-d.getDay());return iso(d)}
function weekStats(ws){let kc=0,days=0,P=0,C=0,F=0,vol=0,sets=0,sess=0;const mus={};
 for(let i=0;i<7;i++){const d=addD(ws,i);const f=DB.food[d];if(f&&f.length){const t=tot(f);kc+=t.k;P+=t.p;C+=t.c;F+=t.f;days++}
  const w=DB.work[d];if(w&&w.length){sess++;w.forEach(x=>x.sets.forEach(s=>{vol+=s.w*s.r;sets++;mus[x.muscle]=(mus[x.muscle]||0)+1}))}}
 const a=x=>days?x/days:0;return{days,kcal:a(kc),p:a(P),c:a(C),f:a(F),vol,sets,sess,mus}}
function prs(ws){const best={};Object.keys(DB.work).filter(d=>d<ws).forEach(d=>DB.work[d].forEach(w=>w.sets.forEach(s=>{best[w.ex]=Math.max(best[w.ex]||0,s.w)})));
 const out=[];for(let i=0;i<7;i++)(DB.work[addD(ws,i)]||[]).forEach(w=>{const m=Math.max(...w.sets.map(s=>s.w));if(m>0&&m>(best[w.ex]||0)&&best[w.ex]!==undefined&&!out.find(o=>o[0]===w.ex))out.push([w.ex,m])});return out}
function vReview(){
 const ws=weekStart(date),pw=addD(ws,-7),A=weekStats(ws),B=weekStats(pw);
 const row=(n,a,b,u='',inv=false)=>{const d=b?((a-b)/b*100):null;const cls=d===null||Math.abs(d)<.5?'':((d>0)!==inv?'up':'dn');return `<div class="cmp"><span>${n}</span><b>${nf(a)}${u}</b><span class="mu">${nf(b)}${u}</span><span class="${cls}">${d===null?'—':(d>0?'+':'')+Math.round(d)+'%'}</span></div>`};
 const pr=prs(ws);
 $('#view').innerHTML=`<div class="row" style="margin-bottom:12px"><button id="pv">›</button><div style="text-align:center"><h1>المراجعة الأسبوعية</h1><div class="mu">${fmt(ws)} → ${fmt(addD(ws,6))}</div></div><button id="nx">‹</button></div>
 <div class="card"><div class="cmp mu"><span></span><span>هذا الأسبوع</span><span>السابق</span><span>التغير</span></div>
 <h2 style="margin:6px 0">🍽️ الأكل</h2>${row('أيام مسجلة',A.days,B.days)}${row('متوسط السعرات',A.kcal,B.kcal)}${row('بروتين',A.p,B.p,'غ')}${row('كارب',A.c,B.c,'غ')}${row('دهون',A.f,B.f,'غ')}
 <h2 style="margin:14px 0 6px">🏋️ التمارين</h2>${row('أيام تمرين',A.sess,B.sess)}${row('عدد الجلسات',A.sets,B.sets)}${row('الحجم (كجم)',A.vol,B.vol)}</div>
 <div class="card"><b>العضلات هذا الأسبوع</b><div class="mu" style="margin-top:6px">${Object.keys(A.mus).length?Object.entries(A.mus).map(([m,c])=>`${m}: ${c}`).join(' · '):'لا يوجد'}</div>
 <div class="mu" style="margin-top:6px">${Object.keys(EX).filter(m=>m!=='كارديو'&&!A.mus[m]).length&&A.sess?'ما تدربتها: '+Object.keys(EX).filter(m=>m!=='كارديو'&&!A.mus[m]).join('، '):''}</div></div>
 <div class="card"><b>🏆 أرقام قياسية جديدة</b>${pr.length?pr.map(p=>`<div class="item"><span dir="ltr">${p[0]}</span><b>${p[1]} kg</b></div>`).join(''):'<div class="mu" style="margin-top:6px">لا يوجد هذا الأسبوع</div>'}</div>
 <div class="card mu">✨ تحليل Gemini بالعربي يضاف في المرحلة القادمة.</div>`;
 $('#pv').onclick=()=>{date=addD(ws,-7);render()};$('#nx').onclick=()=>{date=addD(ws,7);render()};
}

function vSet(){const G=DB.goals;
 $('#view').innerHTML=`<h1 style="margin-bottom:12px">الإعدادات</h1><div class="card"><b>أهدافك اليومية</b>
 <div class="mu">السعرات</div><input id="gk" type="number" value="${G.kcal}"><div class="mu">بروتين (غ)</div><input id="gp" type="number" value="${G.p}"><div class="mu">كارب (غ)</div><input id="gc" type="number" value="${G.c}"><div class="mu">دهون (غ)</div><input id="gf" type="number" value="${G.f}"><button class="p" id="sg" style="margin-top:8px">حفظ الأهداف</button></div>
 <div class="card"><b>نسخة احتياطية</b><div class="mu" style="margin:6px 0">صدّر بياناتك واحفظها (مثلاً في الملفات). مهم لأن iOS قد يمسح بيانات المواقع.</div><button id="ex">تصدير</button> <button id="im">استيراد</button><input type="file" id="fi" accept=".json" hidden></div>
 <div class="card mu">حالة: يعمل بدون إنترنت ✓ · البيانات محفوظة على جوالك.</div>`;
 $('#sg').onclick=()=>{DB.goals={kcal:+$('#gk').value||2400,p:+$('#gp').value||0,c:+$('#gc').value||0,f:+$('#gf').value||0};save();alert('تم الحفظ')};
 $('#ex').onclick=async()=>{const b=new Blob([JSON.stringify(DB)],{type:'application/json'});const f=new File([b],'fittrack-'+iso(new Date())+'.json',{type:'application/json'});
  if(navigator.canShare&&navigator.canShare({files:[f]}))try{await navigator.share({files:[f]});return}catch(e){return}
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=f.name;a.click()};
 $('#im').onclick=()=>$('#fi').click();
 $('#fi').onchange=e=>{const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!d.food||!d.work)throw 0;Object.assign(DB,d);save();alert('تم الاستيراد');render()}catch(x){alert('ملف غير صالح')}};r.readAsText(e.target.files[0])};
}

render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
