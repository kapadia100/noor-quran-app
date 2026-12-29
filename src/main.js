import './tts-guard.js';
import './safe-storage.js';
import {startDuoLayout} from './duo-layout.js';
import './bg-audio.js';import './fonts.css';import './style.css';import './sakina.css';
import{langName,edLang,orderLangs,langRank}from './hadith-lang.js';
import*as HL from './hadith-listen.js';
import*as MP from './miniplayer.js';import*as SP from './speed.js';
import*as HA from './hadith-audio.js';
import*as PK from './pickers.js';
import * as N from './notify.js';
import * as PR from './prayer.js';
import * as QB from './qibla.js';
import * as VC from './voice-core.js';
import {hifzNext,surahMatch,JUZ,JUZN,ayahText,parseRef,validSurah,validJuz,juzRanges,nextPos,clampAdj,highlight,AYAH_COUNTS,TRANS_AUDIO,AUDIO_MODES,ayahClips,nextRamadan} from './lib.js';
const API='https://api.alquran.cloud/v1', HAD='https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1';
const $=s=>document.querySelector(s);let app=$('#app');
const LS={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set:(k,v)=>localStorage.setItem(k,JSON.stringify(v))};
const S=Object.assign({trans:'en.sahih',reciter:'ar.alafasy',tafsir:'ar.muyassar',ui:'en',dark:true,hlang:'eng',size:30,continuous:true,autoNext:true,surahAudio:false,amode:'ar',talang:'ur'},LS.get('settings',{}));delete S.hifzHide;queueMicrotask(()=>{try{syncTal()}catch{/* boot */}});
const save=()=>LS.set('settings',S);if(!S.flowV){S.surahAudio=true;S.flowV=1;save()}
const T={en:{home:'Home',ibadat:'Ibadat',duas:'Duas',more:'More',quran:'Quran',hadith:'Hadith',search:'Search',bookmarks:'Bookmarks',prayer:'Prayer',qibla:'Qibla',settings:'Settings',filter:'Search surah…',ayahs:'ayahs',translation:'Translation',tlang:'Translation language',translator:'Translator',reciter:'Reciter',tafsir:'Tafsir',lastRead:'Continue reading',none:'Nothing yet',play:'Play surah',lang:'Hadith language',size:'Arabic font size',q:'Search the Quran…',edition:'Search in',loading:'Loading…',err:'Could not load. Check your connection.',results:'results',books:'Books',uiLang:'App language',dark:'Dark mode',offlineTr:'Offline: showing the built-in English translation. Connect to load the selected translation.',cont:'Continuous play (auto-advance ayahs)',autoNext:'Continue into next surah',surahAudio:'Continuous surah (one recording, no stop between ayahs)'},
 ur:{home:'ہوم',ibadat:'عبادات',duas:'دعائیں',more:'مزید',quran:'قرآن',hadith:'حدیث',search:'تلاش',bookmarks:'نشانیاں',prayer:'نماز',qibla:'قبلہ',settings:'ترتیبات',filter:'سورت تلاش کریں…',ayahs:'آیات',translation:'ترجمہ',tlang:'ترجمے کی زبان',translator:'مترجم',reciter:'قاری',tafsir:'تفسیر',lastRead:'پڑھنا جاری رکھیں',none:'ابھی کچھ نہیں',play:'سورت سنیں',lang:'حدیث کی زبان',size:'عربی فونٹ سائز',q:'قرآن میں تلاش کریں…',edition:'تلاش بذریعہ',loading:'لوڈ ہو رہا ہے…',err:'لوڈ نہیں ہو سکا۔',results:'نتائج',books:'کتب',uiLang:'ایپ کی زبان',dark:'ڈارک موڈ',offlineTr:'آف لائن: بلٹ اِن انگریزی ترجمہ دکھایا جا رہا ہے۔',cont:'مسلسل تلاوت',autoNext:'اگلی سورت جاری رکھیں',surahAudio:'مسلسل سورت (ایک ریکارڈنگ، آیتوں کے درمیان رُکنا نہیں)'}};
