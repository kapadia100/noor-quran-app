// v106: the "Download for offline" screen (More).
import * as OA from './offline-audio.js';
import * as PK from './pickers.js';
import * as I from './icons.js';

export function offlinePage(C){
 const ur=C.S.ui==='ur',tt=(en,u)=>ur?u:en;
 C.setTitle(tt('Download for offline','آف لائن کے لیے ڈاؤن لوڈ'));
 const app=C.app();
 let reciter=C.S.reciter||'ar.alafasy',stop=null,names=[];
 const all=Array.from({length:114},(_,i)=>i+1);
 app.innerHTML=`<section class="card" id="dlPage">
  <p class="muted">${tt('Save recitation on this phone to listen with no internet. Audio you play is also saved automatically.','بغیر انٹرنیٹ سننے کے لیے تلاوت اس فون میں محفوظ کریں۔ جو آڈیو آپ چلاتے ہیں وہ بھی خود محفوظ ہو جاتی ہے۔')}</p>
  <label class="dl-l">${tt('Reciter','قاری')} <select id="dlRec"></select></label>
  <div class="dl-usage" id="dlUsage">…</div>
  <div class="bar dl-actions"><button class="btn" id="dlAll">${tt('Download all 114 surahs','تمام 114 سورتیں ڈاؤن لوڈ کریں')}</button><button class="btn ghost" id="dlStop" hidden>${tt('Stop','روکیں')}</button><button class="btn ghost" id="dlDelR">${I.icon('trash')} ${tt('Delete this reciter','اس قاری کو حذف کریں')}</button></div>
  <div class="dl-prog" id="dlProg" hidden><div class="dl-bar"><i id="dlFill"></i></div><small id="dlTxt" role="status" aria-live="polite"></small></div>
  <p class="muted" id="dlMsg" role="status"></p>
  <ul class="list dl-list" id="dlList"></ul></section>`;
 const $=s=>app.querySelector(s);
 const msg=t=>{$('#dlMsg').textContent=t};
 async function paintUsage(){
  const u=await OA.usage();
  $('#dlUsage').textContent=tt('Saved audio: ','محفوظ آڈیو: ')+OA.fmtSize(u.bytes)+(u.quota?tt(' · free space about ',' · خالی جگہ تقریباً ')+OA.fmtSize(Math.max(0,u.quota-u.used)):'')}
 async function paintList(){
  const saved=new Set(OA.savedSurahs(reciter));
  $('#dlList').innerHTML=all.map(s=>{const n=names[s-1];const on=saved.has(s);
   return `<li class="dl-row" data-s="${s}"><span class="dl-n">${s}</span><span class="mt"><b>${n?n.englishName:''}</b><small>${n?n.name:''}</small></span>
    <span class="dl-st ${on?'on':''}">${on?tt('Saved','محفوظ'):''}</span>
    ${on?`<button class="btn ghost dl-del" data-s="${s}" aria-label="${tt('Delete','حذف کریں')}">${I.icon('trash')}</button>`:`<button class="btn ghost dl-one" data-s="${s}">${tt('Download','ڈاؤن لوڈ')}</button>`}</li>`}).join('');
  app.querySelectorAll('.dl-one').forEach(b=>b.onclick=()=>run([+b.dataset.s]));
  app.querySelectorAll('.dl-del').forEach(b=>b.onclick=async()=>{await OA.deleteSurah(reciter,+b.dataset.s);await paintList();await paintUsage()})}
 async function run(list){
  if(stop)return;
  const todo=list.filter(s=>!OA.savedSurahs(reciter).includes(s));
  if(!todo.length){msg(tt('Already saved.','پہلے سے محفوظ ہے۔'));return}
  if(todo.length>5){const est=OA.estimate(reciter,todo);
   if(!confirm(tt('This will download about '+OA.fmtSize(est)+' ('+todo.length+' surahs). Continue?',todo.length+' سورتیں، تقریباً '+OA.fmtSize(est)+' ڈاؤن لوڈ ہوں گی۔ جاری رکھیں؟')))return}
  if(navigator.onLine===false){msg(tt('You are offline. Connect to the internet to download.','آپ آف لائن ہیں۔ ڈاؤن لوڈ کے لیے انٹرنیٹ سے جڑیں۔'));return}
  await OA.persist();
  stop=new AbortController();$('#dlStop').hidden=false;$('#dlAll').disabled=true;$('#dlProg').hidden=false;msg('');
  let done=0,failed=0;
  const show=()=>{$('#dlFill').style.width=Math.round(done/todo.length*100)+'%';$('#dlTxt').textContent=done+' / '+todo.length};show();
  for(const s of todo){
   if(stop.signal.aborted)break;
   try{await OA.downloadSurah(reciter,s,{signal:stop.signal})}catch(e){if(e&&e.name==='AbortError')break;failed++}
   done++;show()}
  const aborted=stop.signal.aborted;stop=null;$('#dlStop').hidden=true;$('#dlAll').disabled=false;
  msg(aborted?tt('Stopped. What was saved stays on the phone.','روک دیا گیا۔ جو محفوظ ہوا وہ فون میں رہے گا۔'):failed?tt(failed+' surah(s) could not be downloaded. Try again later.',failed+' سورتیں ڈاؤن لوڈ نہیں ہو سکیں۔ بعد میں دوبارہ کوشش کریں۔'):tt('Download complete.','ڈاؤن لوڈ مکمل۔'));
  await paintList();await paintUsage()}
 $('#dlStop').onclick=()=>stop?.abort();
 $('#dlAll').onclick=()=>run(all);
 $('#dlDelR').onclick=async()=>{if(!confirm(tt('Delete all saved audio of this reciter?','اس قاری کی تمام محفوظ آڈیو حذف کریں؟')))return;await OA.deleteReciter(reciter);await paintList();await paintUsage()};
 $('#dlRec').onchange=e=>{reciter=e.target.value;paintList()};
 (async()=>{
  names=await C.j(import.meta.env.BASE_URL+'offline/surahs.json').catch(()=>[]);
  await paintUsage(); // v106: show saved size at once, without waiting for the reciter list (which needs the network)
  const fill=list=>{const opts=PK.reciters(list.length?list:[{identifier:reciter,language:'ar',englishName:reciter}],reciter);
   $('#dlRec').innerHTML=opts.map(e=>`<option value="${e.identifier}" ${e.identifier===reciter?'selected':''}>${PK.reciterLabel?PK.reciterLabel(e,C.S.ui):(e.englishName||e.identifier)}</option>`).join('')};
  fill([]);await paintList(); // v106: the list shows at once, even when offline and the reciter list is not saved
  let list=[];try{list=await C.j('https://api.alquran.cloud/v1/edition?format=audio&type=versebyverse')}catch{/* ignore */}
  if(list.length)fill(list);
  await paintUsage()})()}
