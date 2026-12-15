const C='qsafar-v106'; // bump on every release
// v104/v105 (home-screen self-repair; v105: the offline data is filled right after the first visit): a page must never come up blank because of this worker.
//  - Page loads (navigations) go straight to the network with the browser's own request; the cache is only
//    used when the network fails, and if there is nothing cached a small "Reload" page is shown instead of a blank screen.
//  - Hashed build files (assets/*) are immutable: cache-first. Every older build's files are kept on the server.
//  - Install only caches a small core and can never fail; the offline Quran text is filled in the background later.
//  - On activate every older qsafar-* cache is deleted and open pages are taken over.
//  - Any unexpected error inside the fetch handler falls back to the browser's normal network load.
const EDS=['ar','en.sahih','ur.jalandhry','ur.kanzuliman'];
const SHELL0=['./fonts/fraunces-la.woff2','./fonts/fraunces-lx.woff2','./fonts/dmsans-la.woff2','./fonts/dmsans-lx.woff2','./fonts/amiriquran-ar.woff2','./fonts/amiriquran-la.woff2','./fonts/amiri-ar.woff2','./fonts/schehera-ar.woff2','./fonts/nastaliq-ar.woff2','./','./index.html','./offline/rukus.json','./manifest.webmanifest','./icon.svg','./icon-192.png','./offline/surahs.json','./offline/cities.json','./offline/ed.json','./offline/translations.json','./offline/x/duas.json','./offline/x/hisn.json','./offline/x/names.json','./offline/x/dict.json','./offline/x/dict-idx.json','./offline/x/pages.json','./offline/x/muslim-map.json','./icon-512.png','./icon-maskable-512.png','./favicon-32.png','./apple-touch-icon.png','./vad/silero16k.bin','./img/st-ayah.webp','./img/st-dua.webp','./img/st-names.webp','./img/st-tasbeeh.webp','./img/st-ramadan.webp','./fonts/amiri-la.woff2','./fonts/amiri-lx.woff2','./fonts/nastaliq-la.woff2','./fonts/nastaliq-lx.woff2','./fonts/schehera-la.woff2','./fonts/schehera-lx.woff2'];
const CORE=['./','./index.html','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png','./apple-touch-icon.png','./favicon-32.png'];
const SHELL=[...SHELL0,...EDS.flatMap(e=>Array.from({length:114},(_,i)=>`./offline/s/${e}/${i+1}.json`)),...Array.from({length:114},(_,i)=>`./offline/tj/${i+1}.json`)];
// v106c: the offline Quran text and tajweed data as ONE packed file (offline/textpack.bin), saved in a single quick download.
async function unpackText(c){try{const have=await Promise.all(['./offline/s/ar/114.json','./offline/tj/114.json'].map(u=>c.match(u)));if(have[0]&&have[1])return;
 const r=await fetch('./offline/textpack.bin');if(!r.ok)return;const d=new Uint8Array(await r.arrayBuffer());if(String.fromCharCode(d[0],d[1],d[2],d[3])!=='QSP1')return;
 const v=new DataView(d.buffer,d.byteOffset,d.byteLength),n=v.getUint32(4,true);let o=8;const jobs=[];
 for(let i=0;i<n;i++){const pl=v.getUint16(o,true);o+=2;let p='';for(let k=0;k<pl;k++)p+=String.fromCharCode(d[o+k]);o+=pl;const l=v.getUint32(o,true);o+=4;const body=d.slice(o,o+l);o+=l;jobs.push(c.put('./'+p,new Response(body,{headers:{'content-type':'application/json'}})))}
 await Promise.all(jobs)}catch{}}
const settle=(c,list)=>Promise.all(list.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})));
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(async c=>{await Promise.all([unpackText(c),settle(c,CORE)]);await settle(c,[...await appAssets(),'./adhan.wav']);await settle(c,SHELL)}).catch(()=>{}))});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting();if(e.data==='fill')e.waitUntil(fill())}); // the page asks for the offline data right after its first load, so offline works after ONE visit
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
 try{if(self.registration.navigationPreload)await self.registration.navigationPreload.disable()}catch{}
 try{const k=await caches.keys();await Promise.all(k.filter(x=>x!==C&&x.startsWith('qsafar-')&&x!==AUDIO).map(x=>caches.delete(x)))}catch{}
 try{await self.clients.claim()}catch{}
 try{await fill()}catch{}})())}); // v106: save the app for offline use as soon as it is installed