const t=k=>T[S.ui][k]||k;
import {esc} from './lib.js';
import {dateKey,msToMidnight,gregText} from './dates.js';
import * as TJ from './tj-rules.js';
import * as F from './features.js';
import {icon} from './icons.js';
import * as GC from './analytics.js';
import {weakLoad,weakSave,weakAll,dueItems} from './coach.js';
const I_=icon;
document.querySelectorAll('[data-i]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.i)));
import * as L2 from './lib.js';
import * as PH from './play-hl.js';
import {kick as glide} from './glide.js';
import * as FW from './follow.js';
import * as PL from './places.js';
import {startAutoLocation} from './geo-auto.js';
import * as OA from './offline-audio.js';
import {busyForLiveUpdate,patchLocationUI} from './prayer-live.js';
import * as NET from './net.js';
import {chapterId,parseTimings,verse,ayahIndex,segsByAyah,mp3qOf,mp3qUrl,parseMp3q,tidy} from './flow.js';
import * as SN from './stitch-net.js';
const mem={};
async function j(url){if(mem[url])return mem[url];const r=await fetch(url);if(!r.ok)throw new Error(r.status);const d=await r.json();return mem[url]=d.data??d}
const surahs=()=>j(import.meta.env.BASE_URL+'offline/surahs.json').catch(()=>j(API+'/surah'));
// Edition lists: live API, fall back to the offline-bundled editions so screens still work with no network.
async function editions(type){try{const l=await j(`${API}/edition?type=${type}`);if(type!=='translation')return l;const tx=l.filter(e=>!e.format||e.format==='text');const k=PK.keepTranslation(tx,S.trans);if(tx.length&&k!==S.trans){S.trans=k;save()}return tx}catch{if(type==='translation'){const l=await j(import.meta.env.BASE_URL+'offline/translations.json');return l.filter(e=>['en.sahih','ur.jalandhry','ur.kanzuliman'].includes(e.identifier))}return []}}
async function audioEds(){try{const l=await j(API+'/edition?format=audio&type=versebyverse');const c=PK.canonReciter(l,S.reciter);if(c!==S.reciter){S.reciter=c;save()}return l}catch{return [{identifier:S.reciter,language:'ar',englishName:S.reciterName||S.reciter}]}}
const loading=()=>app.innerHTML=`<p class="muted c">${t('loading')}</p>`;
function applyUI(){document.documentElement.dataset.theme=S.dark?'dark':'light';{const m=document.querySelector('meta[name=theme-color]');if(m)m.content=S.dark?'#1B2118':'#F6F0E2'}document.documentElement.lang=S.ui;document.documentElement.dir=S.ui==='ur'?'rtl':'ltr';
 document.querySelectorAll('[data-t]').forEach(e=>e.textContent=t(e.dataset.t));$('#lang').textContent=S.ui==='en'?'اردو':'EN';document.documentElement.style.setProperty('--ar',S.size+'px');NET.refreshLabel()}
const offSearch=()=>S.ui==='ur'?'تلاش کے لیے انٹرنیٹ چاہیے۔ قرآن، نماز کے اوقات اور محفوظ پڑھائی آف لائن چلتی رہتی ہے۔':'Search needs the internet. The Quran, prayer times and your saved reading keep working offline.';
const offSaved=()=>S.ui==='ur'?'\u06cc\u06c1 \u062a\u0644\u0627\u0648\u062a \u0627\u0633 \u0641\u0648\u0646 \u0645\u06cc\u06ba \u0645\u062d\u0641\u0648\u0638 \u0646\u06c1\u06cc\u06ba\u06d4 \u0627\u0646\u0679\u0631\u0646\u06cc\u0679 \u067e\u0631 \u0627\u0633\u06d2 \u0688\u0627\u0624\u0646 \u0644\u0648\u0688 \u06a9\u0631\u06cc\u06ba (\u0645\u0632\u06cc\u062f)\u06d4':'This recitation is not saved on this phone. Download it while online (More \u2192 Download for offline).';
const offAudio=()=>S.ui==='ur'?'تلاوت کی آواز کے لیے انٹرنیٹ چاہیے۔ پڑھنا بغیر آواز جاری رہتا ہے۔':'Recitation audio needs the internet. You can keep reading without it.';
const offHadith=()=>S.ui==='ur'?'حدیث کی آواز اور حدیث کے متن کے لیے انٹرنیٹ چاہیے۔ جو صفحات پہلے کھل چکے ہوں وہ محفوظ رہتے ہیں۔':'Hadith audio and hadith text need the internet. Pages you already opened stay on this phone.';
const thIc=()=>{$('#theme').innerHTML=icon(S.dark?'sun':'moon')};$('#theme').onclick=()=>{S.dark=!S.dark;save();applyUI();thIc()};thIc();
$('#lang').onclick=()=>{S.ui=S.ui==='en'?'ur':'en';save();applyUI();route()};
$('#back').onclick=()=>history.back();
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{window.__navTop=true;toTop();if(location.hash===b.dataset.r||(!location.hash.replace(/^#\/?/,'')&&b.dataset.r==='#/'))route();else location.hash=b.dataset.r});
// t167u: tab switches always start at the top (scroller is main#app; window too for safety)
function toTop(){const a=document.getElementById('app');if(a)a.scrollTop=0;window.scrollTo(0,0)}let PREV_SEC=null;
$('#sheetClose').onclick=()=>$('#sheet').hidden=true;
$('#sheet').onclick=e=>{if(e.target.id==='sheet')$('#sheet').hidden=true};
const setTitle=s=>$('#title').textContent=s;
const TAFSIR={'ar.muyassar':['Tafsir al-Muyassar','تفسير الميسر'],'ar.jalalayn':['Tafsir al-Jalalayn','تفسير الجلالين'],'ar.qurtubi':['Tafsir al-Qurtubi','تفسير القرطبي'],'ar.miqbas':['Tanwir al-Miqbas','تنوير المقباس من تفسير ابن عباس'],'ar.waseet':['Tafsir al-Waseet','التفسير الوسيط'],'ar.baghawi':['Tafsir al-Baghawi','تفسير البغوي']};
const tafLabel=e=>{const k=TAFSIR[e.identifier];return k?(S.ui==='ur'?`${k[1]} — ${k[0]}`:`${k[0]} — ${k[1]}`):PK.translatorLabel(e,S.ui)};
const opt=(list,sel,order=true)=>(order?orderLangs(list,e=>e.language,e=>e.englishName||e.identifier):list).map(e=>`<option value="${e.identifier}" ${e.identifier===sel?'selected':''}>${TAFSIR[e.identifier]?esc(tafLabel(e)):`${esc(langName(e.language,S.ui,true))} · ${esc(PK.translatorLabel(e,S.ui))}`}</option>`).join('');

// ---------- Surah list ----------
async function home(tab){setTitle(t('quran'));loading();const root=app;const list=await surahs();if(app!==root)return;const lr=LS.get('lastRead');
 const nx=PR.next();app.innerHTML=`${dateCard(nx)}<div class="tabs"><a href="#/quran" class="${tab?'':'on'}">Surah</a><a href="#/mushaf">${I_('mushaf')} Mushaf</a><a href="#/juz" class="${tab?'on':''}">Juz / Para</a><a href="#/bookmarks">${I_('bookmarks')} ${t('bookmarks')}</a></div>${tab?juzList():''}`;tick();if(tab)return;
 app.insertAdjacentHTML('beforeend',`${lr?`<a class="card hl" href="#/surah/${lr.s}/${lr.a}">▶ ${t('lastRead')}: ${esc(lr.name)} ${lr.s}:${lr.a}</a>`:''}
 <input id="f" class="inp" aria-label="${t('filter')}" placeholder="${t('filter')}"><ul class="list" id="sl"></ul>`);
 const draw=q=>{q=q.toLowerCase();$('#sl').innerHTML=list.filter(s=>surahMatch(s,q)).map(s=>`<li><a href="#/surah/${s.number}"><b class="num">${s.number}</b><span><b>${esc(s.englishName)}</b><small>${esc(s.englishNameTranslation)} · ${s.numberOfAyahs} ${t('ayahs')} · ${s.revelationType}</small></span><span class="ar sm">${esc(s.name)}</span></a></li>`).join('')};
 draw('');$('#f').oninput=e=>draw(e.target.value)}


// ---------- Recite & Learn (live tutor) entry page ----------
async function tutorPage(){const ur=S.ui==='ur';setTitle(ur?'تلاوت اور سیکھیں':'Recite & Learn');loading();const list=await surahs();const lr=LS.get('lastRead');
 app.innerHTML=`<div class="tutor-card" style="cursor:default"><span class="ti">${I_('tutor')}</span><div><b>${ur?'تلاوت اور سیکھیں':'Recite & Learn'}</b><small>${ur?'سورت منتخب کریں، مائیک دبائیں اور پڑھیں۔ ہر لفظ بولتے ہی سبز ہو جاتا ہے؛ غلطی ہو تو درست لفظ سنیں اور آگے بڑھیں۔':'Pick a surah, tap the mic and recite. Each word lights up the moment you say it; if one is wrong or missed, hear the right one and carry on.'}</small></div></div>
 ${weakAll(weakLoad()).length?`<a class="card hl" href="#/recite/review">★ ${ur?'کمزور الفاظ کی دہرائی':'Review weak words'} (${weakAll(weakLoad()).length})</a>`:''}
 ${lr?`<a class="card hl" href="#/recite/${lr.s}/${lr.a}">▶ ${ur?'جاری رکھیں':'Continue'}: ${esc(lr.name)} ${lr.s}:${lr.a}</a>`:''}
 <input id="f" class="inp" aria-label="${t('filter')}" placeholder="${t('filter')}"><ul class="list" id="sl"></ul>`;
 const draw=q=>{q=q.toLowerCase();$('#sl').innerHTML=list.filter(s=>surahMatch(s,q)).map(s=>`<li><a href="#/recite/${s.number}"><b class="num">${s.number}</b><span><b>${esc(s.englishName)}</b><small>${esc(s.englishNameTranslation)} · ${s.numberOfAyahs} ${t('ayahs')}</small></span><span class="ar sm">${esc(s.name)}</span></a></li>`).join('')};draw('');$('#f').oninput=e=>draw(e.target.value)}

/** Start the weak-word practice drill directly (used by the More tab). */
async function weakDrill(){const W=weakLoad(),all=weakAll(W),due=dueItems(W);if(!all.length)return;try{const R=await import('./recite.js');RC=R;R.review((due.length?due:all).slice(0,20),{ayahUrl:(a,sn)=>arUrls(sn).then(u=>u[a-1]).catch(()=>null),event:()=>GC.event('feature-recite'),gc:GC.event})}catch{toast(t('err'))}}
async function weakPage(){const ur=S.ui==='ur';setTitle(ur?'کمزور الفاظ':'Weak words');const W=weakLoad(),all=weakAll(W),due=dueItems(W),now=Date.now();
 const when=e=>{const d=(e.due||0)-now;return d<=0?(ur?'اب':'due now'):d<864e5?(ur?'آج':'today'):(ur?`${Math.ceil(d/864e5)} دن`:`in ${Math.ceil(d/864e5)}d`)};
 app.innerHTML=`<div class="tutor-card" style="cursor:default"><span class="ti">${I_('tutor')}</span><div><b>${ur?'کمزور الفاظ':'Weak words'}</b><small>${ur?'جن الفاظ میں غلطی ہوئی، انہیں وقفے وقفے سے دہرائیں۔':'Words you missed come back at spaced intervals until you have them.'}</small></div></div>
 ${all.length?`<button class="btn" id="wRev" style="width:100%;margin:8px 0">▶ ${due.length?(ur?`دہرائی شروع کریں (${due.length})`:`Start review (${due.length} due)`):(ur?'سب کی مشق کریں':'Practice all')}</button>
 <ul class="list" id="wl">${all.map(e=>`<li class="row"><a style="flex:1;display:flex;gap:10px;align-items:center;min-width:0" href="#/recite/${e.sn}/${e.a}"><b class="num">${e.sn}:${e.a}</b><span><b class="ar sm" dir="rtl">${esc(e.t)}</b><small>${esc(e.m||e.tr||'')} · ${ur?'غلطیاں':'misses'} ${e.miss||1} · ${when(e)}</small></span></a><button class="wx" data-k="${esc(e.key)}" aria-label="${ur?'ہٹائیں':'Remove'}">✕</button></li>`).join('')}</ul>`:`<p class="muted" style="text-align:center;margin:24px 0">${ur?'ابھی کوئی کمزور لفظ نہیں۔ تلاوت کریں — جو لفظ غلط ہوں گے یہاں آئیں گے۔':'No weak words yet. Recite — any word you miss will show up here.'}</p>`}`;
 app.querySelectorAll('.wx').forEach(b=>b.onclick=e=>{e.preventDefault();const W2=weakLoad();delete W2[b.dataset.k];weakSave(W2);weakPage()});
 const rv=$('#wRev');if(rv)rv.onclick=async()=>{rv.disabled=true;try{const R=await import('./recite.js');RC=R;R.review((due.length?due:all).slice(0,20),{ayahUrl:(a,sn)=>arUrls(sn).then(u=>u[a-1]).catch(()=>null),event:()=>GC.event('feature-recite'),gc:GC.event})}catch{toast(t('err'))}finally{rv.disabled=false}}}

// ---------- verified text corrections (Tanzil 1.1 / quran.com agree) ----------
function juzList(){return `<ul class="list">${JUZ.map((r,i)=>`<li><a href="#/juz/${i+1}"><b class="num">${i+1}</b><span><b>Juz ${i+1} · ${JUZN[i]}</b><small>Starts ${r[0]}:${r[1]}${JUZ[i+1]?` · ends before ${JUZ[i+1][0]}:${JUZ[i+1][1]}`:' · ends 114:6'}</small></span><span class="ar">پارہ ${(i+1).toLocaleString('ar-EG')}</span></a></li>`).join('')}</ul>`}
async function juzReader(n){if(!validJuz(n)){location.hash='#/juz';return}loading();setTitle('Juz '+n);const [AR,list,tj]=await Promise.all([arabic(juzRanges(n).map(r=>r[0])),surahs(),transJuz(n)]);
 const rs=juzRanges(n),total=rs.reduce((x,[,f,t])=>x+t-f+1,0),rtl=tj.edition.direction==='rtl',isUr=tj.edition.language==='ur';
 app.innerHTML=`<div class="head"><div class="ar big">الجزء ${n.toLocaleString('ar-EG')}</div><small>Juz ${n} · ${JUZN[n-1]} · ${total} ${t('ayahs')}</small></div>${tj.fallback?`<p class="card muted">${t('offlineTr')}</p>`:''}`+rs.map(([sn,f,to],k)=>{const m=list[sn-1];let h=`<a class="card hl" href="#/surah/${sn}/${f}"><b>${sn}. ${esc(m.englishName)}</b> <span class="ar">${esc(m.name)}</span></a>${f===1&&sn!==1&&sn!==9?'<div class="ar bism c">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>':''}`;
 for(let a=f;a<=to;a++)h+=`<article class="ayah"><div class="tools"><a class="badge" href="#/surah/${sn}/${a}">${sn}:${a}</a></div><p class="ar" dir="rtl" lang="ar">${esc(ayahText(sn,a,AR[sn-1][a-1]))} <span class="end">﴿${a.toLocaleString('ar-EG')}﴾</span></p><p class="tr ${isUr?'ur':''}" dir="${rtl?'rtl':'ltr'}">${esc(tj.parts[k].texts[a-1]??'')}</p></article>`;return h}).join('')+
 `<div class="pager">${n>1?`<a class="btn" href="#/juz/${n-1}">‹ Juz ${n-1}</a>`:'<span></span>'}${n<30?`<a class="btn" href="#/juz/${n+1}">Juz ${n+1} ›</a>`:''}</div>`;document.getElementById('app').scrollTo(0,0)}

// ---------- Dates, prayer times, qibla ----------
const pn=k=>PR.PNAME[k][S.ui==='ur'?1:0];
function dateCard(nx){return `<div class="card datecard"><div><b class="hij" data-hij>${PR.hijri(new Date(),S.ui)}</b><small data-greg>${PR.greg(new Date(),S.ui)}</small></div>${nx?`<a href="#/prayer" class="nextp"><small>${S.ui==='ur'?'اگلی نماز':'Next prayer'}</small><b>${pn(nx.key)} ${PR.fmt12(nx.time)}</b><span class="cd" data-at="${+nx.time}"></span></a>`:''}</div>`}
let tickT;function tick(){clearInterval(tickT);const f=()=>{const els=document.querySelectorAll('.cd');if(!els.length)return clearInterval(tickT);document.querySelectorAll('.pc-bar,.ph-bar').forEach(b=>{const f=+b.dataset.from,a=+b.dataset.at,w=Math.max(0,Math.min(100,100*(Date.now()-f)/(a-f)));b.firstElementChild.style.setProperty('--w',w.toFixed(1)+'%')});els.forEach(e=>{let ms=+e.dataset.at-Date.now();if(ms<0){route();return}const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4),sec=Math.floor(ms%6e4/1e3);e.textContent=`${h}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`})};f();tickT=setInterval(f,1000)}
// t169u: redesigned Prayer Times — hero (next prayer, countdown, dates, day bar), auto-GPS place row, aligned grid list, collapsible settings, week/month timetable
const PIC={fajr:'<path d="M3 17h18M6 17a6 6 0 0 1 12 0"/><path d="M12 5v3M5.6 9.6l1.6 1.6M18.4 9.6l-1.6 1.6"/><path d="M8 20.5h8"/>',sunrise:'<path d="M3 18h18M7 18a5 5 0 0 1 10 0"/><path d="M12 3v5M9.5 5.5 12 3l2.5 2.5"/>',dhuhr:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>',asr:'<circle cx="10" cy="11" r="3.6"/><path d="M10 3.5v1.8M3 11h1.8M5 6l1.3 1.3M15 6l-1.3 1.3"/><path d="M13 19.5c0-2.2 1.9-3.8 4-3.8s4 1.6 4 3.8"/>',maghrib:'<path d="M3 16h18M7 16a5 5 0 0 1 10 0"/><path d="M12 8v4M9.5 10 12 12.5 14.5 10"/><path d="M6 19.5h12"/>',isha:'<path d="M19 14.5A7.5 7.5 0 1 1 9.5 5a6 6 0 0 0 9.5 9.5z"/><path d="M17 4.5l.6 1.3 1.4.2-1 1 .2 1.4-1.2-.7-1.2.7.2-1.4-1-1 1.4-.2z"/>'};
const picon=k=>`<svg class="ph-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PIC[k]}</svg>`;
let phView='today';
function placeSub(){const P=PR.P,ur=S.ui==='ur',T=(e,u)=>ur?u:e;if(P.src==='gps'){const g=P.placeAt===`${P.lat},${P.lng}`&&P.placeLang===(S.ui||'en')?P.placeSub:'';return (g?g+' · ':'')+T('using your location','آپ کی لوکیشن سے')}return T('Chosen city','منتخب شہر')}
function placeName(){const P=PR.P;if(P.src==='gps'&&P.placeAt===`${P.lat},${P.lng}`&&P.place&&P.placeLang===(S.ui||'en'))return P.place;return PL.label()}
async function reverseGeo(){const P=PR.P,key=`${P.lat},${P.lng}`;if(P.src!=='gps'||(P.placeAt===key&&P.place&&P.placeLang===(S.ui||'en')))return false;
 try{const r=await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=14&lat=${P.lat}&lon=${P.lng}&accept-language=${S.ui==='ur'?'ur,en':'en'}`,{signal:AbortSignal.timeout?.(8000)});if(!r.ok)return false;const a=(await r.json()).address||{};
  const area=a.suburb||a.neighbourhood||a.quarter||a.city_district||a.district||a.village,city=a.city||a.town||a.municipality||a.county||a.state;const n=[area,city].filter((v,i,x)=>v&&x.indexOf(v)===i).join(', ');if(!n)return false;P.place=area||n;P.placeSub=[area?city:'',a.country].filter(Boolean).join(', ');P.placeAt=key;P.placeLang=S.ui||'en';PR.saveP();return true}catch{return false}}
function prayer(){const ur=S.ui==='ur',T=(e,u)=>ur?u:e;setTitle(T('Prayer Times','اوقاتِ نماز'));const P=PR.P,now=new Date(),pt=PR.times(),nx=PR.next(),hs=PR.headerState(pt,now,nx);
 P.adj=P.adj||{fajr:0,sunrise:0,dhuhr:0,asr:0,maghrib:0,isha:0};
 const FIVE=['fajr','dhuhr','asr','maghrib','isha'];const prev=(()=>{let f=null;for(const k of FIVE)if(pt[k]<=now)f=pt[k];if(!f){const y=PR.times(new Date(+now-864e5));f=y.isha}return f})();
 // t170u: current = most recent passed of the 6 (before Fajr → Isha); next = next upcoming of the 6 (after Isha → Fajr)
 const curK=(()=>{let c='isha';for(const k of PR.PRAYERS)if(pt[k]<=now)c=k;return c})(),nextK=PR.PRAYERS.find(k=>pt[k]>now)||'fajr';
 const mk={sunrise:[pt.sunrise,new Date(+pt.sunrise+PR.MAKROOH.afterSunrise*6e4)],dhuhr:[new Date(+pt.dhuhr-PR.MAKROOH.beforeDhuhr*6e4),pt.dhuhr],maghrib:[new Date(+pt.maghrib-PR.MAKROOH.beforeMaghrib*6e4),pt.maghrib]};
 const AR={fajr:'الفجر',sunrise:'الشروق',dhuhr:'الظهر',asr:'العصر',maghrib:'المغرب',isha:'العشاء'};
 const isMk=hs?.mode==='makrooh',heroAt=isMk?hs.until:nx?.time,heroFrom=isMk?hs.from:prev;
 const row=k=>{const info=k==='sunrise',past=pt[k]<=now&&k!==curK,m=mk[k],pill=k===curK?`<span class="ph-pill now">${T('Now','جاری')}</span>`:k===nextK?`<span class="ph-pill nxt">${info?T('Next','اگلا'):T('Next prayer','اگلی نماز')}</span>`:'';
  const note=k==='sunrise'?T('Avoid praying','نماز مکروہ'):k==='dhuhr'?T('Zawal — avoid praying','زوال — نماز مکروہ'):T('Avoid praying until sunset','غروب تک نماز مکروہ');
  const box=k===curK&&!info?(()=>{const i=PR.PRAYERS.indexOf(k),nk=k==='isha'?'fajr':PR.PRAYERS[i+1],end=k==='isha'?(pt.fajr>now?pt.fajr:PR.times(new Date(+now+864e5)).fajr):pt[nk];return `<div class="ph-x ph-curbox"><b>${T(`Pray ${pn(k)} now`,`ابھی ${pn(k)} پڑھ لیں`)}</b><small>${T('Ends in','ختم ہونے میں')} <bdi dir="ltr" class="cd" data-at="${+end}"></bdi> · ${k==='fajr'?T('at sunrise','طلوعِ آفتاب پر'):k==='isha'?T('at Fajr','فجر پر'):T(`when ${pn(nk)} starts`,`${pn(nk)} شروع ہونے پر`)} <bdi dir="ltr">${PR.fmt12(end)}</bdi></small></div>`})():'';
  return `<li class="ph-row${info?' info':''}${k===curK?' on cur':''}${k===nextK?' nextp':''}${past?' past':''}" data-k="${k}">${picon(k)}<span class="ph-n"><span class="ph-l1"><b>${pn(k)}</b>${pill}</span><small><span lang="${ur?'en':'ar'}">${ur?PR.PNAME[k][0]:AR[k]}</span></small></span><span class="t"><bdi dir="ltr">${PR.fmt12(pt[k])}</bdi></span>${info?'<span class="ph-c"></span>':`<label class="ph-c sw" title="${T('Alert','الرٹ')}"><input type="checkbox" data-al="${k}" ${P.alerts[k]?'checked':''} aria-label="${pn(k)} ${T('alert','الرٹ')}">${I_('bell')}</label>`}${m?`<em class="ph-x ph-mk">${note} <bdi dir="ltr">${PR.fmt12(m[0]).replace(/ [AP]M$/,'')}–${PR.fmt12(m[1])}</bdi></em>`:''}${box}</li>`};
 const adjRow=k=>`<div class="ph-adj"><span>${pn(k)}</span><button class="btn ghost" data-adj="${k}" data-d="-1" aria-label="${pn(k)} −1">−</button><b>${P.adj[k]>0?'+':''}${P.adj[k]||0}</b><button class="btn ghost" data-adj="${k}" data-d="1" aria-label="${pn(k)} +1">+</button></div>`;
 const tt=()=>{const n=phView==='week'?7:30,rows=[];for(let i=0;i<n;i++){const d=new Date(+now+i*864e5),t=PR.times(d);rows.push(`<tr class="${i?'':'on'}"><th>${gregText(d,ur?'ur':'en',{weekday:'short',day:true})}</th>${PR.PRAYERS.map(k=>`<td data-pt="${k}">${PR.fmt(t[k])}</td>`).join('')}</tr>`)}
  return `<div class="card ph-tt"><table><thead><tr><th></th>${PR.PRAYERS.map(k=>`<th>${pn(k)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`};
 app.innerHTML=`<section class="ph-hero${isMk?' mk':''}"><div class="ph-dates"><b class="hij" data-hij>${PR.hijri(now,S.ui)}</b><small data-greg>${PR.greg(now,S.ui)}</small></div>
 ${heroAt?`<small class="ph-lbl">${isMk?T('Makrooh time — avoid salah until','مکروہ وقت — نماز سے پرہیز، تک'):T(`${pn(nx.key)} starts in`,`${pn(nx.key)} شروع ہونے میں`)}</small>
 <div class="ph-next"><b>${isMk?`<bdi dir="ltr">${PR.fmt12(hs.until)}</bdi>`:pn(nx.key)}</b>${isMk?'':`<span dir="ltr">${PR.fmt12(nx.time)}</span>`}</div><div class="cd ph-cd" data-at="${+heroAt}"></div>
 ${hs?.mode==='current'?`<small class="ph-sub">${T('Fajr ends at sunrise','فجر کا وقت طلوعِ آفتاب پر ختم')} <bdi dir="ltr">${PR.fmt12(pt.sunrise)}</bdi></small>`:''}<div class="ph-bar" data-from="${+heroFrom}" data-at="${+heroAt}"><i style="--w:${Math.max(0,Math.min(100,100*(now-heroFrom)/(heroAt-heroFrom))).toFixed(1)}%"></i></div>`:''}</section>
${(()=>{const st=nState();if(LS.get('nAskDone',0)||!Object.values(P.alerts).some(Boolean)||(st!=='default'&&st!=='ios-tab'))return '';return `<div class="card ntf-ask" id="nAsk" role="region" aria-label="${T('Prayer notifications','نماز کی اطلاعات')}"><span class="ntf-ic">${I_('bell')}</span><div class="grow"><b>${T('Get a notification at each prayer time?','ہر نماز کے وقت اطلاع چاہیے؟')}</b><small>${st==='ios-tab'?IOS_TIP():T('Choose which prayers in Settings → Prayer notifications.','کون سی نمازیں — سیٹنگز ← نماز کی اطلاعات میں منتخب کریں۔')}</small></div><div class="ntf-ab">${st==='ios-tab'?'':`<button class="btn" id="nAskOn">${T('Turn on','فعال کریں')}</button>`}<button class="btn ghost" id="nAskNo">${st==='ios-tab'?T('OK','ٹھیک ہے'):T('Not now','ابھی نہیں')}</button></div></div>`})()}
 <div class="card ph-loc"><span class="ph-pin">${I_('pin')}</span><span class="grow"><b id="pPlace">${esc(placeName())}</b><small id="pSub" class="muted">${esc(placeSub())}</small><small id="gmsg" class="muted"></small></span>
 <button class="icon-btn mq-loc" id="gps" aria-label="${T('Refresh my location','لوکیشن دوبارہ لیں')}" title="${T('Refresh my location','لوکیشن دوبارہ لیں')}">${I_('gps')}</button>
 <label class="ph-chip">${T('Change','تبدیل کریں')}<select id="city" aria-label="${T('City','شہر')}"><option value="">${T('Choose city…','شہر منتخب کریں')}</option>${PR.CITIES.map(c=>`<option ${P.src!=='gps'&&c[0]===P.city?'selected':''}>${c[0]}</option>`).join('')}</select></label></div>
 ${phView==='today'?`<div class="card ph-list"><div class="ph-head"><span></span><span></span><span class="t">${T('Time','وقت')}</span><span class="ph-c">${I_('bell')}</span></div><ul class="list ptimes">${PR.PRAYERS.map(row).join('')}</ul></div>`:tt()}
 <div class="ph-seg" role="tablist">${[['today',T('Today','آج')],['week',T('Week','ہفتہ')],['month',T('Month','مہینہ')]].map(([v,l])=>`<button role="tab" data-v="${v}" class="${phView===v?'on':''}" aria-selected="${phView===v}">${l}</button>`).join('')}</div>
 <details class="card ph-set" id="pSet"${window.__phOpen?' open':''}><summary>${I_('settings')}<span class="ph-sum"><b>${T('Settings','ترتیبات')}</b><span class="ph-kv"><span>${T('Method','طریقہ')}</span><span>${esc((ur?PR.METHODS_UR:PR.METHODS)[P.method]||P.method)}</span><span>${T('Asr','عصر')}</span><span>${P.madhab==='Hanafi'?T('Hanafi (later time)','حنفی (بعد کا وقت)'):T("Shafi'i (earlier time)",'شافعی (پہلے کا وقت)')}</span></span></span><span class="ph-chev" aria-hidden="true">⌄</span></summary><div class="form">
 <label>${T('Calculation method','طریقۂ حساب')}<select id="meth">${Object.entries(PR.METHODS).map(([k,v])=>`<option value="${k}" ${k===P.method?'selected':''}>${v}</option>`).join('')}</select></label>
 <label>${T('Asr juristic method','عصر (فقہ)')}<select id="madh"><option value="Hanafi">Hanafi (later Asr)</option><option value="Shafi" ${P.madhab==='Shafi'?'selected':''}>Shafi'i / Maliki / Hanbali</option></select></label><small class="muted" id="madhNote">${T('Your Asr choice is used in every country and never changed automatically.','آپ کا منتخب کردہ عصر کا طریقہ ہر ملک میں یہی رہے گا، خود بخود تبدیل نہیں ہوگا۔')}</small>
 <label>${T('High-latitude rule','بلند عرض البلد')}<select id="hlr">${[['auto',T('Automatic (recommended)','خودکار')],['MiddleOfTheNight',T('Middle of the night','نصف شب')],['SeventhOfTheNight',T('Seventh of the night','ساتواں حصہ')],['TwilightAngle',T('Twilight angle','شفق زاویہ')]].map(([v,l])=>`<option value="${v}" ${(P.hlr||'auto')===v?'selected':''}>${l}</option>`).join('')}</select></label>
 <div class="ph-adjs"><small class="muted">${T('Minute adjustments','منٹ کی تبدیلی')}</small>${PR.PRAYERS.map(adjRow).join('')}</div>
 <label class="ph-ck"><input type="checkbox" id="adh" ${P.adhan?'checked':''}> ${T('Adhan sound with alerts','اذان کی آواز')}</label>
 <label>${T('Hijri date adjustment','ہجری تاریخ میں تبدیلی')} <span><button class="btn ghost" id="hm">−1</button> <b id="hv">${P.hijriAdj>0?'+':''}${P.hijriAdj}</b> <button class="btn ghost" id="hp">+1</button></span></label>
 <button class="btn" id="sched">${I_('bell')} ${T('Enable / refresh prayer alerts','الرٹس فعال کریں')} (${P.days} days)</button><small id="smsg" class="muted"></small></div></details>`;tick();
 const re=async()=>{PR.saveP();prayer();const r=await PR.schedule().catch(e=>({ok:false,reason:e.message}));const m=$('#smsg');if(m)m.textContent=nMsg(r);if(r.ok)LS.set('nAskDone',1)};
 const msg=(h)=>{const g=$('#gmsg');if(g)g.innerHTML=h};
 const relocate=async(manual)=>{const g=$('#gps');if(!g||g.disabled)return;if(manual){g.disabled=true;g.classList.add('spin');msg(`<span class="mq-locating">${T('Locating…','لوکیشن معلوم کی جا رہی ہے…')}</span>`)}const o=`${P.lat},${P.lng},${P.src}`;
  try{await PR.locate(manual?{maximumAge:0}:{});P.manual=false;P.method=P.method||'Karachi';const changed=o!==`${P.lat},${P.lng},${P.src}`;const named=await reverseGeo();if(!location.hash.startsWith('#/prayer'))return;if(changed||manual||named){tryLivePatch();if(manual){const r=await PR.schedule().catch(e=>({ok:false,reason:e.message}));const m=$('#smsg');if(m)m.textContent=nMsg(r);if(r.ok)LS.set('nAskDone',1)}msg('')}else msg('')}
  catch(e){if(!$('#gps')||!manual)return;const d=/denied/i.test(e.message);msg(`<span class="mq-warn">${d?T('Location permission is off — allow it in your phone/browser settings, or choose a city.','لوکیشن کی اجازت بند ہے — سیٹنگ میں اجازت دیں یا شہر منتخب کریں۔'):T('Could not get your location — showing your saved place.','لوکیشن نہیں مل سکی — محفوظ جگہ کے اوقات۔')}</span> <button class="btn ghost mq-retry" id="pRetry">${T('Retry','دوبارہ کوشش')}</button>`);$('#pRetry').onclick=()=>relocate(true)}
  finally{const b=$('#gps');if(b){b.disabled=false;b.classList.remove('spin')}}};
 $('#gps').onclick=()=>relocate(true);
 {const na=$('#nAsk');if(na)na.parentElement.append(na);const on=$('#nAskOn'),no=$('#nAskNo');if(no)no.onclick=()=>{LS.set('nAskDone',1);$('#nAsk')?.remove()};if(on)on.onclick=async()=>{const r=await nArm(null);const a=$('#nAsk');if(a){LS.set('nAskDone',1);a.querySelector('small').textContent=nMsg(r);a.querySelector('.ntf-ab').remove();setTimeout(()=>a.remove(),4000)}}}
 $('#city').onchange=e=>{if(e.target.value){PR.setCity(e.target.value);P.manual=true;re()}};$('#meth').onchange=e=>{P.method=e.target.value;P.methodUser=true;re()};$('#madh').onchange=e=>{P.madhab=e.target.value;P.madhabUser=true;re()};$('#hlr').onchange=e=>{P.hlr=e.target.value;re()};
 $('#adh').onchange=e=>{P.adhan=e.target.checked;re()};$('#hm').onclick=()=>{P.hijriAdj=clampAdj(P.hijriAdj-1);PR.saveP();prayer()};$('#hp').onclick=()=>{P.hijriAdj=clampAdj(P.hijriAdj+1);PR.saveP();prayer()};
 $('#pSet').ontoggle=e=>{window.__phOpen=e.target.open};if(!window.__phHc){window.__phHc=1;addEventListener('hashchange',()=>{if(!location.hash.startsWith('#/prayer'))window.__phOpen=false})}
 app.querySelectorAll('[data-adj]').forEach(b=>b.onclick=()=>{const k=b.dataset.adj;P.adj[k]=Math.max(-30,Math.min(30,(+P.adj[k]||0)+ +b.dataset.d));re()});
 app.querySelectorAll('.ph-seg button').forEach(b=>b.onclick=()=>{phView=b.dataset.v;prayer()});
 app.querySelectorAll('[data-al]').forEach(c=>c.onchange=()=>{P.alerts[c.dataset.al]=c.checked;re()});$('#sched').onclick=re;
 if(!window.__phLoc&&!P.manual){window.__phLoc=true;relocate(false).finally(()=>{setTimeout(()=>{window.__phLoc=false},30000)})}else if(P.src==='gps')reverseGeo().then(n=>{if(n){const e=$('#pPlace');if(e)e.textContent=placeName()}})}

function qibla(){setTitle(S.ui==='ur'?'قبلہ فائنڈر':'Qibla Finder');const r=()=>QB.render(app,{P:PR.P,ur:S.ui==='ur',icon:I_,esc});let stop=r();
 // location always from GPS: refresh silently; re-render only if it moved
 const o=[+PR.P.lat,+PR.P.lng];PR.locate().then(()=>{if(!location.hash.startsWith('#/qibla'))return;if(Math.abs(o[0]-PR.P.lat)>0.005||Math.abs(o[1]-PR.P.lng)>0.005){stop?.();stop=r()}}).catch(()=>{})}

// ---------- Reader + audio ----------
// One persistent <audio> element (required for iOS to keep playing on auto-advance / locked screen),
// plus a second element only used to preload the next file.
const audio=SP.bind(new Audio());audio.preload='auto';const pre=SP.bind(new Audio());pre.preload='auto';
let cur=null,errs=0,oneShot=false;window.__audio=audio;window.__cur=()=>cur;
const arUrls=async s=>(await j(`${API}/surah/${s}/${S.reciter}`)).ayahs.map(a=>a.audio);
/** Per-ayah clip lists for the current audio mode (Arabic / translation / both). */
const urlsFor=async s=>{const n=AYAH_COUNTS[s-1];let ar=[];if(S.amode!=='tr'){try{ar=await arUrls(s)}catch(e){if(S.amode==='ar')throw e}}
 return Array.from({length:n},(_,i)=>ayahClips(S.amode,ar[i],S.talang,s,i+1))};
const isWhole=w=>w&&S.amode==='ar';
const flowMem=new Map();
// Continuous Arabic recitation, best source first: (1) one recording per surah with ayah times (quran.com chapter audio, or
// the mp3quran timing data), (2) the reciter's per-ayah clips joined into one stream (stitch-net.js). Timing data is checked
// per surah (every ayah, in order); a surah that fails uses (2), so no reciter stops between ayahs.
const flowBad=new Set();
const asFlow=(url,verses)=>({url,verses,by:new Map(verses.map(v=>[v.a,v]))});
const qdcFlow=(id,s)=>fetch(`https://api.quran.com/api/v4/chapter_recitations/${id}/${s}?segments=true`).then(r=>r.ok?r.json():null).then(d=>{const af=d&&d.audio_file;if(!af||!af.audio_url)return null;const v=tidy(parseTimings(af),AYAH_COUNTS[s-1]);return v?{...asFlow(af.audio_url,v),bas:true}:false});// these surah files start at ayah 1 with no Bismillah
const mp3qFlow=([rid,folder],s)=>fetch(`https://www.mp3quran.net/api/v3/ayat_timing?surah=${s}&read=${rid}`).then(r=>r.ok?r.json():null).then(d=>{if(!d)return null;const v=tidy(parseMp3q(d),AYAH_COUNTS[s-1],{s,needIntro:true});return v?asFlow(mp3qUrl(folder,s),v):false});
async function loadFlow(reciter,s){if(S.amode!=='ar'||S.surahAudio===false)return null;const id=chapterId(reciter),mq=mp3qOf(reciter);if(!id&&!mq)return null;const k=reciter+':'+s;if(flowBad.has(k))return null;
 if(!flowMem.has(k))flowMem.set(k,(id?qdcFlow(id,s):mp3qFlow(mq,s)).catch(()=>null).then(v=>{if(v===false)flowBad.add(k);if(!v)flowMem.delete(k);return v||null}));
 return flowMem.get(k)}
// ---- joined per-ayah clips (one blob per chunk of ayahs; the next chunk is built while this one plays) ----
const stMem=new Map();window.__stMem=stMem;
function stChunk(s,from,k,noBas){const r=S.reciter,n=AYAH_COUNTS[s-1],size=SN.sizeAt(k),nb=!!(noBas||hifzCfg&&hifzCfg.s===s),key=[r,s,from,size,nb?1:0].join(':');
 if(stMem.has(key))return stMem.get(key);const list=[];for(let a=from+1;a<=Math.min(n,from+size);a++)list.push({key:a,urls:SN.ayahUrls(r,s,a,nb)});
 const pr=SN.build(list).then(c=>{const verses=c.marks.map(m=>({a:m.key,from:m.from,to:m.to,segs:[]}));const last=verses.at(-1).a-1;const f={...asFlow(c.url,verses),st:{r,s,first:from,last,n,k,nb,cbr:c.cbr,c,nextFrom:c.partial?from:last+1,nextNb:c.partial||nb}};pr.value=f;return f});
 stMem.set(key,pr);pr.catch(()=>stMem.delete(key));
 while(stMem.size>8){const [k0,p0]=stMem.entries().next().value;stMem.delete(k0);p0.then(f=>{if(cur?.flow!==f&&audio.src!==f.url)SN.release(f.st.c)}).catch(()=>{})}
 return pr}
/** Build what plays after this chunk: the next chunk of the surah, or the start of the next surah. */
function stAhead(f){const st=f.st;if(st.nextFrom<st.n){stChunk(st.s,st.nextFrom,st.k+1,st.nextNb).catch(()=>{});return}
 if(S.autoNext&&st.s<114&&!(hifzCfg&&hifzCfg.s===st.s))loadFlow(S.reciter,st.s+1).then(fl=>{if(!fl&&SN.has(S.reciter))stChunk(st.s+1,0,0).catch(()=>{})}).catch(()=>{})}
let stFail=0;// a failed join (clip host down) skips joining for a minute instead of retrying on every ayah
async function playStitch(s,i,name,k=0){if(!SN.has(S.reciter)||S.amode!=='ar'||Date.now()-stFail<6e4)return false;let f;try{f=await stChunk(s,i,k)}catch(e){stFail=Date.now();console.warn('joined audio',e);return false}playFlow(s,i,name,f);stAhead(f);return true}
/** The chunk ended: switch to the next one inside the same 'ended' task when it is ready (no gap, iOS keeps the session). */
function stNext(){const c=cur,st=c.flow.st,i=st.nextFrom,go=S.continuous||st.nextFrom===st.first,pr=stChunk(c.s,i,st.k+1,st.nextNb);
 const on=f=>{if(cur!==c)return;if(go){playFlow(c.s,i,c.name,f);stAhead(f)}else{cur={s:c.s,i,name:c.name,flow:f,flowUrl:f.url,segs:segsByAyah(f.verses),part:0,want:0};audio.src=f.url;playerUI();media();stAhead(f)}};
 if(pr.value)return on(pr.value);pr.then(on).catch(()=>{if(cur===c)playClips(c.s,i,c.name)})}
async function playSeq(s,i,name){if(await playStitch(s,i,name))return;return playClips(s,i,name)}
function setClip(){const c=cur.urls[cur.i][cur.part];audio.src=cur.altOn?c.alt:c.u}
const surahUrl=(s,br)=>`https://cdn.islamic.network/quran/audio-surah/${br}/${S.reciter}/${s}.mp3`;
async function surahName(s){try{return (await surahs())[s-1].englishName}catch{return 'Surah '+s}}
function playerUI(){const p=$('#player');p.hidden=!cur||!!cur.quiet;if(!cur)return;SP.paint();MP.setPlaying($('#pPlay'),!audio.paused,{play:'Play',pause:'Pause'});
 $('#pInfo').textContent=cur.clip?cur.name:`${cur.name} ${cur.s}${cur.whole?'':':'+(cur.i+1)}`+(hifzCfg&&hifzPos?` · 🔁 ${hifzPos.c+1}/${hifzCfg.each}${hifzCfg.range>1?' · R'+(hifzPos.r+1)+'/'+hifzCfg.range:''}`:'');markPlaying()}
function markPlaying(){try{markPlaying_()}catch(e){console.warn('highlight',e)}}
// Visual only (highlight, glide, follow-scroll): never awaited, never throws into the audio path.
function markPlaying_(){queueMicrotask(()=>{try{glide()}catch{/* visual */}});document.querySelectorAll('.ayah.playing').forEach(e=>e.classList.remove('playing'));PH.clearWords();if(!cur||cur.whole)return;
 if(!location.hash.match(new RegExp('^#/surah/'+cur.s+'(/|$)')))return;window.__ensureAyah?.(cur.i+1);const el=document.getElementById('a'+(cur.i+1));if(el){el.classList.add('playing');if(!audio.paused)requestAnimationFrame(()=>{try{FW.follow(el)}catch{/* visual */}})}}
function media(){if(!('mediaSession' in navigator)||!cur)return;try{navigator.mediaSession.metadata=new MediaMetadata({title:`${cur.name} ${cur.s}${cur.whole?'':':'+(cur.i+1)}`,artist:S.reciterName||S.reciter,album:'Quran Safar',artwork:[{src:import.meta.env.BASE_URL+'icon-192.png',sizes:'192x192',type:'image/png'},{src:import.meta.env.BASE_URL+'icon-512.png',sizes:'512x512',type:'image/png'}]})}catch{}}
function msHandlers(){if(!('mediaSession' in navigator))return;const ms=navigator.mediaSession,h=(a,f)=>{try{ms.setActionHandler(a,f)}catch{}};
 h('play',()=>{audio.play().catch(()=>{});playerUI()});h('pause',()=>{audio.pause();playerUI()});h('nexttrack',()=>advance(true));h('previoustrack',()=>prev());h('stop',()=>stop())}
msHandlers();
// Word-by-word follow (only where timing data matches the clip: Arabic per-ayah, not the Bismillah, not translation).
PH.follow(()=>{if(!cur||cur.whole||!cur.segs||cur.bas)return null;if(!cur.flow){const c=cur.urls?.[cur.i]?.[cur.part];if(!c||c.tr||c.bas||cur.altOn)return null}
 if(!location.hash.match(new RegExp('^#/surah/'+cur.s+'(/|$)')))return null;const el=document.getElementById('a'+(cur.i+1));if(!el)return null;
 const segs=cur.segs[cur.i+1];if(!segs)return null;if(el._ws?.[0]?.isConnected!==true)el._ws=PH.wordEls(el);const ws=el._ws;if(!ws||ws.length!==Math.max(...segs.map(x=>x[0])))return null;return {audio,segs,ws}});
// One sound at a time across the app: the Qaida player (qaida-play.js) and this player tell each other when they start.
addEventListener('qs:audio',e=>{if((e.detail==='qaida'||e.detail==='hadith'||e.detail==='ruqyah'||e.detail==='janazah')&&!audio.paused)audio.pause()});addEventListener('qs:media-restore',msHandlers);
function armClips(urls,i){const n=nextPos(cur.s,i);const nxt=n&&n.s===cur.s?urls[n.i]?.[0]?.u:null;if(nxt)pre.src=nxt;else if(n&&S.autoNext)urlsFor(n.s).then(u=>{const x=u[0]?.[0]?.u;if(x)pre.src=x}).catch(()=>{})}
async function playClips(s,i,name){let urls;try{urls=await urlsFor(s)}catch{toast(t('err'));return stop()}if(!urls[i])return stop();if(hifzCfg&&hifzCfg.s===s)urls=urls.map(c=>c.filter(x=>!x.bas));
 cur={s,i,name,urls,part:0};setClip();{const c=cur;PH.segmentsFor(S.reciter,s).then(m=>{if(cur===c)c.segs=m}).catch(()=>{})}armClips(urls,i);
 try{await audio.play()}catch(e){if(e.name==='NotAllowedError'){toast('Tap ▶ to start audio')}}playerUI();media()}
function applyWant(){if(!cur||cur.want==null||audio.readyState<1)return;try{audio.currentTime=cur.want;cur.want=null}catch{/* not seekable yet */}}
/** Bismillah finished (or skipped): continue in the surah file at ayah index, inside the same task. */
function toFlowFile(index=cur.i){const c=cur;c.bas=false;c.i=index;const v=verse(c.flow,index);c.want=v?v.from/1000:0;audio.addEventListener('loadedmetadata',applyWant,{once:true});audio.src=c.flow.url;
 audio.play().then(applyWant).catch(e=>{if(e?.name==='NotAllowedError')toast('Tap ▶ to start audio')});playerUI();media();aheadSurah(c.s);return true}
function seekFlow(index){if(cur.bas)return toFlowFile(index);if(cur.flow.st&&(!cur.flow.st.cbr||!verse(cur.flow,index))){const c=cur;playStitch(c.s,index,c.name,0).then(ok=>{if(!ok&&cur===c)playClips(c.s,index,c.name)});return true}
 const v=verse(cur.flow,index);if(!v)return false;cur.i=index;cur.want=v.from/1000;applyWant();
 if(cur.want!=null)audio.addEventListener('loadedmetadata',applyWant,{once:true});
 if(audio.paused)audio.play().catch(e=>{if(e?.name==='NotAllowedError')toast('Tap ▶ to start audio')});playerUI();media();return true}
/** While a surah file plays: get the next surah ready (its timings, its Bismillah clip, or its first joined chunk) so auto-advance starts at once. */
function aheadSurah(s){if(s>=114||!S.autoNext||hifzCfg&&hifzCfg.s===s||NET.isOffline())return; // v106: no next-surah warm-up while offline
const r=S.reciter;
 loadFlow(r,s+1).then(fl=>{if(S.reciter!==r)return;if(fl){if(fl.bas&&s+1!==9&&SN.has(r)&&!cur?.bas)try{pre.src=SN.clipUrl(r,1,1)}catch{/* warm-up only */}}else if(SN.has(r))stChunk(s+1,0,0).catch(()=>{})}).catch(()=>{})}
function playFlow(s,i,name,flow){const v=verse(flow,i);if(!v)return playClips(s,i,name);errs=0;
 if(cur&&cur.flowUrl===flow.url&&cur.s===s&&cur.flow){cur.segs=segsByAyah(flow.verses);if(!flow.st)return seekFlow(i);cur.i=i;cur.want=v.from/1000;applyWant();if(audio.paused)audio.play().catch(()=>{});playerUI();media();return true}
 cur={s,i,name,flow,flowUrl:flow.url,segs:segsByAyah(flow.verses),part:0,want:v.from/1000};
 // Surah file without the Bismillah: the reciter's own Bismillah clip first (as ayah-by-ayah play always did), then the file.
 if(flow.bas&&i===0&&s!==1&&s!==9&&!(hifzCfg&&hifzCfg.s===s)&&SN.has(S.reciter)){cur.bas=true;audio.src=SN.clipUrl(S.reciter,1,1);try{pre.src=flow.url}catch{/* warm-up only */}
  audio.play().catch(e=>{if(e.name==='NotAllowedError')toast('Tap ▶ to start audio')});playerUI();media();if(s<114)loadFlow(S.reciter,s+1);return}
 audio.addEventListener('loadedmetadata',applyWant,{once:true});audio.src=flow.url;
 audio.play().then(applyWant).catch(e=>{if(e.name==='NotAllowedError')toast('Tap ▶ to start audio')});
 playerUI();media();if(!flow.st)aheadSurah(s)}
async function playPos(s,i,whole=S.surahAudio){if(NET.isOffline()&&!(S.amode==='ar'&&await OA.surahAvailable(S.reciter,s).catch(()=>false))){toast(offSaved());return stop()}whole=isWhole(whole);if(!validSurah(s))return stop();const name=await surahName(s);errs=whole?errs:0;
 if(S.amode==='ar'&&S.surahAudio!==false){const flow=await loadFlow(S.reciter,s);if(flow)return playFlow(s,i,name,flow);if(await playStitch(s,i,name))return}
 if(whole){cur={s,i:0,name,whole:true,br:cur?.br||128};audio.src=surahUrl(s,cur.br);try{await audio.play()}catch(e){if(e.name==='NotAllowedError')toast('Tap ▶ to start audio')}playerUI();media();return}
 return playClips(s,i,name)}
/** Next ayah of the same surah: switch the clip and call play() synchronously inside the 'ended' task (no awaits, so iOS keeps
 * the audio session and there is no gap); UI/highlight/preload follow afterwards and can never stop playback. */
function step(i){const c=cur;cur={s:c.s,i,name:c.name,urls:c.urls,segs:c.segs,part:0};errs=0;setClip();
 audio.play().catch(e=>{if(e?.name==='NotAllowedError')toast('Tap ▶ to start audio')});
 try{armClips(c.urls,i)}catch{/* preload is optional */}
 try{playerUI();media()}catch(e){console.warn('player ui',e)}}
let flowHold=0;
function onFlowTick(){if(!cur?.flow||cur.bas||audio.paused)return;const ms=audio.currentTime*1000;if(hifzCfg&&hifzCfg.s===cur.s&&hifzPos){const v=verse(cur.flow,hifzPos.a-1);
  if(v&&ms>=v.to-70&&performance.now()>flowHold){flowHold=performance.now()+250;const nx=hifzNextPos();if(!nx){hifzCfg=null;toast(S.ui==='ur'?'حفظ سیشن مکمل':'Hifz session complete ✓');audio.pause();return playerUI()}
   const nv=verse(cur.flow,nx-1);if(cur.flow.st&&(!nv||!cur.flow.st.cbr)){seekFlow(nx-1);return}if(nv){cur.i=nx-1;try{audio.currentTime=nv.from/1000}catch{/* ignore */}playerUI()}return}}
 const v=verse(cur.flow,cur.i);if(v&&!S.continuous&&ms>=v.to-70&&performance.now()>flowHold){flowHold=performance.now()+400;try{audio.currentTime=Math.max(v.from/1000,(v.to-40)/1000)}catch{/* ignore */}audio.pause();return playerUI()}
 const idx=ayahIndex(cur.flow.verses,ms);const a=cur.flow.verses[idx].a-1;if(a!==cur.i){cur.i=a;playerUI();media()}}
function advance(manual){if(!cur)return;
 if(cur.flow){const st=cur.flow.st;if(manual){const n=cur.i+1;if(verse(cur.flow,n)||(st&&n<st.n))return seekFlow(n);if(cur.s<114)return playPos(cur.s+1,0);return stop()}
  if(st&&st.nextFrom<st.n)return stNext();
  if(S.autoNext&&cur.s<114){const from=cur.s;return playPos(from+1,0).then(()=>{if(location.hash.match(new RegExp('^#/surah/'+from+'(/|$)'))&&!document.getElementById('recite'))location.hash='#/surah/'+(from+1)})}return stop()}
 if(hifzCfg&&!manual&&!cur.whole&&cur.s===hifzCfg.s){const nx=hifzNextPos();if(!nx){hifzCfg=null;toast(S.ui==='ur'?'حفظ سیشن مکمل':'Hifz session complete ✓');audio.pause();return playerUI()}return playPos(hifzCfg.s,nx-1,false)}if(cur.whole){if(S.autoNext&&cur.s<114||manual)return playPos(cur.s+1,0,true);return stop()}
 if(!S.continuous&&!manual)return playerUI();const n=nextPos(cur.s,cur.i);if(!n)return stop();
 if(n.s!==cur.s){if(!S.autoNext&&!manual)return stop();const from=cur.s,to=n.s,ai=n.i;playPos(to,ai).then(()=>{if(location.hash.match(new RegExp('^#/surah/'+from+'(/|$)'))&&!document.getElementById('recite'))location.hash='#/surah/'+to})}else if(!cur.whole&&cur.urls?.[n.i])step(n.i);else playPos(n.s,n.i)}
function prev(){if(!cur)return;if(cur.flow){const into=verse(cur.flow,cur.i);const restart=into&&audio.currentTime*1000-into.from>1500;if(restart||cur.i>0)return seekFlow(restart?cur.i:cur.i-1);if(cur.s>1)return playPos(cur.s-1,AYAH_COUNTS[cur.s-2]-1);return seekFlow(0)}
 if(cur.whole)return playPos(Math.max(1,cur.s-1),0,true);if(cur.i>0)return playPos(cur.s,cur.i-1);if(cur.s>1)playPos(cur.s-1,AYAH_COUNTS[cur.s-2]-1)}
function stop(){audio.pause();cur=null;hifzCfg=null;playerUI();if('mediaSession' in navigator)navigator.mediaSession.playbackState='none'}
audio.ontimeupdate=()=>{try{onFlowTick()}catch(e){console.warn('flow',e)}};
audio.onended=()=>{if(oneShot){oneShot=false;cur=null;return playerUI()}if(cur?.bas){try{toFlowFile()}catch(e){console.warn('bismillah',e)}return}if(cur?.flow){try{advance(false)}catch(e){console.warn('advance',e)}return}if(cur&&!cur.whole&&cur.urls&&cur.part+1<cur.urls[cur.i].length){cur.part++;cur.altOn=false;setClip();audio.play().catch(()=>{});return}try{advance(false)}catch(e){console.warn('advance',e)}};
/** Play a single clip (dua / word audio) through the same player. */
function playUrl(url,label,quiet){hifzCfg=null;oneShot=true;cur={s:0,i:0,name:label||'Audio',whole:true,clip:true,quiet:!!quiet};audio.src=url;audio.play().catch(()=>{});if(!quiet)playerUI()}
const hifzNextPos=()=>{const p=hifzNext(hifzCfg,hifzPos);hifzPos=p;return p?p.a:null};
audio.onplay=()=>{dispatchEvent(new CustomEvent('qs:audio',{detail:'app'}));if('mediaSession' in navigator)navigator.mediaSession.playbackState='playing';playerUI()};audio.onpause=()=>{if('mediaSession' in navigator)navigator.mediaSession.playbackState='paused';playerUI()};
audio.onerror=()=>{if(!cur||!audio.src)return;if(cur.bas)return toFlowFile();if(cur.flow&&!cur.flowTried){const st=cur.flow.st;cur.flowTried=1;const s=cur.s,i=cur.i,name=cur.name;cur.flow=null;if(st)return playClips(s,i,name);flowMem.delete(S.reciter+':'+s);return playSeq(s,i,name)}
 const netErr=audio.error&&audio.error.code===2;if(netErr)NET.noteResult(audio.currentSrc||audio.src,false);
 if(NET.isOffline()){toast(offAudio());return stop()}if(cur.whole){if(cur.br===128){cur.br=64;audio.src=surahUrl(cur.s,64);audio.play().catch(()=>{});return}toast('Whole-surah audio unavailable for this reciter; playing ayah by ayah');return playPos(cur.s,0,false)}
 const c=cur.urls?.[cur.i]?.[cur.part];if(c&&c.alt&&!cur.altOn){cur.altOn=true;setClip();audio.play().catch(()=>{});return}
 if(++errs>3){toast(t('err'));return stop()}if(cur.urls&&cur.part+1<cur.urls[cur.i].length){cur.part++;cur.altOn=false;setClip();audio.play().catch(()=>{});return}advance(true)};
$('#pPlay').onclick=()=>{if(audio.paused){audio.play().catch(()=>{})}else audio.pause()};
$('#pNext').onclick=()=>advance(true);$('#pPrev').onclick=prev;$('#pClose').onclick=stop;
function toast(m){let e=$('#toast');if(!e){e=document.createElement('div');e.id='toast';e.setAttribute('role','status');document.body.append(e)}e.textContent=m;e.hidden=false;clearTimeout(e._t);e._t=setTimeout(()=>e.hidden=true,3500)}

const OFF=import.meta.env.BASE_URL+'offline/',BUNDLED=['en.sahih','ur.jalandhry','ur.kanzuliman'];
/** Bundled Uthmani text, loaded per surah (small files = fast first paint). Returns sparse array AR[s-1]. */
async function arabic(list=[]){const A=[];await Promise.all([...new Set(list)].map(async s=>{A[s-1]=await j(OFF+'s/ar/'+s+'.json')}));return A}
/** Translation for surah n: bundled offline editions first, then API, then bundled English fallback. */
const bundledTr=async(n,ed)=>{const [m,t]=await Promise.all([j(OFF+'ed.json'),j(OFF+`s/${ed}/${n}.json`)]);return {edition:m[ed],texts:t}};
async function transFor(n,ed=S.trans){if(BUNDLED.includes(ed))return bundledTr(n,ed);
 try{const d=await j(`${API}/surah/${n}/${ed}`);return {edition:d.edition,texts:d.ayahs.map(a=>a.text)}}catch{return {...await bundledTr(n,'en.sahih'),fallback:true}}}
async function transJuz(n){const rs=juzRanges(n);const parts=await Promise.all(rs.map(([s])=>transFor(s)));return {edition:parts[0].edition,fallback:parts.some(p=>p.fallback),parts}}

// Long surahs render progressively (CHUNK ayahs at a time, more appended as you scroll) so Al-Baqara opens instantly.
let RC=null,AUTOT=false,AUTOH=null;addEventListener('hashchange',()=>RC?.close());
const CHUNK=30;let hifzCfg=null,hifzPos=null;
// v3.6.4: a Hifz session is [#/hifztest selection] -> [#/surah/N/from + full-screen Hifz overlay]; leaving it (X, summary, Back) always returns to the selection.
// Moving on to the next surah replaces the session entry, so it never stacks reader pages or exposes the reader.
function startHifzTest(c){if(cur)stop();AUTOH=c;const tgt=`#/surah/${c.s}/${c.from}`;
 if(history.state?.hz===1&&document.getElementById('recite'))return location.replace(tgt);
 if(!location.hash.startsWith('#/hifztest'))try{history.pushState(null,'','#/hifztest')}catch{/* ignore */}
 location.hash=tgt}
const exitHifz=()=>{if(history.state?.hz===1)history.back();else location.replace('#/hifztest')};
function startHifz(c){hifzCfg=c;hifzPos={a:c.from,c:0,r:0};S.continuous=true;playPos(c.s,c.from-1,false);toast(S.ui==='ur'?'حفظ سیشن شروع':`Hifz: ${c.s}:${c.from}-${c.to} · ×${c.each} each · range ×${c.range}`)}
async function reader(n,start){if(!validSurah(n)){location.hash='#/quran';return}loading();F.markRead();
 const [AR,tr,trs,recs,list]=await Promise.all([arabic([n]),transFor(n),editions('translation'),audioEds(),surahs()]);const meta=list[n-1];
 setTitle(`${n}. ${meta.englishName}`);const bm=LS.get('bookmarks',[]);let notes=F.getNotes();const tlang=PK.langOfEdition(trs,S.trans);const rtl=tr.edition.direction==='rtl';const isUr=tr.edition.language==='ur';
 const txts=AR[n-1].map((x,i)=>ayahText(n,i+1,x));let words=null,tjd=null;const view=app;const tjOn=()=>localStorage.getItem('qsTjR')==='1';
 const one=i=>{const ref=`${n}:${i+1}`;const w=words?.[i+1];
  return `<article class="ayah ${F.isMemorised(ref)?'mem':''}" id="a${i+1}"><div class="tools"><span class="badge">${ref}</span><button data-play="${i}" aria-label="Play from ${ref}">▶</button><button data-taf="${ref}" aria-label="${t('tafsir')} ${ref}">${I_('tafsir')}</button><button data-bm="${ref}" aria-label="Bookmark ${ref}">${bm.some(b=>b.ref===ref)?'★':'☆'}</button><button data-note="${ref}" aria-label="Note ${ref}" class="${notes[ref]?'has':''}">${I_('notes')}</button><button data-share="${i}" aria-label="Share ${ref}">${I_('share')}</button><button data-mem="${ref}" aria-label="Memorised ${ref}">${F.isMemorised(ref)?'🧠':'○'}</button><button data-cp="${i}" aria-label="Copy ${ref}">⧉</button></div>
  <p class="ar" dir="rtl" lang="ar">${w?w.map((x,k)=>`<span class="w" data-w="${i+1}.${k}">${esc(x.t)}</span>`).join(' '):(tjOn()&&tjd&&tjd[i]?TJ.segHtml(tjd[i],esc):esc(txts[i]))} <span class="end">﴿${(i+1).toLocaleString('ar-EG')}﴾</span></p><p class="tr ${isUr?'ur':''}" dir="${rtl?'rtl':'ltr'}" lang="${esc(tr.edition.language)}">${esc(tr.texts[i]??'')}</p>${notes[ref]?`<p class="note">${I_('notes')} ${esc(notes[ref].text)}</p>`:''}</article>`};
 const ur=S.ui==='ur';
 app.innerHTML=`<button class="tutorbar" id="recT">${I_('tutor')}<span>${ur?'تلاوت اور سیکھیں':'Recite & Learn'}<small>${ur?'لائیو ٹیوٹر — الفاظ خود روشن ہوں':'Live tutor — words light up as you recite'}</small></span><svg class="ic chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>
 <div class="rtool"><div class="rcard rsel"><label><span>${t('tlang')}</span><select id="trL" aria-label="${t('tlang')}">${PK.langOptions(PK.transLangs(trs),tlang,S.ui)}</select></label><label><span>${t('translator')}</span><select id="tr" aria-label="${t('translator')}">${PK.translatorOptions(trs,tlang,S.trans,S.ui)}</select></label><label><span>${t('reciter')}</span><select id="rc" aria-label="${t('reciter')}">${PK.reciterOptions(recs,S.reciter,S.ui)}</select></label></div>
 <div class="rtiles" role="group" aria-label="${ur?'ٹولز':'Tools'}"><button class="tile" id="playAll" aria-label="${t('play')}">${I_('play')}<b>${ur?'سورت سنیں':'Play surah'}</b></button><button class="tile ${S.wbw?'on':''}" id="wbwT" aria-pressed="${!!S.wbw}">${I_('letters')}<b>${ur?'لفظ بہ لفظ':'Word by word'}</b></button><button class="tile ${tjOn()?'on':''}" id="tjT" aria-pressed="${tjOn()}">${I_('letters')}<b>${ur?'تجوید کے رنگ':'Tajweed colours'}</b></button></div>
 <div class="rcard rctl">${audioBar('r')}</div></div>
 ${tr.fallback?`<p class="card muted">${t('offlineTr')}</p>`:''}
 <div class="head"><div class="ar big">${esc(meta.name)}</div><small>${esc(meta.englishNameTranslation)} · ${meta.numberOfAyahs} ${t('ayahs')}</small>${n!=1&&n!=9?'<div class="ar bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>':''}</div>
 <div class="rtk" id="rtk" hidden></div><div id="ays" class="${S.hifzHide?'hide-ar':''}"></div><div id="more" class="muted c"></div>
 <div class="pager">${n>1?`<a class="btn" href="#/surah/${n-1}">‹ ${n-1}</a>`:'<span></span>'}${n<114?`<a class="btn" href="#/surah/${n+1}">${n+1} ›</a>`:''}</div>`;
 let shown=0;const box=$('#ays');const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting&&location.hash.startsWith('#/surah/'+n))LS.set('lastRead',{s:n,a:+x.target.id.slice(1),name:meta.englishName})}),{rootMargin:'-40% 0px -55% 0px'});
 const ensure=upto=>{if(view!==app)return;upto=Math.min(txts.length,upto);if(upto<=shown)return;let h='';for(let i=shown;i<upto;i++)h+=one(i);box.insertAdjacentHTML('beforeend',h);for(let i=shown;i<upto;i++)io.observe(document.getElementById('a'+(i+1)));shown=upto;$('#more').textContent=shown<txts.length?t('loading'):''};
 window.__ensureAyah=i=>{if(location.hash.match(new RegExp('^#/surah/'+n+'(/|$)')))ensure(i+CHUNK)};
 ensure(Math.max(CHUNK,(+start||0)+10));
 const sentinel=new IntersectionObserver(es=>{if(es[0].isIntersecting)ensure(shown+CHUNK)},{rootMargin:'1200px 0px'});sentinel.observe($('#more'));
 const redraw=()=>{const keep=shown;box.innerHTML='';shown=0;ensure(keep);markPlaying()};
 $('#tr').onchange=e=>{S.trans=e.target.value;trChanged();reader(n,lastVisible(n))};
 $('#trL').onchange=e=>{S.trans=PK.defaultTranslator(trs,e.target.value)||S.trans;trChanged();reader(n,lastVisible(n))};
 $('#rc').onchange=e=>{S.reciter=e.target.value;S.reciterName=e.target.selectedOptions[0].dataset.en||e.target.selectedOptions[0].textContent;save();const was=cur&&!audio.paused?cur:null;stop();if(was)playPos(was.s,was.i);reader(n,lastVisible(n))};
 $('#playAll').onclick=()=>{hifzCfg=null;playPos(n,0)};bindAudioBar('r');
 const loadW=async()=>{try{words=await F.wbw(n);redraw();tjLeg()}catch{S.wbw=false;save();$('#wbwT').classList.remove('on');toast(S.ui==='ur'?'لفظ بہ لفظ کے لیے انٹرنیٹ درکار ہے':'Word-by-word needs an internet connection')}};
 $('#wbwT').onclick=e=>{S.wbw=!S.wbw;save();e.currentTarget.classList.toggle('on',S.wbw);e.currentTarget.setAttribute('aria-pressed',S.wbw);if(S.wbw)loadW();else{words=null;redraw();tjOn()&&!tjd?loadTjR():tjLeg()}};
 S.hifzHide=false;save(); // v3.7.3: Hide text is set only by the Hifz page and applies to the surah it opens (no toggle in the tools row)
 const tjLeg=()=>{const k=$('#rtk');const on=tjOn()&&!words;k.hidden=!on;k.innerHTML=on?TJ.legend(ur).map(g=>`<span><i style="background:${g.color}"></i>${esc(g.name)}</span>`).join('')+`<small style="width:100%;text-align:center" class="muted">${ur?'رنگین حرف دبائیں':'Tap a coloured letter'}</small>`:''};
 const loadTjR=async()=>{try{if(!tjd){const f=await j(OFF+'tj/'+n+'.json');tjd=txts.map((tx,i)=>TJ.ayahSegs(AR[n-1][i],tx,f[i]))}}catch{tjOn()&&toast(ur?'تجوید ڈیٹا لوڈ نہیں ہو سکا':'Tajweed data could not be loaded')}redraw();tjLeg()};
 const tjApply=()=>{if(view!==app||!document.getElementById('tjT'))return window.removeEventListener('qs-tj',tjApply);const on=tjOn(),b=$('#tjT');b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);if(on&&!words)loadTjR();else{redraw();tjLeg()}};
 window.__tjApply&&window.removeEventListener('qs-tj',window.__tjApply);window.__tjApply=tjApply;window.addEventListener('qs-tj',tjApply);
 $('#tjT').onclick=()=>{localStorage.setItem('qsTjR',tjOn()?'0':'1');window.dispatchEvent(new CustomEvent('qs-tj',{detail:{from:'reader'}}))};
 if(tjOn())loadTjR();
 if(S.wbw)loadW();
 $('#recT').onclick=async()=>{const b=$('#recT');b.disabled=true;try{if(cur)stop();const [R,w]=await Promise.all([import('./recite.js'),words?Promise.resolve(words):F.wbw(n).catch(()=>null)]);RC=R;
  R.open(n,lastVisible(n)||+start||1,{words:w,txts,snames:list,ayahUrl:(a,sn=n)=>arUrls(sn).then(u=>u[a-1]).catch(()=>null),event:()=>GC.event('feature-recite'),gc:GC.event})}catch{toast(t('err'))}finally{b.disabled=false}};
 if(AUTOT){AUTOT=false;$('#recT').click()}
 if(AUTOH&&AUTOH.s===n){const H=AUTOH;AUTOH=null;try{history.replaceState({...(history.state||{}),hz:1},'')}catch{/* ignore */}(async()=>{try{const hzTr=S.ui==='ur'&&tr.edition?.language!=='ur'?await bundledTr(n,'ur.jalandhry').catch(()=>null):null;const [R,w]=await Promise.all([import('./recite.js'),words?Promise.resolve(words):F.wbw(n).catch(()=>null)]);RC=R;
  R.open(n,H.from,{words:w,txts,to:H.to,hifz:true,exit:exitHifz,snames:list,showTr:H.showTr,auto:H.auto,hs:H.hs||undefined,next:H.next||[],onNext:([s2,f2,t2],rest,hs)=>startHifzTest({...H,s:s2,from:f2,to:t2,next:rest,hs}),trOf:a=>(hzTr?.texts||tr.texts)[a-1]||'',ayahUrl:(a,sn=n)=>arUrls(sn).then(u=>u[a-1]).catch(()=>null),event:()=>GC.event('feature-recite'),gc:GC.event})}catch{toast(t('err'))}})()}
 app.onclick=e=>{const tjEl=e.target.closest('.tj');if(tjEl){const r=TJ.info(+tjEl.dataset.r,ur);if(r){let tip=$('#wtip');if(!tip){tip=document.createElement('div');tip.id='wtip';tip.setAttribute('role','status');document.body.append(tip)}tip.innerHTML=`<b style="color:${r.color}">${esc(r.name)}</b><br>${esc(r.text)}`;tip.hidden=false;clearTimeout(tip._t);tip._t=setTimeout(()=>tip.hidden=true,6000)}return}
  const wEl=e.target.closest('.w');if(wEl&&words){const [a,k]=wEl.dataset.w.split('.').map(Number);const w=words[a][k];document.querySelectorAll('.w.on').forEach(x=>x.classList.remove('on'));wEl.classList.add('on');
   let tip=$('#wtip');if(!tip){tip=document.createElement('div');tip.id='wtip';tip.setAttribute('role','status');document.body.append(tip)}tip.innerHTML=`<span class="ar">${esc(w.t)}</span> <i>${esc(w.tr)}</i><br><b>${esc(w.m)}</b>`;tip.hidden=false;tip.dataset.k=wEl.dataset.w;clearTimeout(tip._t);tip._t=setTimeout(()=>tip.hidden=true,6000);if(w.au)playUrl(w.au,'',true);F.dictRank(n,a,k+1).then(r=>{if(r&&!tip.hidden&&tip.dataset.k===wEl.dataset.w)tip.insertAdjacentHTML('beforeend',`<br><a class="dlink" href="#/dict/${r}">📖 ${S.ui==='ur'?'ڈکشنری میں دیکھیں':'See in dictionary'} ›</a>`)}).catch(()=>{});return}
  const arP=e.target.closest('.hide-ar .ar');if(arP){arP.classList.toggle('peek');return}
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.play){hifzCfg=null;playPos(n,+b.dataset.play,false)}
  if(b.dataset.taf)tafsir(b.dataset.taf);
  if(b.dataset.note)F.editNote(b.dataset.note,()=>{notes=F.getNotes();const a=+b.dataset.note.split(':')[1];const el=document.getElementById('a'+a);if(el){el.outerHTML=one(a-1);io.observe(document.getElementById('a'+a))}});
  if(b.dataset.share)F.shareAyah(n,+b.dataset.share+1);
  if(b.dataset.mem){const on=F.toggleMemorised(b.dataset.mem);b.textContent=on?'🧠':'○';b.closest('.ayah').classList.toggle('mem',on)}
  if(b.dataset.bm){let l=LS.get('bookmarks',[]);const r=b.dataset.bm;if(l.some(x=>x.ref===r)){l=l.filter(x=>x.ref!==r);b.textContent='☆'}else{l.unshift({ref:r,name:meta.englishName,text:(tr.texts[r.split(':')[1]-1]||'').slice(0,120)});b.textContent='★'}LS.set('bookmarks',l)}
  if(b.dataset.cp){const i=+b.dataset.cp;navigator.clipboard?.writeText(`${txts[i]}\n${tr.texts[i]}\n(${n}:${i+1})`).then(()=>toast('Copied'),()=>{})}};
 if(start){const go=()=>{if(view===app)document.getElementById('a'+start)?.scrollIntoView({block:'start'})};go();document.fonts?.ready.then(go);setTimeout(go,400)}else document.getElementById('app').scrollTo(0,0);markPlaying();LS.set('lastRead',{s:n,a:+start||1,name:meta.englishName})}
async function scheduleAotd(){if(!S.aotd)return PR.setReminders('aotd',[]);const days=PR.dailyAt(S.aotdT||'07:00',7);const [AR,list]=await Promise.all([arabic(days.map(d=>L2.ayahOfDay(d).s)),surahs()]);return PR.setReminders('aotd',days.map(at=>{const {s,a}=L2.ayahOfDay(at);return {at,title:(S.ui==='ur'?'آج کی آیت · ':'Ayah of the day · ')+list[s-1].englishName+' '+s+':'+a,body:ayahText(s,a,AR[s-1][a-1]).slice(0,180)}})).catch(e=>({ok:false,reason:e.message}))}
const lastVisible=n=>{const l=LS.get('lastRead',{});return l.s===n?l.a:undefined};
async function tafsir(ref){$('#sheet').hidden=false;const body=$('#sheetBody');body.innerHTML=t('loading');
 let eds;try{eds=await editions('tafsir')}catch{eds=[]}if(!eds.length){body.textContent=t('err');return}const draw=async()=>{body.innerHTML=`<h3>${t('tafsir')} ${ref}</h3><select id="tf" aria-label="${t('tafsir')}">${opt(eds,S.tafsir)}</select><div id="tfx" class="muted">${t('loading')}</div>`;
 $('#tf').onchange=e=>{S.tafsir=e.target.value;save();draw()};
 try{const d=await j(`${API}/ayah/${ref}/${S.tafsir}`);$('#tfx').className='taf';$('#tfx').dir=d.edition.direction||'rtl';$('#tfx').textContent=d.text}catch{$('#tfx').textContent=t('err')}};draw()}

// ---------- Hadith ----------
async function hadithHome(){setTitle(t('hadith'));loading();const root=app;const [eds,info]=await Promise.all([j(HAD+'/editions.json'),j(HAD+'/info.json')]);if(app!==root)return;/* a newer route already took over */
 const keep=Object.keys(L2.HCOL).filter(k=>eds[k]);const langs=orderLangs([...new Set(keep.flatMap(k=>eds[k].collection.map(c=>c.name.split('-')[0])))]);
 app.innerHTML=hsBar()+`<label class="bar">${t('lang')} <select id="hl" aria-label="Hadith language">${langs.map(l=>`<option value="${l}" ${l===S.hlang?'selected':''}>${esc(langName(l,S.ui))}</option>`).join('')}</select></label><ul class="list">${keep.map(k=>[k,eds[k]]).map(([k,b])=>{const has=b.collection.some(c=>c.name.startsWith(S.hlang+'-'));return `<li><a href="#/hadith/${k}"><span><b>${esc(b.name)}</b><small>${Object.keys(info[k]?.metadata.sections||{}).length-1} ${t('books')} · ${orderLangs(b.collection.map(c=>edLang(c.name)).filter((v,i,a)=>a.indexOf(v)===i)).map(l=>esc(langName(l,S.ui,true))).join(', ')}${has?'':' · ('+esc(langName(S.hlang,S.ui,true))+(S.ui==='ur'?' دستیاب نہیں':' not available')+')'}</small></span></a></li>`}).join('')}</ul>`;
 bindHs();$('#hl').onchange=e=>{S.hlang=e.target.value;save();hadithHome()}}
async function hadithBook(book){if(!L2.hasBook(book)){location.replace('#/hadith');return}loading();const root=app;const info=await j(HAD+'/info.json');if(app!==root)return;const m=info[book].metadata;setTitle(m.name);
 app.innerHTML=`<ul class="list">${Object.entries(m.sections).filter(([k,v])=>k!=='0'&&v).map(([k,v])=>`<li><a href="#/hadith/${book}/${k}"><b class="num">${k}</b><span><b>${esc(v)}</b><small>${m.section_details?.[k]?`#${m.section_details[k].hadithnumber_first}–${m.section_details[k].hadithnumber_last}`:''}</small></span></a></li>`).join('')}</ul>`;document.getElementById('app').scrollTo(0,0)}
const HURS={};const hurOf=book=>HURS[book]??=j(import.meta.env.BASE_URL+'offline/x/hur/'+book+'.json').catch(()=>({}));
const autoLbl=()=>S.ui==='ur'?'انگریزی سے خودکار ترجمہ':'Auto-translated from English';
const RTLL=l=>/^(ara|urd|fas)/.test(l);
/** Languages a hadith can be read in: Arabic, Urdu, English, plus the language picked on the Hadith home when it is another one. */
const rdLangs=()=>{const b=['ara','urd','eng'];return b.includes(S.hlang)?b:[...b,S.hlang]};
const edsOf=async book=>{const eds=await j(HAD+'/editions.json');const c=eds[book].collection.map(x=>x.name);return rdLangs().filter(l=>c.includes(l+'-'+book))};
const selLang=(ks,pref)=>ks.includes(pref||S.hlang)?(pref||S.hlang):ks.includes('eng')?'eng':ks[0];
/** One row per hadith: `h` carries the numbers/grades, `tx` the text per language ({text,auto?} or null when there is none). A hadith with no official Urdu gets the build-time machine translation from English, flagged auto, kept in its own data. Nothing is invented. */
async function rowsFrom(book,L,maps,order){const A=L.includes('urd')?await hurOf(book):{};
 return order.map(n=>{const k=String(n);let meta=null;const tx={};
  for(const l of L){const h=maps[l]?.get(k);if(h&&(!meta||l==='eng'))meta=h;const s=(h?.text||'').trim();tx[l]=s?{text:s}:l==='urd'&&A[k]?{text:A[k],auto:true}:null}
  return{n:k,h:meta||{hadithnumber:+k},tx}})}
const arHl=(text,q)=>{const strip=VC.norm;const V={'ا':'[اأإآٱ]','ي':'[يىی]','ك':'[كک]'};const re=new RegExp([...strip(q)].map(c=>(V[c]||c.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))).join('[\\u064b-\\u0652\\u0670\\u0640]*'),'g');let o='',l=0;text.replace(re,(m,off)=>{o+=esc(text.slice(l,off))+'<mark>'+esc(m)+'</mark>';l=off+m.length;return m});return o+esc(text.slice(l))};
const selRow=(ks,sel)=>`<div class="seg hd-sel" role="radiogroup" aria-label="${S.ui==='ur'?'متن کی زبان':'Text language'}">${ks.map(l=>`<button type="button" role="radio" class="btn ${l===sel?'on':'ghost'}" data-sl="${l}" aria-checked="${l===sel}">${esc(langName(l,S.ui,true))}</button>`).join('')}</div>`;
/** Chooses the text shown on every card of the screen (Arabic / Urdu / English ...) and remembers it. */
function bindSel(){app.querySelectorAll('[data-sl]').forEach(b=>b.onclick=()=>{const l=b.dataset.sl;S.hlang=l;save();
 app.querySelectorAll('article.hd').forEach(c=>{if(!c.querySelector(`.hd-t[data-l="${l}"]`)||c.dataset.sel===l)return;c.dataset.sel=l;
  c.querySelectorAll('.hd-t').forEach(p=>{p.hidden=p.dataset.l!==l});c.querySelectorAll('[data-sl]').forEach(x=>{const on=x.dataset.sl===l;x.classList.toggle('on',on);x.classList.toggle('ghost',!on);x.setAttribute('aria-checked',on)});
  c.dispatchEvent(new CustomEvent('hd-sel',{bubbles:true}))})})}
