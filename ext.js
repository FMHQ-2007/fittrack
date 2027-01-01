'use strict';
/* ===== الإضافات: Gemini + باركود + بحث أونلاين + الوزن + السلسلة ===== */
if(DB.gem&&DB.gem.model==='gemini-2.5-flash'){DB.gem.model='gemini-3.5-flash-lite';save()}
DB.weight=DB.weight||{};DB.chat=DB.chat||[];DB.gem=DB.gem||{key:'',model:'gemini-3.5-flash-lite'};

// ---------- Gemini ----------
async function gem(contents,sys,json){
 if(!DB.gem.key)throw new Error('أضف مفتاح Gemini من الإعدادات أول.');
 if(!navigator.onLine)throw new Error('لا يوجد إنترنت.');
 const body={contents,systemInstruction:{parts:[{text:sys||'أنت مساعد لياقة وتغذية ودود. جاوب بالعربي باختصار ووضوح.'}]}};
 if(json)body.generationConfig={responseMimeType:'application/json'};
 const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(DB.gem.model||'gemini-3.5-flash-lite')}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':DB.gem.key},body:JSON.stringify(body)});
 const d=await r.json();
 if(!r.ok)throw new Error((d.error&&d.error.message)||('خطأ '+r.status));
 const t=d.candidates&&d.candidates[0]&&d.candidates[0].content&&d.candidates[0].content.parts;
 if(!t)throw new Error('ما جاء رد من Gemini.');
 return t.map(p=>p.text||'').join('');
}
function ctxText(){
 const today=iso(new Date()),days=[];
 for(let i=13;i>=0;i--){const d=addD(today,-i),f=DB.food[d]||[],w=DB.work[d]||[];if(!f.length&&!w.length)continue;
  const T=tot(f);days.push(`${d}: أكل ${nf(T.k)} سعرة (ب${nf(T.p)} ك${nf(T.c)} د${nf(T.f)}) [${f.map(x=>x.name+' '+nf(x.kcal)).join('، ')}]`+(w.length?` | تمارين: ${w.map(x=>x.ex+' '+x.sets.map(s=>s.w+'x'+s.r).join(',')).join('؛ ')}`:'')+(DB.weight[d]?` | الوزن ${DB.weight[d]}`:''))}
 const G=DB.goals;return `اليوم ${today}. أهداف المستخدم اليومية: ${G.kcal} سعرة، بروتين ${G.p}غ، كارب ${G.c}غ، دهون ${G.f}غ.\nسجل آخر 14 يوم:\n`+(days.join('\n')||'لا توجد بيانات.');
}
function toB64(file,max=900){return new Promise((res,rej)=>{const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{const s=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=img.width*s;c.height=img.height*s;c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.8).split(',')[1])};img.onerror=rej;img.src=u})}
async function analyzePhoto(file){
 const b=await toB64(file);
 const t=await gem([{role:'user',parts:[{inlineData:{mimeType:'image/jpeg',data:b}},{text:'قدّر هذه الوجبة. أعد JSON فقط بهذا الشكل: {"name":"اسم الوجبة بالإنجليزي أو العربي","kcal":رقم,"p":بروتين بالغرام,"c":كارب بالغرام,"f":دهون بالغرام} للكمية الظاهرة بالصورة كاملة.'}]}],'أنت خبير تغذية. أعد JSON فقط.',true);
 return JSON.parse(t.replace(/```json|```/g,'').trim());
}