// Background fill of the offline data (fonts, Quran text, tajweed). Runs once per worker, never blocks a response.
let filling=null;
// The app's own build files (entry script, styles, lazy chunks) listed from the live index.html, so a first-time visitor can start the app offline too.
async function appAssets(){try{const h=await(await fetch('./index.html',{cache:'no-store'})).text();const out=new Set();
 for(const m of h.matchAll(/(?:src|href)="([^"]*?assets\/[^"]+)"/g))out.add('./assets/'+m[1].split('/assets/').pop());
 const entry=[...out].find(u=>/\.js$/.test(u));if(entry){const js=await(await fetch(entry)).text();for(const m of js.matchAll(/["'\x60](?:\.\/|assets\/)([\w.-]+-[\w-]{6,}\.(?:js|css))["'\x60]/g))out.add('./assets/'+m[1])}
 return [...out]}catch{return []}}
const fill=()=>filling||(filling=caches.open(C).then(async c=>{await unpackText(c);const have=new Set((await c.keys()).map(q=>q.url));const todo=[...await appAssets(),...SHELL].filter(u=>!have.has(new URL(u,self.registration.scope).href));for(let i=0;i<todo.length;i+=8)await Promise.all(todo.slice(i,i+8).map(u=>c.add(u).catch(()=>{})))}).catch(()=>{}).finally(()=>{filling=null}));
const OFFLINE='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#1B2118"><title>Quran Safar</title></head><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#1B2118;color:#fff;font:16px/1.5 -apple-system,system-ui,sans-serif;text-align:center"><div style="padding:24px"><h2 style="margin:0 0 8px">Quran Safar</h2><p>Could not load. Please check the internet and tap Reload.<br>\u0627\u0646\u0679\u0631\u0646\u06cc\u0679 \u0686\u06cc\u06a9 \u06a9\u0631\u06cc\u06ba \u0627\u0648\u0631 Reload \u062f\u0628\u0627\u0626\u06cc\u06ba\u06d4</p><button onclick="location.reload()" style="font-size:18px;padding:12px 28px;border-radius:12px;border:0;background:#2f6f4f;color:#fff">Reload</button></div></body></html>';
const OFFLINE_NO=OFFLINE.replace(/<button onclick[^>]*>Reload<\/button>/,'').replace('Could not load. Please check the internet and tap Reload.','No internet connection. This app is not saved on this phone yet. Connect to the internet and open it once.').replace('\u0627\u0646\u0679\u0631\u0646\u06cc\u0679 \u0686\u06cc\u06a9 \u06a9\u0631\u06cc\u06ba \u0627\u0648\u0631 Reload \u062f\u0628\u0627\u0626\u06cc\u06ba\u06d4','انٹرنیٹ کنیکشن نہیں ہے۔ انٹرنیٹ آنے پر ایپ ایک بار کھولیں۔');
const offlinePage=()=>new Response(self.navigator&&self.navigator.onLine===false?OFFLINE_NO:OFFLINE,{status:200,headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}});
const put=(key,res)=>{caches.open(C).then(c=>c.put(key,res)).catch(()=>{})};
const cached=async(...keys)=>{try{const c=await caches.open(C);for(const k of keys){const h=await c.match(k,{ignoreSearch:true,ignoreVary:true});if(h)return h}}catch{}try{for(const k of keys){const h=await caches.match(k,{ignoreSearch:true,ignoreVary:true});if(h)return h}}catch{}return null};
// Safari refuses a page response that went through redirects; give it a clean copy.
const clean=async res=>res.redirected?new Response(await res.blob(),{status:res.status,statusText:res.statusText,headers:res.headers}):res;
// v106: a page load is answered from the network, but never left hanging. If the network fails, or does not answer within
// 3 s (dead signal, captive portal, very slow link), the saved copy of the app is served instead, quickly.
// v106: only the app page itself may be saved as (or served as) the offline copy. A navigation to another file in the scope
// (e.g. opening the manifest or a script directly) must not overwrite the saved app page.
const isHtml=res=>/text\/html/i.test(res.headers.get('content-type')||'');
const isAppPage=u=>{const sc=new URL(self.registration.scope).pathname;return u.pathname===sc||u.pathname===sc+'index.html'};
async function savedIndex(){for(const k of ['./','./index.html']){const h=await cached(k);if(h&&isHtml(h))return h}return null}
const NET_WAIT=3000;
async function page(r){
 const net=fetch(r).then(async res=>{if(res.ok&&isHtml(res)&&isAppPage(new URL(r.url)))put('./index.html',res.clone());return clean(res)});
 net.catch(()=>{});
 const saved=await savedIndex();
 if(!saved){try{return await net}catch{return offlinePage()}}
 let timer;const timeout=new Promise(ok=>{timer=setTimeout(()=>ok(null),NET_WAIT)});
 try{const res=await Promise.race([net,timeout]);clearTimeout(timer);
  if(res&&res.ok)return res;
  return saved}
 catch{clearTimeout(timer);return saved}}
async function hashed(r){const h=await cached(r);if(h)return h;const res=await fetch(r);if(res.ok)put(r,res.clone());return res}
async function appFile(r){
 try{const res=await fetch(r,{cache:'no-store'});if(res.ok){put(r,res.clone());return res}return (await cached(r))||res}
 catch{return (await cached(r))||Response.error()}}

// ---- v106: offline audio ----
// Audio that is played (surah files, ayah clips, the adhan) is saved in its own cache, which app updates never delete.
// Safari asks for audio in pieces (Range requests), so a saved file is cut into the requested piece and answered with 206.
const AUDIO='qs-audio';
const AUDIO_HOSTS=/(^|\.)(quranicaudio\.com|everyayah\.com|islamic\.network|mp3quran\.net|huggingface\.co|hf\.co)$/;
const isAudio=u=>(u.origin===location.origin&&/\/adhan\.wav$/.test(u.pathname))||(AUDIO_HOSTS.test(u.hostname)&&/\.(mp3|m4a|wav|ogg)$/.test(u.pathname));
const keyOf=u=>{const x=new URL(u);x.search='';x.hash='';return x.href};
async function audioMatch(u){try{const c=await caches.open(AUDIO);return await c.match(keyOf(u),{ignoreVary:true})}catch{return undefined}}
async function ranged(res,range){
 const buf=await res.arrayBuffer(),size=buf.byteLength;const type=res.headers.get('content-type')||'audio/mpeg';
 const m=/bytes=(\d*)-(\d*)/.exec(range||'');
 if(!m||(!m[1]&&!m[2]))return new Response(buf,{status:200,headers:{'content-type':type,'content-length':String(size),'accept-ranges':'bytes'}});
 let start,end;
 if(!m[1]){start=Math.max(0,size-(+m[2]));end=size-1}else{start=+m[1];end=m[2]?Math.min(+m[2],size-1):size-1}
 if(start>=size||start>end)return new Response(null,{status:416,headers:{'content-range':'bytes */'+size}});
 const part=buf.slice(start,end+1);
 return new Response(part,{status:206,headers:{'content-type':type,'content-length':String(part.byteLength),'content-range':'bytes '+start+'-'+end+'/'+size,'accept-ranges':'bytes'}})}
async function audioFetch(r,u){
 const hit=await audioMatch(u.href);
 if(hit)return ranged(hit,r.headers.get('range'));
 try{const res=await fetch(u.href,{mode:'cors',credentials:'omit'});
  if(res.ok&&res.status===200){const copy=res.clone();caches.open(AUDIO).then(c=>c.put(keyOf(u.href),copy)).catch(()=>{});return ranged(res,r.headers.get('range'))}
  return fetch(r)}
 catch{try{return await fetch(r)}catch{return new Response(null,{status:504,statusText:'offline'})}}}
self.addEventListener('fetch',e=>{try{handle(e)}catch{/* let the browser load it normally */}});
function handle(e){const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 if(r.mode==='navigate'){if(u.origin!==location.origin)return;e.respondWith(page(r));e.waitUntil(new Promise(ok=>setTimeout(ok,3000)).then(fill));return}
 if(/\/models\/(qs-asr-base|qs-ctc)\//.test(u.pathname))return; // speech model (~19 MB): straight from the network; the tutor worker caches it itself (never a second copy here)
 if(isAudio(u)){e.respondWith(audioFetch(r,u));return} // v106: saved audio, with Range support
 if(/(^|\.)(huggingface\.co|hf\.co)$/.test(u.hostname))return; // other remote files from HF
 if(/\/models\/rt\//.test(u.pathname)){e.respondWith(caches.open('qs-asr-rt').then(async c=>(await c.match(r,{ignoreVary:true}))||fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res})).catch(()=>fetch(r)));return} // recognizer runtime: cache-first
 if(/\/vad\/[^/]+\.bin$/.test(u.pathname)){e.respondWith(caches.open(C).then(async c=>(await c.match(r,{ignoreVary:true}))||fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res})).catch(()=>fetch(r)));return} // voice-activity weights: cache-first
 if(/\/qaida\/[^/]+\.mp3$/.test(u.pathname)&&!r.headers.has('range')){e.respondWith(caches.open(C).then(async c=>(await c.match(r,{ignoreVary:true}))||fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res})).catch(()=>fetch(r)));return} // Qaida letter clips: cache-first (fetched whole, so they work offline)
 if(/\.(mp3|ogg|wav)$/.test(u.pathname)||r.headers.has('range'))return; // media streams bypass cache
 if(u.origin===location.origin&&/\/sw\.js$/.test(u.pathname))return;
 // Hashed build files never change: cache-first (older builds' files stay on the server too).
 if(u.origin===location.origin&&/\/assets\/[^/]+-[\w-]{6,}\.(js|css)$/.test(u.pathname)){e.respondWith(hashed(r));return}
 // Other app files (HTML/JS/CSS/manifest): network-first so a new release is picked up immediately; cache only as fallback.
 if(u.origin===location.origin&&(/\.(html|js|css|webmanifest)$/.test(u.pathname)||u.pathname.endsWith('/'))){e.respondWith(appFile(r));return}
 if(/photon\.komoot|nominatim\.openstreetmap|overpass|maps\.mail\.ru/.test(u.host))return; // live mosque lookups: never served from the SW cache (the app keeps its own TTL cache)
 // Timing data of the continuous recitation (needed to play a saved surah offline) is kept in the audio cache, which updates never delete.
 if(/chapter_recitations|ayat_timing/.test(u.href)){e.respondWith((async()=>{const c=await caches.open(AUDIO);try{const res=await fetch(r);if(res.ok){c.put(r.url,res.clone()).catch(()=>{});return res}return (await c.match(r.url,{ignoreVary:true}))||res}catch{return (await c.match(r.url,{ignoreVary:true}))||Response.error()}})());return}
 const api=/alquran\.cloud|jsdelivr|quran\.com|overpass/.test(u.host);
 // API: network-first (fresh), cache fallback. App assets/fonts/bundled data: cache-first + background refresh.
 if(api){e.respondWith(caches.open(C).then(c=>fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}).catch(()=>c.match(r,{ignoreVary:true}).then(h=>h||Response.error()))));return}
 e.respondWith(caches.open(C).then(async c=>{const hit=await c.match(r,{ignoreVary:true});const net=fetch(r).then(res=>{if(res.ok||res.type==='opaque')c.put(r,res.clone());return res}).catch(()=>hit||Response.error());return hit||net}).catch(()=>fetch(r)))}