// One hadith card: international number, grades, a row to pick Arabic / Urdu / English, the picked text with its speaker, share. In lists the card opens the full reader.
function hcard(book,row,url,{q='',sel='',open=false,big=false,arq=false}={}){const h=row.h,no=L2.hadithIntl(book,h)||String(h.hadithnumber);const ref=`${L2.HCOL[book]?.[0]||book} ${no}`;
 const ks=Object.keys(row.tx),cur=selLang(ks,sel);
 const pan=ks.map(l=>{const x=row.tx[l],nm=langName(l,S.ui,true);
  if(!x)return `<div class="hd-t" data-l="${l}" data-miss="1" ${l===cur?'':'hidden'}><p class="hd-miss muted">${l==='ara'?(S.ui==='ur'?'اس حدیث کا عربی متن موجود نہیں':'No Arabic text for this hadith'):S.ui==='ur'?`اس حدیث کا ${esc(nm)} ترجمہ موجود نہیں`:`No ${esc(nm)} translation for this hadith`}</p></div>`;
  const ar=l==='ara';return `<div class="hd-t" data-l="${l}" ${x.auto?'data-auto="1"':''} ${l===cur?'':'hidden'}><p class="${ar?'ar sm2':'tr'}" dir="${RTLL(l)?'rtl':'ltr'}">${ar?(arq?arHl(x.text,q):esc(x.text)):highlight(x.text,arq?'':q)}</p>${x.auto?`<small class="hd-auto">${autoLbl()}</small>`:''}</div>`}).join('');
 const sh=l=>row.tx[l]?.text?row.tx[l].text+(row.tx[l].auto?` (${autoLbl()})`:''):'';const shl=cur!=='ara'&&row.tx[cur]?cur:row.tx.eng?'eng':ks.find(l=>l!=='ara'&&row.tx[l])||'';
 return `<article class="ayah hd ${big?'hd-big':''}" data-no="${esc(no)}" data-bk="${esc(book)}" data-hn="${esc(String(h.hadithnumber))}" data-sel="${cur}"><div class="tools"><span class="badge" title="International number">${esc(ref)}</span>${(h.grades||[]).slice(0,2).map(g=>`<small class="muted">${esc(g.grade)} (${esc(g.name)})</small>`).join(' ')}<span class="grow"></span>${F.shareBtn({ar:row.tx.ara?.text||'',tr:shl?sh(shl):'',ref,url})}</div>${selRow(ks,cur)}<div class="hd-body"><div class="hd-ctl"></div><div class="hd-tx">${pan}</div></div><small class="hd-nv muted" hidden></small><div class="hd-foot"><small class="muted">${S.ui==='ur'?'کتاب':'Book'} ${h.reference?.book??''}, ${S.ui==='ur'?'حدیث':'Hadith'} ${h.reference?.hadith??''}</small>${open?`<a class="hd-open" href="#/hadith/${book}/n/${esc(no)}" aria-label="${S.ui==='ur'?'پوری حدیث کھولیں':'Open this hadith'}" title="${S.ui==='ur'?'کھولیں':'Open'}"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>`:''}</div></article>`}