function vAI(){
 const hasKey=!!DB.gem.key;
 $('#view').innerHTML=`<div class="row" style="margin-bottom:10px"><h1>✨ المساعد</h1>${DB.chat.length?'<button id="clr">مسح</button>':''}</div>
 ${hasKey?'':'<div class="card">أول شي أضف مفتاح Gemini المجاني من <b>الإعدادات</b>.<br><button class="p" id="gs" style="margin-top:8px">فتح الإعدادات</button></div>'}
 <div id="chat">${DB.chat.map((m,i)=>`<div class="card" style="${m.r==='u'?'background:#12362a':''}">${esc(m.t).replace(/\n/g,'<br>')}${(m.log&&m.log.length)||(m.work&&m.work.length)?`<div style="margin-top:8px;border-top:1px solid #2a3530;padding-top:8px">${(m.log||[]).map(x=>`<div class="row"><span>${esc(x.name)}</span><b>${nf(x.kcal)} سعرة</b></div>`).join('')}${(m.work||[]).map(x=>`<div class="row"><span dir="ltr">${esc(x.ex)}</span><b dir="ltr">${x.sets.map(t=>t.w+'×'+t.r).join(' ')}</b></div>`).join('')}${m.done?'<div class="up" style="margin-top:6px">✓ تم التسجيل في اليوم</div>':`<button class="p" data-lg="${i}" style="margin-top:8px;width:100%">✅ سجّلها في اليوم</button>`}</div>`:''}</div>`).join('')||'<div class="mu card">اسألني عن أكلك، سعراتك، تمارينك... مثلاً: «كم باقي لي بروتين اليوم؟» أو «وش آكل عشاء؟»</div>'}</div>
 <div style="position:sticky;bottom:calc(78px + env(safe-area-inset-bottom))"><div class="card row" style="gap:6px;margin:0"><label style="font-size:24px">📷<input type="file" id="ph" accept="image/*" hidden></label><input id="msg" placeholder="اكتب سؤالك..." style="margin:0"><button class="p" id="snd">إرسال</button></div></div>`;
 document.querySelectorAll('[data-lg]').forEach(b=>b.onclick=()=>{const m=DB.chat[+b.dataset.lg],d=iso(new Date());(DB.food[d]=DB.food[d]||[]);(m.log||[]).forEach(x=>DB.food[d].push({id:uid(),type:x.type||'وجبة',name:x.name,kcal:+x.kcal||0,p:+x.p||0,c:+x.c||0,f:+x.f||0,t:Date.now()}));(m.work||[]).forEach(x=>(DB.work[d]=DB.work[d]||[]).push({id:uid(),ex:x.ex,muscle:x.muscle||'أخرى',sets:x.sets.map(t=>({w:+t.w||0,r:+t.r||0})).filter(t=>t.r>0)}));m.done=true;save();vAI()});
 const gs=$('#gs');if(gs)gs.onclick=()=>{tab='set';render()};
 const clr=$('#clr');if(clr)clr.onclick=()=>{DB.chat=[];save();render()};
 let img=null;
 $('#ph').onchange=e=>{img=e.target.files[0];if(img)$('#msg').placeholder='📷 صورة مرفقة — اكتب سؤالك أو أرسل'};
 const send=async()=>{const q=$('#msg').value.trim();if(!q&&!img)return;
  DB.chat.push({r:'u',t:(img?'📷 ':'')+(q||'قدّر لي هذي الوجبة')});$('#msg').value='';
  const f=img;img=null;save();vAI();$('#chat').insertAdjacentHTML('beforeend','<div class="card mu" id="wt">يكتب...</div>');scrollTo(0,document.body.scrollHeight);
  try{
   const hist=DB.chat.slice(-11,-1).map(m=>({role:m.r==='u'?'user':'model',parts:[{text:m.t}]}));
   const parts=[];if(f)parts.push({inlineData:{mimeType:'image/jpeg',data:await toB64(f)}});parts.push({text:q||'قدّر السعرات والماكروز لهذي الوجبة.'});
   const SYS='أنت مساعد لياقة وتغذية ودود داخل تطبيق تتبع. جاوب بالعربي باختصار ووضوح، واستخدم بيانات المستخدم عند الحاجة.\nأعد دائماً JSON فقط بالشكل: {"reply":"ردك النصي","log":[],"work":[]}. إذا ذكر المستخدم أنه أكل أو شرب شيئاً (أو أرفق صورة وجبة يريد تسجيلها) فضع في log عنصراً لكل صنف: {"type":"وجبة|سناك|عصير|قهوة|أخرى","name":"الاسم","kcal":رقم,"p":بروتين غ,"c":كارب غ,"f":دهون غ} بتقدير معقول، واذكر التقدير في reply. وإذا ذكر أنه تمرّن (مثل: سويت بنش 80 كجم 3 مجموعات 8 تكرار) فضع في work عنصراً لكل تمرين: {"ex":"اسم التمرين بالإنجليزي الشائع مثل Barbell Bench Press","muscle":"صدر|ظهر|أكتاف|بايسبس|ترايسبس|أرجل|سمانة|بطن|كارديو","sets":[{"w":الوزن بالكجم,"r":التكرار}, ...]} مع عنصر لكل مجموعة (كرر المجموعات المتشابهة). لا تخترع أرقاماً لم يذكرها؛ إذا ناقصة اسأله في reply. إذا كان مجرد سؤال فاترك log و work فارغين.\n'+ctxText();
   const raw=await gem([...hist,{role:'user',parts}],SYS,true);
   let o;try{o=JSON.parse(raw.replace(/```json|```/g,'').trim())}catch(e){o={reply:raw,log:[]}}
   DB.chat.push({r:'m',t:o.reply||'',log:Array.isArray(o.log)?o.log.filter(x=>x&&x.name):[],work:Array.isArray(o.work)?o.work.filter(x=>x&&x.ex&&Array.isArray(x.sets)&&x.sets.length):[]});
  }catch(e){DB.chat.push({r:'m',t:'⚠️ '+e.message})}
  DB.chat=DB.chat.slice(-40);save();vAI();scrollTo(0,document.body.scrollHeight)};
 $('#snd').onclick=send;$('#msg').onkeydown=e=>{if(e.key==='Enter')send()};
}