// ---- Local notifications: the app saves the plan in IndexedDB; we show whatever became due whenever this worker wakes ----
const NDB=()=>new Promise((res,rej)=>{const r=indexedDB.open('qs-notify',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const nGet=async k=>{const d=await NDB();return new Promise((res,rej)=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})};
const nSet=async(k,v)=>{const d=await NDB();return new Promise((res,rej)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>res();t.onerror=()=>rej(t.error)})};
let nBusy=null,nLast=0;
async function catchUp(){const now=Date.now();nLast=now;const plans=(await nGet('plans'))||{},shown=(await nGet('shown'))||{};let ch=false;
 for(const [g,items] of Object.entries(plans))for(const x of items||[]){const grace=x.grace||30*6e4;if(x.at<=now&&now-x.at<grace&&!shown[x.id]){shown[x.id]=now;ch=true;
  await self.registration.showNotification(x.title,{body:x.body,tag:x.id,icon:'./icon-192.png',badge:'./favicon-32.png',lang:x.lang,dir:x.dir,timestamp:x.at,data:{url:x.url||'./',g,id:x.id}})}}
 for(const k in shown)if(now-shown[k]>3*864e5){delete shown[k];ch=true}
 if(ch)await nSet('shown',shown)}
const nCheck=()=>nBusy||(nBusy=catchUp().catch(()=>{}).finally(()=>{nBusy=null}));
self.addEventListener('periodicsync',e=>{if(e.tag==='qs-notify')e.waitUntil(nCheck())});
self.addEventListener('message',e=>{if(e.data&&e.data.type==='qs-check')e.waitUntil(nCheck())});
self.addEventListener('activate',e=>e.waitUntil(nCheck()));
self.addEventListener('fetch',e=>{if(Date.now()-nLast>6e4)e.waitUntil(nCheck())});
// Ready for a push server later: a push either carries a notification ({title,body,url}) or just wakes us ({type:'check'}).
self.addEventListener('push',e=>{let d;try{d=e.data?e.data.json():{}}catch{d={}}
 e.waitUntil(d.title?self.registration.showNotification(d.title,{body:d.body||'',tag:d.tag,icon:'./icon-192.png',badge:'./favicon-32.png',data:{url:d.url||'./'}}).then(nCheck):nCheck())});
self.addEventListener('notificationclick',e=>{e.notification.close();const url=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{const c=cs.find(c=>c.url.startsWith(self.registration.scope));if(c){c.focus();if(c.url!==url&&'navigate' in c)return c.navigate(url).catch(()=>{})}else return self.clients.openWindow(url)}))});