const hsBar=(book='',val='')=>`<form class="card hsf" id="hsf"><input class="inp" id="hsq" value="${esc(val)}" aria-label="Hadith search" placeholder="${S.ui==='ur'?'مثلاً بخاری 1 · مسلم 2564 · یا کوئی لفظ':'e.g. Bukhari 1 · Muslim 2564 · or a keyword'}"><div class="bar"><select id="hsb" aria-label="Collection">${Object.entries(L2.HCOL).map(([k,v])=>`<option value="${k}" ${k===book?'selected':''}>${S.ui==='ur'?v[1]:v[0]}</option>`).join('')}</select><input class="inp" id="hsn" inputmode="numeric" aria-label="Hadith number" placeholder="#" style="max-width:110px"><button class="btn">${icon('search')} ${S.ui==='ur'?'تلاش':'Go'}</button></div></form><a class="btn ha-entry" id="haEntry" href="#/haudio/${book}">${icon('headphones')} ${S.ui==='ur'?'حدیث آڈیو':'Hadith Audio'}</a>`;
function bindHs(){$('#hsf').onsubmit=e=>{e.preventDefault();const q=$('#hsq').value.trim(),b=$('#hsb').value,n=$('#hsn').value.trim();
 if(n)return location.hash=`#/hadith/${b}/n/${encodeURIComponent(n)}`;const r=L2.parseHadithRef(q);if(r)return location.hash=`#/hadith/${r.book}/n/${r.n}`;if(q)location.hash=`#/hsearch/${b}/${encodeURIComponent(q)}`}}