// ---------- ربط الشاشات ----------
TABS.splice(2,0,['ai','✨','المساعد']);
const _render=render;
render=function(){nav();({today:vToday,work:vWork,ai:vAI,review:vReview,set:vSet})[tab]();if(tab!=='ai')scrollTo(0,0)};
nav();

// ---------- السلسلة ----------
function streak(){let s=0,d=iso(new Date());if(!(DB.food[d]||[]).length)d=addD(d,-1);while((DB.food[d]||[]).length){s++;d=addD(d,-1)}return s}
const _vToday=vToday;
vToday=function(){_vToday();const s=streak();if(s>0)$('#view').insertAdjacentHTML('afterbegin',`<div class="card row" style="padding:10px"><span>🔥 سلسلة الالتزام بالتسجيل</span><b>${s} ${s>10?'يوم':'أيام'}</b></div>`)};

// ---------- الأكل: باركود + أونلاين + صورة ----------
function ofn(p){const n=p.nutriments||{};return [p.product_name||'منتج',n['energy-kcal_100g']||0,n.proteins_100g||0,n.carbohydrates_100g||0,n.fat_100g||0]}
let base=null;
function setBase(f){base=f;fillScaled();$('#gr').hidden=false;$('#gm').value=100}
function fillScaled(){if(!base)return;const m=(+$('#gm').value||0)/100;$('#n').value=base[0]+` (${$('#gm').value||0}g)`;[['k',1],['p',2],['c',3],['f',4]].forEach(([id,i])=>$('#'+id).value=Math.round(base[i]*m*10)/10)}
const _addFood=addFood;
addFood=function(){
 _addFood();base=null;
 const q=$('#q');
 q.insertAdjacentHTML('beforebegin',`<div class="chips" style="margin-bottom:6px;flex-wrap:wrap"><button id="bc">📷 باركود</button><button id="ph2">📸 صوّر وجبتك</button><button id="on">🌐 بحث أونلاين</button></div><div id="sc" hidden><div id="rd" style="width:100%"></div><button id="sx" style="margin:6px 0">إيقاف الكاميرا</button></div><input type="file" id="pf" accept="image/*" hidden>`);
 $('#n').insertAdjacentHTML('afterend','<div id="gr" hidden class="row"><span class="mu">الكمية (غرام)</span><input id="gm" type="number" inputmode="decimal" value="100" style="width:110px"></div>');
 $('#gm').oninput=fillScaled;
 let sc=null;const stop=async()=>{if(sc){try{await sc.stop()}catch(e){}sc=null}$('#sc').hidden=true};
 $('#x').addEventListener('click',stop);
 $('#sx').onclick=stop;
 $('#bc').onclick=async()=>{
  if(typeof Html5Qrcode==='undefined')return alert('مكتبة الباركود غير جاهزة.');
  $('#sc').hidden=false;sc=new Html5Qrcode('rd');
  try{await sc.start({facingMode:'environment'},{fps:10,qrbox:{width:250,height:120}},async code=>{await stop();lookup(code)})}catch(e){$('#sc').hidden=true;alert('ما قدرت أفتح الكاميرا. اسمح لها من إعدادات Safari، أو اكتب رقم الباركود في خانة البحث.')}};
 const lookup=async code=>{$('#res').innerHTML='<div class="mu">جاري البحث...</div>';
  try{const r=await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,nutriments`);const d=await r.json();
   if(d.status!==1)throw 0;$('#res').innerHTML='';setBase(ofn(d.product))}catch(e){$('#res').innerHTML='<div class="mu">المنتج ما لقيته. أدخله يدوي.</div>'}};
 $('#on').onclick=async()=>{const t=q.value.trim();if(!t)return alert('اكتب اسم الأكل في خانة البحث أول.');
  if(/^\d{8,14}$/.test(t))return lookup(t);
  $('#res').innerHTML='<div class="mu">جاري البحث...</div>';
  try{const r=await fetch(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(t)}&search_simple=1&action=process&json=1&page_size=10&fields=product_name,nutriments`);const d=await r.json();
   const L=(d.products||[]).filter(p=>p.product_name&&p.nutriments&&p.nutriments['energy-kcal_100g']).map(ofn);
   if(!L.length)throw 0;$('#res').innerHTML=L.map((f,i)=>`<div class="item" data-o="${i}"><span>${esc(f[0])}</span><span class="mu">${Math.round(f[1])}/100g</span></div>`).join('');
   document.querySelectorAll('[data-o]').forEach(e=>e.onclick=()=>{setBase(L[+e.dataset.o]);$('#res').innerHTML=''})}catch(e){$('#res').innerHTML='<div class="mu">ما لقيت نتائج (أو ما فيه نت).</div>'}};
 $('#ph2').onclick=()=>$('#pf').click();
 $('#pf').onchange=async e=>{const f=e.target.files[0];if(!f)return;$('#res').innerHTML='<div class="mu">Gemini يحلل الصورة...</div>';
  try{const a=await analyzePhoto(f);base=null;$('#gr').hidden=true;$('#res').innerHTML='<div class="mu">تقدير تقريبي — عدّله لو تبي.</div>';$('#n').value=a.name||'';$('#k').value=Math.round(a.kcal||0);$('#p').value=Math.round(a.p||0);$('#c').value=Math.round(a.c||0);$('#f').value=Math.round(a.f||0)}catch(er){$('#res').innerHTML='<div class="mu">⚠️ '+esc(er.message)+'</div>'}};
};

// ---------- المراجعة: وزن + تحليل Gemini ----------
function weightCard(){
 const ds=Object.keys(DB.weight).sort().slice(-30),v=ds.map(d=>DB.weight[d]);
 let svg='';if(v.length>1){const mn=Math.min(...v)-.5,mx=Math.max(...v)+.5,pts=v.map((x,i)=>`${10+i*(280/(v.length-1))},${70-(x-mn)/(mx-mn)*60}`).join(' ');svg=`<svg viewBox="0 0 300 80" style="width:100%;margin-top:8px"><polyline points="${pts}" fill="none" stroke="#22c880" stroke-width="3" stroke-linejoin="round"/></svg><div class="row mu"><span>${v[v.length-1]} كجم الحين</span><span>${(v[v.length-1]-v[0]>0?'+':'')+(v[v.length-1]-v[0]).toFixed(1)} كجم</span></div>`}
 return `<div class="card"><div class="row"><b>⚖️ وزن الجسم</b><span><input id="wv" type="number" inputmode="decimal" step="0.1" placeholder="كجم" style="width:90px;margin:0" value="${DB.weight[date]||''}"> <button class="p" id="ws">حفظ</button></span></div><div class="mu" style="margin-top:4px">لتاريخ ${fmt(date)}</div>${svg}</div>`}