async function hadithNo(book,no){if(!L2.hasBook(book)){location.replace('#/hadith');return}loading();const root=app;let hn;if(book==='muslim'){const map=await j(import.meta.env.BASE_URL+'offline/x/muslim-map.json');hn=map[String(no).toLowerCase()];if(!hn){app.innerHTML=hsBar(book)+`<p class="card">${S.ui==='ur'?'یہ نمبر نہیں ملا':'Number not found'}: Muslim ${esc(no)}</p>`;bindHs();return}}
 else{const m=String(no).match(/^(\d+)([a-z])?$/i);if(!m){app.innerHTML=hsBar(book)+`<p class="card">${t('err')}</p>`;bindHs();return}hn=m[1]}
 const L=await edsOf(book);const D=await Promise.all(L.map(l=>j(`${HAD}/editions/${l}-${book}/${hn}.min.json`).catch(()=>null)));
 const maps={};let md=null,key='';L.forEach((l,i)=>{const hh=D[i]?.hadiths?.[0];maps[l]=new Map(hh?[[String(hh.hadithnumber),hh]]:[]);if(hh&&(!md||l==='eng')){md=D[i].metadata}if(hh&&!key)key=String(hh.hadithnumber)});
 setTitle(`${L2.HCOL[book]?.[S.ui==='ur'?1:0]||book} ${no}`);if(!md){app.innerHTML=hsBar(book)+`<p class="card">${S.ui==='ur'?'یہ نمبر نہیں ملا':'Number not found'}: ${esc(no)}</p>`;bindHs();return}
 const rows=await rowsFrom(book,L,maps,[key]);const sec=Object.keys(md.section||{})[0];
 // Chapter pager (3 / 7): the hadiths of this chapter, in order.
 let pg=null;if(sec!==undefined){try{const pl=L.includes('ara')?'ara':L[0];const s=await j(`${HAD}/editions/${pl}-${book}/sections/${sec}.min.json`);const hs=s.hadiths||[];const i=hs.findIndex(x=>String(x.hadithnumber)===key);
  if(i>=0){const rn=x=>L2.hadithIntl(book,x)||String(x.hadithnumber);pg={i,n:hs.length,prev:i>0?`#/hadith/${book}/n/${rn(hs[i-1])}`:'',next:i<hs.length-1?`#/hadith/${book}/n/${rn(hs[i+1])}`:''}}}catch{/* no pager */}}
 const arw=S.ui==='ur'?['پچھلی حدیث','اگلی حدیث']:['Previous hadith','Next hadith'];
 const pager=pg?`<div role="navigation" class="hd-pager" aria-label="${S.ui==='ur'?'اس باب کی احادیث':'Hadiths in this chapter'}">${pg.prev?`<a class="btn ghost" id="hdPrev" href="${pg.prev}" aria-label="${arw[0]}">‹</a>`:`<span class="btn ghost" aria-disabled="true" id="hdPrev">‹</span>`}<b class="hd-ct" id="hdCt" dir="ltr">${pg.i+1} / ${pg.n}</b>${pg.next?`<a class="btn ghost" id="hdNext" href="${pg.next}" aria-label="${arw[1]}">›</a>`:`<span class="btn ghost" aria-disabled="true" id="hdNext">›</span>`}</div>`:'';
 app.innerHTML=HL.listenBar(S.ui)+(sec?`<a class="btn ghost" href="#/hadith/${book}/${sec}">${esc(md.section[sec]||'')} →</a>`:'')+rows.map(r=>hcard(book,r,F.siteUrl(`#/hadith/${book}/n/${no}`),{big:true})).join('')+pager+(pg?'<div class="hd-sp"></div>':'');bindSel();document.getElementById('app').scrollTo(0,0);HL.mount(root,{ui:S.ui,nextHash:pg?pg.next:(book==='muslim'?'':`#/hadith/${book}/n/${+hn+1}`)}).catch(()=>{})}