const _vReview=vReview;
vReview=function(){_vReview();
 const cards=document.querySelectorAll('#view .card'),last=cards[cards.length-1];
 last.insertAdjacentHTML('beforebegin',weightCard());
 $('#ws').onclick=()=>{const x=+$('#wv').value;if(x>0)DB.weight[date]=x;else delete DB.weight[date];save();render()};
 last.innerHTML=`<div class="row"><b>✨ تحليل Gemini للأسبوع</b><button class="p" id="an">حلّل</button></div><div id="ao" style="margin-top:8px;line-height:1.7"></div>`;
 const key='ai-'+weekStart(date);if(DB.chat&&DB.aiRev&&DB.aiRev[key])$('#ao').innerHTML=esc(DB.aiRev[key]).replace(/\n/g,'<br>');
 $('#an').onclick=async()=>{$('#ao').textContent='جاري التحليل...';
  try{const ws=weekStart(date),A=weekStats(ws),B=weekStats(addD(ws,-7));const sm=s=>`أيام مسجلة ${s.days}، متوسط سعرات ${nf(s.kcal)}، بروتين ${nf(s.p)}غ، كارب ${nf(s.c)}غ، دهون ${nf(s.f)}غ، أيام تمرين ${s.sess}، جلسات ${s.sets}، حجم ${nf(s.vol)} كجم`;
   const t=await gem([{role:'user',parts:[{text:`أسبوع ${ws} (هذا): ${sm(A)}\nالأسبوع السابق: ${sm(B)}\n\n${ctxText()}\n\nاكتب مراجعة أسبوعية بالعربي: ملخص، مقارنة بالأسبوع السابق، نقاط القوة، نقاط تحتاج تحسين، و3 توصيات عملية للأسبوع الجاي. باختصار.`}]}]);
   (DB.aiRev=DB.aiRev||{})[key]=t;save();$('#ao').innerHTML=esc(t).replace(/\n/g,'<br>')}catch(e){$('#ao').textContent='⚠️ '+e.message}};
};

// ---------- الإعدادات: مفتاح Gemini ----------
const _vSet=vSet;
vSet=function(){_vSet();
 $('#view').insertAdjacentHTML('beforeend',`<div class="card"><b>✨ مفتاح Gemini</b><div class="mu" style="margin:6px 0">احصل عليه مجاناً من aistudio.google.com ← Get API key. يُحفظ في جوالك فقط.</div><input id="gk2" type="password" placeholder="الصق المفتاح هنا" value="${esc(DB.gem.key)}" dir="ltr"><input id="gmod" value="${esc(DB.gem.model)}" dir="ltr"><div class="mu">اسم الموديل (اتركه كما هو)</div><button class="p" id="gsv" style="margin-top:8px">حفظ</button></div>`);
 $('#gsv').onclick=()=>{DB.gem.key=$('#gk2').value.trim();DB.gem.model=$('#gmod').value.trim()||'gemini-3.5-flash-lite';save();alert('تم الحفظ')};
};

// رابط إعداد سريع: ...index.html#k=المفتاح  (الجزء بعد # ما يُرسل لأي سيرفر، ويُمسح فور الحفظ)
(function(){const m=location.hash.match(/[#&]k=([^&]+)/);if(m){DB.gem.key=decodeURIComponent(m[1]).trim();save();history.replaceState(null,'',location.pathname+location.search);setTimeout(()=>alert('تم حفظ مفتاح Gemini ✓'),300)}})();


// ---------- أطعمة عربية إضافية ----------
FOODS.push(['حليب بروتين Protein milk 250ml',160,25,9,3],['حليب كامل الدسم Whole milk 250ml',150,8,12,8],['حليب قليل الدسم Low-fat milk 250ml',110,8,12,2.5],['لبن Laban 250ml',110,8,10,4],['زبادي Yogurt 150g',90,6,10,3],['خبز عربي Arabic bread (1)',165,5,33,1],['خبز صامولي Samoli',150,5,28,2],['رز أبيض مطبوخ Cooked white rice 1 cup',205,4,45,0.4],['كبسة دجاج Chicken kabsa 1 plate',650,35,80,20],['مندي لحم Lamb mandi 1 plate',800,40,85,33],['فلافل Falafel (4)',220,9,24,11],['حمص Hummus 100g',170,8,14,10],['فول مدمس Foul 1 cup',230,13,34,4],['تمر Dates (5)',330,2,90,0.3],['قهوة عربية Arabic coffee',10,0,2,0],['لاتيه Latte medium',190,10,19,7],['بروتين بار Protein bar',210,20,22,7],['عصير برتقال Orange juice 250ml',110,2,26,0.5],['شاورما دجاج Chicken shawarma',520,30,45,24],['برجر Beef burger',550,28,40,28],['بيتزا Pizza slice',285,12,36,10],['بطاطس مقلية Fries medium',380,4,48,19],['جبنة شيدر Cheddar slice',70,4,0.5,6],['تونة Tuna can',120,26,0,1],['سلمون Salmon 100g',208,20,0,13],['بطاطا حلوة Sweet potato 100g',86,1.6,20,0.1],['موز Banana',105,1,27,0.4],['كوداو لفينو Levino (Kudu)',450,20,50,18]);

// بحث احتياطي عند عدم وجود نتائج: أونلاين أو تقدير Gemini
const _addFood2=addFood;
addFood=function(){_addFood2();
 const q=$('#q');let t=null;
 q.addEventListener('input',()=>{clearTimeout(t);t=setTimeout(()=>{
  const v=q.value.trim();if(!v||document.querySelector('#res .item'))return;
  $('#res').innerHTML='<div class="mu">ما لقيته في القائمة.</div><button id="gq" style="margin-top:6px">✨ قدّر لي بـ Gemini</button>';
  $('#gq').onclick=async()=>{$('#res').innerHTML='<div class="mu">Gemini يقدّر...</div>';
   try{const r=await gem([{role:'user',parts:[{text:'قدّر القيم الغذائية للحصة المعتادة من: '+v+'. أعد JSON فقط: {"name":"الاسم مع الحصة","kcal":رقم,"p":رقم,"c":رقم,"f":رقم}'}]}],'أنت خبير تغذية. JSON فقط.',true);
    const a=JSON.parse(r.replace(/```json|```/g,'').trim());base=null;if($('#gr'))$('#gr').hidden=true;
    $('#res').innerHTML='<div class="mu">تقدير تقريبي — عدّله لو تبي.</div>';$('#n').value=a.name||v;$('#k').value=Math.round(a.kcal||0);$('#p').value=Math.round(a.p||0);$('#c').value=Math.round(a.c||0);$('#f').value=Math.round(a.f||0)}catch(e){$('#res').innerHTML='<div class="mu">⚠️ '+esc(e.message)+'</div>'}}
 },700)});
};