const fullEd={};const getFull=n=>fullEd[n]??=j(`${HAD}/editions/${n}.min.json`);
async function hadithAudio(book,sec,n){if(!L2.hasBook(book)){book='';sec='';n=''}setTitle(S.ui==='ur'?'حدیث آڈیو':'Hadith Audio');const root=app;await HA.render(root,{j,HAD,BASE:import.meta.env.BASE_URL,esc,ui:S.ui,L2,names:langName},{book,sec,n}).catch(()=>{root.innerHTML=`<p class="card">${t('err')}</p>`})}
async function hadithSearch(book,q,hint){if(!L2.hasBook(book)){location.replace('#/hadith');return}const root=app;setTitle(S.ui==='ur'?'حدیث تلاش':'Hadith search');const r=L2.parseHadithRef(q);if(r){location.replace(`#/hadith/${r.book}/n/${r.n}`);return}
 app.innerHTML=hsBar(book,q)+HL.listenBar(S.ui)+`<p class="muted" id="hsm">${t('loading')}</p><div id="hsr"></div>`;bindHs();const isAr=/[\u0600-\u06ff]/.test(q);const L=await edsOf(book);
 const H={ur:'urd',ar:'ara',en:'eng'}[hint];const sed=H&&L.includes(H)?H:isAr?'ara':(L.includes(S.hlang)&&S.hlang!=='ara'?S.hlang:'eng');
 let D;try{D=await getFull(sed+'-'+book)}catch{$('#hsm').textContent=t('err');return}const strip=s=>s.toLowerCase().replace(/[\u064b-\u0652\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ک/g,'ك').replace(/ی/g,'ي');const nq=strip(q);
 const hits=nq?D.hadiths.filter(h=>h.text&&(' '+strip(h.text)+' ').includes(isAr||nq.length<4?nq:' '+nq)):[];const show=hits.slice(0,60);
 const others=await Promise.all(L.map(l=>l===sed?D:getFull(l+'-'+book).catch(()=>null)));const maps={};L.forEach((l,i)=>{maps[l]=new Map((others[i]?.hadiths||[]).map(h=>[String(h.hadithnumber),h]))});
 const rows=await rowsFrom(book,L,maps,show.map(h=>String(h.hadithnumber)));
 $('#hsm').textContent=`${hits.length} ${t('results')}${hits.length>60?' · '+(S.ui==='ur'?'پہلے 60':'showing first 60'):''} · ${D.metadata.name}`;
 $('#hsr').innerHTML=rows.map(r=>hcard(book,r,F.siteUrl(`#/hadith/${book}/n/${L2.hadithIntl(book,r.h)||r.h.hadithnumber}`),{q,sel:sed,open:true,arq:isAr})).join('');bindSel();HL.mount(root,{ui:S.ui}).catch(()=>{})}
async function hadithSection(book,sec){if(!L2.hasBook(book)){location.replace('#/hadith');return}loading();const root=app;const L=await edsOf(book);
 const D=await Promise.all(L.map(l=>j(`${HAD}/editions/${l}-${book}/sections/${sec}.min.json`).catch(()=>null)));const ok=D.find(Boolean);if(!ok)throw new Error('section');
 const maps={};L.forEach((l,i)=>{maps[l]=new Map((D[i]?.hadiths||[]).map(h=>[String(h.hadithnumber),h]))});const base=D[L.indexOf('ara')]||ok;
 setTitle(Object.values(ok.metadata.section)[0]||ok.metadata.name);const rows=await rowsFrom(book,L,maps,base.hadiths.map(h=>String(h.hadithnumber)));
 app.innerHTML=`<p class="muted">${esc(ok.metadata.name)}</p>${HL.listenBar(S.ui)}${rows.map(r=>hcard(book,r,F.siteUrl(`#/hadith/${book}/n/${L2.hadithIntl(book,r.h)||r.h.hadithnumber}`),{open:true})).join('')}`;bindSel();document.getElementById('app').scrollTo(0,0);HL.mount(root,{ui:S.ui,nextHash:/^\d+$/.test(sec)?`#/hadith/${book}/${+sec+1}`:''}).catch(()=>{})}

// ---------- Search ----------
async function search(q=''){setTitle(t('search'));const trs=await editions('translation');
 app.innerHTML=`<form id="sf" class="bar"><input class="inp" id="q" aria-label="${t('q')}" value="${esc(q)}" placeholder="${t('q')}"><select id="se" aria-label="${t('edition')}">${opt(trs.filter(e=>langRank(e.language)<2),S.searchEd||S.trans)}<option value="quran-simple-clean">AR · Arabic text</option>${opt(trs.filter(e=>langRank(e.language)>=2),S.searchEd||S.trans)}</select><button class="btn" aria-label="${S.ui==='ur'?'تلاش':'Search'}">${I_('search')}</button></form><div id="sr"></div>`;
 $('#sf').onsubmit=e=>{e.preventDefault();S.searchEd=$('#se').value;save();run()};if(S.searchEd==='quran-simple-clean')$('#se').value='quran-simple-clean';
 const run=async()=>{const v=$('#q').value.trim();if(!v)return;history.replaceState(null,'','#/search/'+encodeURIComponent(v));
  const ref=parseRef(v);if(ref){location.hash=`#/surah/${ref.s}${ref.a?'/'+ref.a:''}`;return}if(/^\d+([:.\s]\d+)?$/.test(v)){$('#sr').innerHTML=`<p class="muted">Invalid reference. Surah 1–114, ayah within the surah.</p>`;return}
  if(NET.isOffline()){$('#sr').innerHTML=`<p class="card off-note" id="offNote">${offSearch()}</p>`;return}
  $('#sr').innerHTML=t('loading');
  try{const r=await fetch(`${API}/search/${encodeURIComponent(v)}/all/${$('#se').value}`).then(r=>r.json());if(r.code===404||typeof r.data==='string')r.data={count:0,matches:[]};const ms=r.data?.matches||[];
   $('#sr').innerHTML=`<p class="muted">${r.data?.count||0} ${t('results')}</p>`+ms.slice(0,300).map(x=>`<a class="card" href="#/surah/${x.surah.number}/${x.numberInSurah}"><span class="badge">${x.surah.englishName} ${x.surah.number}:${x.numberInSurah}</span><p dir="auto">${highlight(x.text,v)}</p></a>`).join('')}catch{$('#sr').innerHTML=`<p class="card off-note" id="offNote">${offSearch()}</p>`}};
 if(window.__offSearch)removeEventListener('qs-net',window.__offSearch);
 window.__offSearch=()=>{if(!NET.isOffline()&&document.getElementById('offNote'))run()};
 addEventListener('qs-net',window.__offSearch);
 if(q)run()}

function bookmarks(){setTitle(t('bookmarks'));const l=LS.get('bookmarks',[]);app.innerHTML=l.length?l.map(b=>`<a class="card" href="#/surah/${b.ref.replace(':','/')}"><span class="badge">${esc(b.name)} ${b.ref}</span><p>${esc(b.text)}…</p></a>`).join(''):`<p class="muted c">${t('none')}</p>`}
// v83: translation audio follows the selected translation language (was a separate 'talang' that defaulted to Urdu and never
// changed when the translation language did). A manual pick in the audio bar is kept only while the translation language stays the same.
const trLangOf=id=>String(id||'').split('.')[0];
function syncTal(){const l=trLangOf(S.trans);if(S.talangFor===l)return;const v=TRANS_AUDIO.find(x=>x.lang===l);if(v)S.talang=v.id;delete S.talangFor}
const talMissing=()=>S.amode!=='ar'&&!TRANS_AUDIO.some(x=>x.lang===trLangOf(S.trans));
function trChanged(){syncTal();save();const was=cur&&!cur.clip&&!audio.paused?cur:null;if(was&&S.amode!=='ar'){stop();playPos(was.s,was.i)}if(talMissing())toast(S.ui==='ur'?'اس زبان میں ترجمہ آڈیو دستیاب نہیں — منتخب آڈیو زبان چلے گی':'No translation audio in this language — playing the language chosen under Translation audio')}
function audioBar(p){const u=S.ui==='ur';const show=S.amode!=='ar';
 return `<div class="bar abar" id="${p}_abar"><label>${u?'آڈیو':'Audio'}<select id="${p}_am" aria-label="Audio mode">${AUDIO_MODES.map(([v,e,ur])=>`<option value="${v}" ${S.amode===v?'selected':''}>${u?ur:e}</option>`).join('')}</select></label>
 <label id="${p}_talW" ${show?'':'hidden'}>${u?'ترجمہ آڈیو زبان':'Translation audio'}<select id="${p}_tal" aria-label="Translation audio language">${TRANS_AUDIO.map(v=>`<option value="${v.id}" ${S.talang===v.id?'selected':''}>${u?v.ur:v.en}</option>`).join('')}</select></label></div>`}
function bindAudioBar(p){const re=()=>{const was=cur&&!cur.clip&&!audio.paused?cur:null;if(was){stop();playPos(was.s,was.i)}};
 $('#'+p+'_am').onchange=e=>{S.amode=e.target.value;save();$('#'+p+'_talW').hidden=S.amode==='ar';re()};
 $('#'+p+'_tal').onchange=e=>{S.talang=e.target.value;S.talangFor=trLangOf(S.trans);save();re()}}
// ---- prayer notifications (web/PWA) ----
function nState(){if(PR.isNative())return 'native';if(N.needsHomeScreen())return 'ios-tab';if(!N.supported())return 'unsupported';return N.permission()}
function nMsg(r){const u=S.ui==='ur';if(!r)return '';if(!r.ok)return /denied/.test(r.reason||'')?(u?'اطلاعات بلاک ہیں — فون/براؤزر کی سیٹنگ میں قرآن سفر کے لیے اجازت دیں':'Notifications are blocked — allow them for Quran Safar in your phone/browser settings'):r.reason==='unsupported'?(u?'یہ براؤزر اطلاعات نہیں دکھا سکتا':'This browser can’t show notifications'):(u?'اطلاعات کی اجازت نہیں دی گئی':'Notification permission was not given');
 if(r.mode==='native'||r.mode==='scheduled')return u?`✓ ${r.count} اطلاعات مقرر ہو گئیں`:`✓ ${r.count} notifications scheduled`;
 return u?`✓ ${r.count} اطلاعات تیار — ایپ کو دن میں ایک بار کھولیں تاکہ وقت پر آئیں`:`✓ ${r.count} notifications ready — open the app once a day so they stay on time`}
const IOS_TIP=()=>S.ui==='ur'?'آئی فون/آئی پیڈ پر اطلاعات کے لیے: Safari میں شیئر ⬆︎ ← "Add to Home Screen" دبائیں، پھر ہوم اسکرین سے قرآن سفر کھولیں (iOS 16.4 یا نیا)۔':'To get notifications on iPhone/iPad: in Safari tap Share ⬆︎ → “Add to Home Screen”, then open Quran Safar from your Home Screen (iOS 16.4 or later).';
function ntfSection(){const u=S.ui==='ur',st=nState(),P=PR.P;const T=(e,r)=>u?r:e;
 const status={native:T('On this phone','اس فون پر فعال'),granted:T('Allowed ✓','اجازت ہے ✓'),denied:T('Blocked — allow notifications for this app in your phone/browser settings','بلاک — فون/براؤزر سیٹنگ میں اجازت دیں'),default:T('Not turned on yet','ابھی فعال نہیں'),unsupported:T('This browser can’t show notifications','یہ براؤزر اطلاعات نہیں دکھا سکتا'),'ios-tab':T('Add to Home Screen first','پہلے ہوم اسکرین پر شامل کریں')}[st];
 return `<fieldset class="ntf" id="s_ntf"><legend>${I_('bell')} ${T('Prayer notifications','نماز کی اطلاعات')}</legend>
 <p class="ntf-st" id="ntfSt" role="status"><span>${T('Status','حالت')}:</span> <b>${status}</b></p>
 ${st==='ios-tab'?`<p class="ntf-tip" id="ntfIos">${IOS_TIP()}</p>`:''}
 <div class="ntf-grid" role="group" aria-label="${T('Notify me for','ان اوقات پر اطلاع')}">${PR.PRAYERS.map(k=>`<label class="ntf-ck"><input type="checkbox" data-nal="${k}" ${P.alerts[k]?'checked':''}> <span>${k==='sunrise'?T('Sunrise<small>Fajr ends</small>','طلوعِ آفتاب<small>فجر کا وقت ختم</small>'):(u?PR.PNAME[k][1]:PR.PNAME[k][0])}</span></label>`).join('')}</div>
 <label class="ntf-ck wide"><input type="checkbox" id="s_nEnd" ${P.endAlert?'checked':''}> <span>${T('Remind 15 min before time ends<small>Fajr, Dhuhr, Asr, Maghrib</small>','وقت ختم ہونے سے 15 منٹ پہلے یاد دہانی<small>فجر، ظہر، عصر، مغرب</small>')}</span></label>
 <label class="ntf-ck wide"><input type="checkbox" id="s_nAdh" ${P.adhan?'checked':''}> <span>${T('Play the adhan when the app is open','ایپ کھلی ہو تو اذان چلائیں')}</span></label>
 <div class="ntf-btns"><button class="btn" type="button" id="s_nOn" ${st==='ios-tab'||st==='unsupported'?'disabled':''}>${st==='granted'||st==='native'?T('Refresh notifications','اطلاعات تازہ کریں'):T('Turn on notifications','اطلاعات فعال کریں')}</button><button class="btn ghost" type="button" id="s_nTest" ${st==='granted'?'':'hidden'}>${T('Send a test','آزمائشی اطلاع بھیجیں')}</button></div>
 <small class="muted" id="nMsg" role="status"></small>
 <small class="muted ntf-note">${T('Times are worked out on this device for your saved location. Phones can delay or skip notifications while an app is fully closed for a long time — opening the app once a day keeps them on time.','اوقات اسی ڈیوائس پر آپ کی محفوظ جگہ کے مطابق نکالے جاتے ہیں۔ ایپ زیادہ دیر مکمل بند رہے تو فون اطلاع دیر سے دے سکتا ہے — دن میں ایک بار ایپ کھولنے سے اطلاعات وقت پر رہتی ہیں۔')}</small></fieldset>`}
async function nArm(msgEl){const r=await PR.schedule().catch(e=>({ok:false,reason:e.message}));if(r.ok)LS.set('nAskDone',1);if(msgEl&&document.contains(msgEl))msgEl.textContent=nMsg(r);return r}
function bindNtf(){const P=PR.P,m=$('#nMsg');if(!$('#s_ntf'))return;
 app.querySelectorAll('[data-nal]').forEach(c=>c.onchange=()=>{P.alerts[c.dataset.nal]=c.checked;PR.saveP();if(nState()==='granted'||nState()==='native')nArm(m)});
 $('#s_nEnd').onchange=e=>{P.endAlert=e.target.checked;PR.saveP();if(nState()==='granted'||nState()==='native')nArm(m)};
 $('#s_nAdh').onchange=e=>{P.adhan=e.target.checked;PR.saveP()};
 $('#s_nOn').onclick=async()=>{await nArm(m);const keep=m.textContent;if(location.hash.startsWith('#/settings')){settings().then(()=>{const n=$('#nMsg');if(n)n.textContent=keep})}};
 const t=$('#s_nTest');if(t)t.onclick=()=>N.test(S.ui==='ur').then(()=>{m.textContent=S.ui==='ur'?'آزمائشی اطلاع بھیج دی گئی':'Test notification sent'}).catch(()=>{m.textContent=nMsg({ok:false,reason:'unsupported'})})}
async function settings(){setTitle(t('settings'));const root=app;const [trs,recs,tfs]=await Promise.all([editions('translation'),audioEds(),editions('tafsir')]);if(app!==root)return;
 app.innerHTML=`<div class="form"><label>${t('uiLang')}<select id="s_ui"><option value="en">English</option><option value="ur" ${S.ui==='ur'?'selected':''}>اردو</option></select></label>
 <label>${t('tlang')}<select id="s_tlang">${PK.langOptions(PK.transLangs(trs),PK.langOfEdition(trs,S.trans),S.ui)}</select></label><label>${t('translator')}<select id="s_trans">${PK.translatorOptions(trs,PK.langOfEdition(trs,S.trans),S.trans,S.ui)}</select></label><label>${t('reciter')}<select id="s_reciter">${PK.reciterOptions(recs,S.reciter,S.ui)}</select></label><label>${t('tafsir')}<select id="s_tafsir">${opt(tfs,S.tafsir)}</select></label>
 ${audioBar('s')}<label>${t('size')} <input type="range" min="20" max="48" id="s_size" value="${S.size}"></label><div class="set-grp"><label class="ntf-ck"><input type="checkbox" id="s_dark" ${S.dark?'checked':''}> <span>${t('dark')}</span></label><label class="ntf-ck"><input type="checkbox" id="s_cont" ${S.continuous?'checked':''}> <span>${t('cont')}</span></label><label class="ntf-ck"><input type="checkbox" id="s_next" ${S.autoNext?'checked':''}> <span>${t('autoNext')}</span></label><label class="ntf-ck"><input type="checkbox" id="s_sa" ${S.surahAudio?'checked':''}> <span>${t('surahAudio')}</span></label></div><div class="row ntf-ck set-row" id="s_cust"><span class="grow">${S.ui==='ur'?'عبادات کے شارٹ کٹس<small>مثلاً حفظ ٹیسٹ لائیو</small>':'Ibadat shortcuts<small>e.g. Hifz Test Live</small>'}</span><button class="btn" id="s_custBtn" type="button">${S.ui==='ur'?'ترتیب دیں':'Customize'}</button></div>
 <label>${S.ui==='ur'?'مصحف رسم الخط':'Mushaf script'}<select id="s_script"><option value="uthmani">${S.ui==='ur'?'عثمانی':'Uthmani'}</option><option value="indopak" ${S.script==='indopak'?'selected':''}>${S.ui==='ur'?'انڈو پاک':'Indo-Pak'}</option></select></label>
 <label>${S.ui==='ur'?'لفظ بہ لفظ زبان':'Word-by-word language'}<select id="s_wbwLang"><option value="">${S.ui==='ur'?'خودکار':'Auto'}</option>${orderLangs(['en','ur','hi','bn','id','tr']).map(v=>`<option value="${v}" ${S.wbwLang===v?'selected':''}>${esc(langName(v,S.ui))}</option>`).join('')}</select></label>
 <div class="ntf-ck set-row set-aotd"><label class="grow"><input type="checkbox" id="s_aotd" ${S.aotd?'checked':''}> <span>${S.ui==='ur'?'روزانہ آیت کی اطلاع':'Daily Ayah notification'}</span></label><input type="time" id="s_aotdT" value="${S.aotdT||'07:00'}" aria-label="${S.ui==='ur'?'وقت':'Time'}" ${S.aotd?'':'disabled'}></div><small id="aMsg" class="muted"></small>
 ${ntfSection()}
</div>`;bindNtf();
 bindAudioBar('s');['script','wbwLang'].forEach(k=>$('#s_'+k).onchange=e=>{S[k]=e.target.value;save()});
 const aot=async()=>{S.aotd=$('#s_aotd').checked;$('#s_aotdT').disabled=!S.aotd;S.aotdT=$('#s_aotdT').value||'07:00';save();const r=await scheduleAotd();const u=S.ui==='ur';$('#aMsg').textContent=!S.aotd?(u?'روزانہ آیت کی اطلاع بند':'Daily ayah notification off'):r.ok?(u?`✓ روزانہ ${S.aotdT||'07:00'} بجے اطلاع آئے گی`:`✓ You'll be notified daily at ${S.aotdT||'07:00'}`):/denied/.test(r.reason||'')?(u?'اطلاع کی اجازت نہیں ملی — براؤزر کی ترتیبات میں اجازت دیں':'Notifications are blocked — allow them in your browser settings'):(u?'یہ ڈیوائس اطلاعات نہیں دکھا سکتی':'This device can’t show notifications')};$('#s_aotd').onchange=aot;$('#s_aotdT').onchange=aot;
 ['ui','trans','reciter','tafsir'].forEach(k=>$('#s_'+k).onchange=e=>{S[k]=e.target.value;if(k==='trans')trChanged();if(k==='reciter')S.reciterName=e.target.selectedOptions[0].dataset.en||'';save();applyUI();if(k==='ui')settings()});
 $('#s_tlang').onchange=e=>{S.trans=PK.defaultTranslator(trs,e.target.value)||S.trans;trChanged();settings()};
 (()=>{const b=document.getElementById('s_custBtn');if(b)b.onclick=()=>F.ibPicker()})();$('#s_size').oninput=e=>{S.size=+e.target.value;save();applyUI()};$('#s_dark').onchange=e=>{S.dark=e.target.checked;save();applyUI()};[['cont','continuous'],['next','autoNext'],['sa','surahAudio']].forEach(([id,k])=>$('#s_'+id).onchange=e=>{S[k]=e.target.checked;save()})}

// Each navigation renders into a fresh container, so a slow, stale render (e.g. a surah still loading) can never overwrite the newer screen.
async function route(){// iOS WebKit fires no focusout when the focused field is removed with the old page, so 'kb' (keyboard open: hides nav + player) stuck forever. A new page never has the keyboard open.
 try{const a=document.activeElement;if(a&&a!==document.body)a.blur?.()}catch{/* ignore */}document.body.classList.remove('kb');HL.leave();HA.leave();if(window.__rq)F.ruqyahLeave();if(window.__jz)F.janazahLeave();$('#sheet').hidden=true;try{GC.route(location.hash.replace(/^#\/?/,'').split('/'))}catch{/* analytics never breaks the app */}document.body.classList.remove('is-home','q-floating','mp-alt');const v=app=document.createElement('div');$('#app').replaceChildren(v);const p=location.hash.replace(/^#\/?/,'').split('/').map(decodeURIComponent);
 $('#back').style.visibility=p[0]?'visible':'hidden';
 const sec={hsearch:'hadith',haudio:'hadith',surah:'quran',juz:'quran',mushaf:'quran',search:'quran',bookmarks:'quran',notes:'quran',khatam:'quran',hifz:'quran',hifztest:'more',recite:'quran',progress:'more',qaida:'more',dict:'more',ruqyah:'more',kalimas:'more',janazah:'more',prayer:'ibadat',qibla:'ibadat',tracker:'ibadat',ramadan:'ibadat',calendar:'ibadat',tasbeeh:'ibadat',duas:'ibadat',zakat:'ibadat',mosques:'ibadat',names:'ibadat'}[p[0]]??p[0];if(sec!==PREV_SEC||window.__navTop)toTop();window.__navTop=false;PREV_SEC=sec;document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',('#/'+sec)===b.dataset.r||(!sec&&b.dataset.r==='#/')));
 const FR={offline:F.offline,kalimas:F.kalimas,janazah:F.janazah,qaida:()=>F.qaida(p[1],p[2]),quran:()=>home(),more:F.more,ibadat:F.ibadat,help:F.help,tasbeeh:F.tasbeeh,duas:()=>F.duas(p[1]||undefined,p[2]),names:()=>F.names(p[1]),tracker:F.tracker,khatam:F.khatam,mushaf:()=>F.mushaf(p[1]),notes:F.notes,calendar:()=>F.calendar(p[1]||0),ramadan:F.ramadan,zakat:F.zakat,mosques:F.mosques,hifz:F.hifz,hifztest:()=>F.hifzTest(p[1]),progress:F.progress,dict:()=>F.dict(p[1],p[2]),ruqyah:F.ruqyah};
 try{document.body.classList.remove('enter');void document.body.offsetWidth;document.body.classList.add('enter');
  if(NET.isOffline()&&/^(hadith|hsearch|haudio)$/.test(p[0])&&!mem[HAD+'/editions.json']){setTitle(t('hadith'));app.innerHTML=`<p class="card off-note" id="offNote">${offHadith()}</p>`}
  else if(FR[p[0]])await FR[p[0]]();else if(p[0]==='recite')p[1]==='review'?await weakPage():p[1]?(AUTOT=true,await reader(+p[1],p[2])):await tutorPage();else if(p[0]==='surah')await reader(+p[1],p[2]);else if(p[0]==='haudio')await hadithAudio(p[1],p[2],p[3]);else if(p[0]==='hsearch')await hadithSearch(p[1]||'bukhari',p[2]||'',p[3]);else if(p[0]==='hadith')p[2]==='n'?await hadithNo(p[1],p[3]):p[2]?await hadithSection(p[1],p[2]):p[1]?await hadithBook(p[1]):await hadithHome();
  else if(p[0]==='search')await search(p[1]||'');else if(p[0]==='bookmarks')bookmarks();else if(p[0]==='prayer')prayer();else if(p[0]==='qibla')qibla();else if(p[0]==='juz')p[1]?await juzReader(+p[1]):await home('juz');else if(p[0]==='settings'){await settings();app.insertAdjacentHTML('beforeend',`<p class="ver" id="ver">Quran Safar v${__APP_VERSION__}</p>`)}else await F.dashboard()}
 catch(e){if(v!==app)return;console.error(e);const hadith=/^(hadith|hsearch|haudio)$/.test(p[0]);
  v.innerHTML=NET.isOffline()&&(p[0]==='search'||hadith)?`<p class="card off-note" id="offNote">${p[0]==='search'?offSearch():offHadith()}</p>`:NET.isOffline()?`<p class="card off-note" id="offNote">${S.ui==='ur'?'یہ صفحہ اس فون میں محفوظ نہیں ہے۔ انٹرنیٹ آنے پر دوبارہ کھولیں۔':'This page is not saved on this phone. Open it again when you are online.'}</p>`:`<p class="muted c">${t('err')}</p><p class="c"><button class="btn" onclick="location.reload()">↻</button></p>`}
 PL.refresh().then(()=>{const e=$('#pPlace');if(e)e.textContent=placeName()}).catch(()=>{})}
F.init({app:()=>app,S,save,t,setTitle,loading,toast,weakDrill,resetModel:()=>RC?.resetModel?.(),j,arabic,transFor,surahs,dateCard,tick,pn,playUrl,startHifz,startHifzTest});
if('scrollRestoration' in history)history.scrollRestoration='manual';addEventListener('hashchange',route);NET.install();applyUI();route();
// v3.6.2 dates: refresh on app resume and at local midnight so the shown date is always today's (device clock + timezone).
let shownDay=dateKey(),midT=null;
function refreshDates(){const k=dateKey(),changed=k!==shownDay;shownDay=k;const now=new Date();
 document.querySelectorAll('[data-hij]').forEach(e=>{const h=PR.hijri(now,S.ui);e.textContent=h;e.hidden=!h;const sep=e.nextElementSibling;if(sep?.hasAttribute('data-hijsep'))sep.hidden=!h||!!sep.nextElementSibling?.hidden});
 document.querySelectorAll('[data-greg]').forEach(e=>{e.textContent=e.dataset.greg==='short'?gregText(now,S.ui,{weekday:'short',day:true,month:'short',year:true}):PR.greg(now,S.ui)});
 if(changed&&!document.getElementById('recite')&&/^#?\/?(calendar(\/-?\d+)?|ramadan|prayer|tracker)?\/?$/.test(location.hash))route()}
function armMidnight(){clearTimeout(midT);midT=setTimeout(()=>{refreshDates();armMidnight()},msToMidnight()+500)}
['visibilitychange','pageshow','focus','resume'].forEach(ev=>addEventListener(ev,()=>{if(!document.hidden){refreshDates();armMidnight()}}));
armMidnight();setInterval(()=>{if(!document.hidden&&dateKey()!==shownDay)refreshDates()},30000);
if(S.aotd&&(PR.isNative()||('Notification' in window&&Notification.permission==='granted')))scheduleAotd();
// Re-arm alerts on launch only if permission was already granted (no permission prompt without a user gesture).
if(Object.values(PR.P.alerts).some(Boolean)&&(PR.isNative()||('Notification' in window&&Notification.permission==='granted')))PR.schedule().catch(()=>{});
// Auto-update prayer location when the city or country changes (no tap). Skips a city the user picked and never re-prompts for permission.
// The visible page is patched in place — never a full route()/prayer()/qibla() rebuild, so there is no flicker.
function livePatchData(){const P=PR.P,ur=S.ui==='ur',T=(e,u)=>ur?u:e,now=new Date(),pt=PR.times(),nx=PR.next(),hs=PR.headerState(pt,now,nx);
 const FIVE=['fajr','dhuhr','asr','maghrib','isha'];let prev=null;for(const k of FIVE)if(pt[k]<=now)prev=pt[k];if(!prev)prev=PR.times(new Date(+now-864e5)).isha;
 let curK='isha';for(const k of PR.PRAYERS)if(pt[k]<=now)curK=k;const nextK=PR.PRAYERS.find(k=>pt[k]>now)||'fajr';
 const isMk=hs?.mode==='makrooh',heroAt=isMk?hs.until:nx?.time,heroFrom=isMk?hs.from:prev;
 const times={};for(const k of PR.PRAYERS)times[k]={text:PR.fmt(pt[k]),text12:PR.fmt12(pt[k]),past:pt[k]<=now&&k!==curK,at:+pt[k]};
 const mk={};if(document.querySelector('.ph-mk')){const ranges={sunrise:[pt.sunrise,new Date(+pt.sunrise+PR.MAKROOH.afterSunrise*6e4)],dhuhr:[new Date(+pt.dhuhr-PR.MAKROOH.beforeDhuhr*6e4),pt.dhuhr],maghrib:[new Date(+pt.maghrib-PR.MAKROOH.beforeMaghrib*6e4),pt.maghrib]};
  for(const[k,m]of Object.entries(ranges))mk[k]=`${PR.fmt12(m[0]).replace(/ [AP]M$/,'')}–${PR.fmt12(m[1])}`}
 let timetable=null;const tb=document.querySelector('.ph-tt tbody');if(tb){const n=tb.rows.length;timetable=[...Array(n)].map((_,i)=>{const d=new Date(+now+i*864e5),t=PR.times(d);return PR.PRAYERS.map(k=>PR.fmt(t[k]))})}
 let ramadan=null;if(document.querySelector('table.rt tbody')){const R=nextRamadan(new Date(),+P.hijriAdj||0);ramadan=R.days.map(({date})=>{const t=PR.times(date);return{fajr:PR.fmt12(t.fajr),maghrib:PR.fmt12(t.maghrib)}})}
 const q=QB.bearing(+P.lat,+P.lng),km=QB.distKm(+P.lat,+P.lng),dec=QB.declination(+P.lat,+P.lng),fj=hs&&hs.mode==='current';
 const badge=isMk?T('Makrooh time','مکروہ وقت'):fj?T('Current prayer','موجودہ نماز'):nx?T('Next prayer','اگلی نماز'):T('Now','اب')+' · '+pn(curK);
 let endAt=null;if(curK!=='sunrise'){const nk=curK==='isha'?'fajr':PR.PRAYERS[PR.PRAYERS.indexOf(curK)+1];const end=curK==='isha'?(pt.fajr>now?pt.fajr:PR.times(new Date(+now+864e5)).fajr):pt[nk];endAt=+end}
 return{place:placeName(),placeSub:placeSub(),times,currentKey:curK,nextKey:nextK,
  next:nx?{key:nx.key,name:pn(nx.key),timeText:PR.fmt12(nx.time),at:+nx.time}:null,
  hero:heroAt?{label:isMk?T('Makrooh time — avoid salah until','مکروہ وقت — نماز سے پرہیز، تک'):T(`${pn(nx.key)} starts in`,`${pn(nx.key)} شروع ہونے میں`),title:isMk?PR.fmt12(hs.until):pn(nx.key),timeText:isMk?'':PR.fmt12(nx.time),at:+heroAt,from:+heroFrom,makrooh:!!isMk,width:heroFrom&&heroAt?Math.max(0,Math.min(100,100*(now-heroFrom)/(heroAt-heroFrom))):0}:null,
  badge,endAt,makrooh:Object.keys(mk).length?mk:null,timetable,ramadan,
  qibla:document.getElementById('qf')?{place:placeName(),coords:`${(+P.lat).toFixed(2)}°, ${(+P.lng).toFixed(2)}°`,km:Math.round(km).toLocaleString('en'),bearing:`${q.toFixed(1)}°`,q,dec,
   note:T(`Qibla ${q.toFixed(1)}° clockwise from true north (shortest path to the Kaaba). Compass corrected for magnetic declination ${dec>=0?'+':''}${dec.toFixed(1)}°.`,`قبلہ حقیقی شمال سے گھڑی کی سمت ${q.toFixed(1)}° (کعبہ تک مختصر ترین راستہ)۔ کمپاس میں مقناطیسی انحراف ${dec>=0?'+':''}${dec.toFixed(1)}° درست کیا گیا ہے۔`)}:null,
  cityValue:P.src==='gps'?'':undefined}}
let pendingTimer=null;
function tryLivePatch(){if(busyForLiveUpdate(document,{hidden:document.hidden,active:document.activeElement})){if(!pendingTimer)pendingTimer=setTimeout(()=>{pendingTimer=null;tryLivePatch()},500);return{ok:false,reason:'busy'}}
 if(pendingTimer){clearTimeout(pendingTimer);pendingTimer=null}
 const r=patchLocationUI(document,livePatchData());
 if(window.__mqRefresh&&document.getElementById('ml'))window.__mqRefresh();
 if(document.querySelector('.cd'))tick();
 return{ok:true,...r}}
async function applyAutoLocation(){try{await reverseGeo()}catch{}try{await PL.refresh()}catch{}
 tryLivePatch();
 PR.schedule().catch(()=>{})}
startAutoLocation({onChange:applyAutoLocation});
// Re-arm on resume (plans cover 7 days; times shift with location) and let the service worker show anything missed while closed.
{let last=Date.now();addEventListener('visibilitychange',()=>{if(document.hidden)return;N.wake();if(Date.now()-last>6*36e5&&Object.values(PR.P.alerts).some(Boolean)&&!PR.isNative()&&'Notification' in window&&Notification.permission==='granted'){last=Date.now();PR.schedule().catch(()=>{})}})}
if('serviceWorker' in navigator&&navigator.serviceWorker&&import.meta.env.PROD){const had=!!navigator.serviceWorker.controller;let reloaded=false;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!reloaded&&navigator.onLine!==false){reloaded=true;location.reload()}});
 addEventListener('load',()=>navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js',{updateViaCache:'none'}).then(r=>{r.update().catch(()=>{});navigator.serviceWorker.ready.then(x=>{try{(x.active||navigator.serviceWorker.controller)?.postMessage('fill')}catch{/* ignore */}}).catch(()=>{});document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{})})}).catch(()=>{}))}
// iOS keyboard: hide nav while typing so it can't be pushed up by the keyboard
const isField=e=>e&&e.matches?.('input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select');
document.addEventListener('focusin',e=>{if(isField(e.target))document.body.classList.add('kb')});document.addEventListener('focusout',()=>setTimeout(()=>{if(!isField(document.activeElement))document.body.classList.remove('kb')},50));
addEventListener('pageshow',()=>{if(!isField(document.activeElement))document.body.classList.remove('kb')});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!isField(document.activeElement))document.body.classList.remove('kb')});
export const VERSION=__APP_VERSION__;
// Debug overlay: tap the version line 5× (More/Settings) to show real viewport numbers the user can screenshot.
let dbgTaps=0,dbgT;document.addEventListener('click',e=>{if(!e.target.closest('#ver'))return;clearTimeout(dbgT);dbgT=setTimeout(()=>dbgTaps=0,1500);if(++dbgTaps>=5){dbgTaps=0;showDebug()}});
export function showDebug(){document.getElementById('dbg')?.remove();const mk=c=>{const d=document.createElement('div');d.className=c;document.body.append(d);return d};const p=[mk('vh-probe'),mk('lvh-probe'),mk('svh-probe'),mk('sa-probe')];
 const sa=getComputedStyle(p[3]),r=q=>Math.round(document.querySelector(q)?.getBoundingClientRect().bottom??-1),vv=window.visualViewport;
 const mode=['standalone','fullscreen','minimal-ui','browser'].find(m=>matchMedia(`(display-mode: ${m})`).matches)||'?';
 const txt=`Quran Safar v${__APP_VERSION__}\ndisplay-mode: ${mode}  navigator.standalone: ${navigator.standalone}\ninnerHeight: ${innerHeight}  innerWidth: ${innerWidth}\nvisualViewport: ${vv?Math.round(vv.height)+' (offsetTop '+Math.round(vv.offsetTop)+')':'n/a'}\nscreen: ${screen.width}x${screen.height}  avail: ${screen.availHeight}  dpr: ${devicePixelRatio}\ndocEl.clientHeight: ${document.documentElement.clientHeight}  body.bottom: ${r('body')}\n100vh: ${Math.round(p[0].offsetHeight)}  100lvh: ${Math.round(p[1].offsetHeight)}  100svh: ${Math.round(p[2].offsetHeight)}\nsafe-area t/r/b/l: ${sa.paddingTop} ${sa.paddingRight} ${sa.paddingBottom} ${sa.paddingLeft}\nnav.bottom: ${r('nav')}  app.bottom: ${r('#app')}  header.bottom: ${r('header')}\nUA: ${navigator.userAgent}`;
 p.forEach(x=>x.remove());const d=document.createElement('div');d.id='dbg';d.innerHTML='<button>✕</button>';d.append(document.createTextNode(txt));d.querySelector('button').onclick=()=>d.remove();document.body.append(d);return txt}
// Small "Install app" banner in iOS Safari (not installed yet).
{const ua=navigator.userAgent,iOS=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1),saf=/Safari\//.test(ua)&&!/CriOS|FxiOS|EdgiOS|OPiOS|GSA\/|FBAN|FBAV|Instagram|WhatsApp|Grok/.test(ua);
 const sa=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 if(iOS&&saf&&!sa&&!localStorage.getItem('instBanner')){const b=document.createElement('div');b.id='instBanner';b.innerHTML=`<img src="${import.meta.env.BASE_URL}icon-192.png" alt="" width="36" height="36"><span><b>${S.ui==='ur'?'قرآن سفر انسٹال کریں':'Install Quran Safar'}</b><small>${S.ui==='ur'?'ہوم اسکرین پر شامل کریں':'Add it to your Home Screen'}</small></span><a class="btn" href="${import.meta.env.BASE_URL}install/">${S.ui==='ur'?'طریقہ':'How'}</a><button aria-label="Dismiss">✕</button>`;b.querySelector('button').onclick=()=>{localStorage.setItem('instBanner','1');b.remove()};document.body.append(b)}}
GC.startup();
// v2.4.1: shell is position:fixed inset:0 in CSS — never sized from JS (iOS standalone under-reports innerHeight).

// iPhone Duo layout (QUR-10): the Home location is centred in the prayer card's top bar.
// Cap its width so a long city name ends in an ellipsis instead of running into the badge beside it,
// while the badge and an equal empty space on the other side keep the location truly centred.
{
 const fit=()=>{for(const top of document.querySelectorAll('.pcard .pc-top')){const badge=top.querySelector('.pc-badge'),loc=top.querySelector('.pc-loc');if(!badge||!loc)continue;
  const gap=parseFloat(getComputedStyle(top).columnGap)||0,bw=badge.getBoundingClientRect().width;
  const max=Math.max(40,Math.floor(top.clientWidth-2*(bw+gap)));const px=max+'px';if(loc.style.maxWidth!==px)loc.style.maxWidth=px}};
 let q=false;const schedule=()=>{if(q)return;q=true;requestAnimationFrame(()=>{q=false;fit()})};
 const ro=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;
 const seen=new WeakSet();
 const watch=()=>{for(const top of document.querySelectorAll('.pcard .pc-top')){if(seen.has(top))continue;seen.add(top);ro?.observe(top);const b=top.querySelector('.pc-badge');if(b)ro?.observe(b)}}
 const all=()=>{watch();schedule()};
 new MutationObserver(all).observe(document.documentElement,{childList:true,subtree:true,characterData:true});
 addEventListener('resize',schedule);document.fonts?.ready.then(schedule);
 all();
}

startDuoLayout();
