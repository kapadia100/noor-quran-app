// v106: "Download for offline" (More). Saves Quran recitation audio on the phone so it plays with no internet.
// The files live in the 'qs-audio' cache, the same one the service worker fills with audio that is played. App updates never delete it.
import {AYAH_COUNTS} from './lib.js';
import * as FL from './flow.js';
import * as SN from './stitch-net.js';

export const AUDIO_CACHE='qs-audio';
const META='qsAudioMeta'; // {reciter:{surah:{bytes,files,at}}}
const base=r=>String(r||'').replace(/-\d+$/,'');
const p3=n=>String(n).padStart(3,'0');

const meta=()=>{try{return JSON.parse(localStorage.getItem(META)||'{}')}catch{return {}}};
const saveMeta=m=>{try{localStorage.setItem(META,JSON.stringify(m))}catch{/* ignore */}};
const supported=typeof caches!=='undefined';

/** Where the audio of one surah comes from, in the same order the player uses. */
async function sources(reciter,s){
 const r=base(reciter),out={files:[],meta:[]};
 const id=FL.chapterId(r),mq=FL.mp3qOf(r);
 if(id){const u='https://api.quran.com/api/v4/chapter_recitations/'+id+'/'+s+'?segments=true';
  try{const res=await fetch(u);if(res.ok){const d=await res.clone().json();const url=d?.audio_file?.audio_url;if(url){out.files.push(url);out.meta.push([u,res])}}}catch{/* fall through to clips */}}
 else if(mq){out.files.push(FL.mp3qUrl(mq[1],s));out.meta.push(['https://www.mp3quran.net/api/v3/ayat_timing?surah='+s+'&read='+mq[0],null])}
 if(!out.files.length||SN.has(r)){
  if(SN.has(r)){const n=AYAH_COUNTS[s-1];const set=new Set();
   if(s!==1&&s!==9)set.add(SN.clipUrl(r,1,1));
   for(let a=1;a<=n;a++)set.add(SN.clipUrl(r,s,a));
   out.files.push(...set)}
  else if(!out.files.length){ // reciter with no clip set: the per-ayah files listed by the audio service
   try{const d=await(await fetch('https://api.alquran.cloud/v1/surah/'+s+'/'+r)).json();for(const a of d.data.ayahs)out.files.push(a.audio)}catch{/* nothing */}}}
 out.files=[...new Set(out.files)];
 return out}

async function put(url,res){const c=await caches.open(AUDIO_CACHE);await c.put(url,res)}
async function has(url){try{const c=await caches.open(AUDIO_CACHE);return !!(await c.match(url))}catch{return false}}

/** Download one surah. onBytes(n) is called as data arrives. Returns bytes saved. */
export async function downloadSurah(reciter,s,{signal,onBytes}={}){
 if(!supported)throw new Error('no cache');
 const src=await sources(reciter,s);if(!src.files.length)throw new Error('no audio');
 let bytes=0,files=0;
 for(const [u,res] of src.meta){try{const r=res||await fetch(u);if(r&&r.ok)await put(u,r.clone())}catch{/* timings are optional: clips still play */}}
 for(const u of src.files){
  if(signal?.aborted)throw new DOMException('stopped','AbortError');
  if(await has(u)){const r=await(await caches.open(AUDIO_CACHE)).match(u);bytes+=(await r.clone().blob()).size;files++;continue}
  const r=await fetch(u,{mode:'cors',credentials:'omit',signal});
  if(!r.ok)throw new Error('audio '+r.status);
  const b=await r.blob();bytes+=b.size;files++;
  await put(u,new Response(b,{status:200,headers:{'content-type':r.headers.get('content-type')||'audio/mpeg','content-length':String(b.size)}}));
  onBytes?.(b.size)}
 const m=meta();(m[base(reciter)]??={})[s]={bytes,files,at:Date.now(),urls:src.files};saveMeta(m);
 return bytes}

export async function deleteSurah(reciter,s){
 const r=base(reciter),m=meta();
 const src=await sources(r,s).catch(()=>({files:[]}));
 const c=await caches.open(AUDIO_CACHE);
 // a clip can be shared (the Bismillah clip 1:1 is used by every surah): only delete files no other saved surah needs
 const keep=new Set();
 for(const [ss] of Object.entries(m[r]||{})){if(+ss===+s)continue;const o=await sources(r,+ss).catch(()=>({files:[]}));o.files.forEach(u=>keep.add(u))}
 for(const u of src.files)if(!keep.has(u))await c.delete(u);
 if(m[r]){delete m[r][s];if(!Object.keys(m[r]).length)delete m[r]}saveMeta(m)}

export async function deleteReciter(reciter){const r=base(reciter);for(const s of Object.keys(meta()[r]||{}))await deleteSurah(r,+s)}

/** Which surahs of a reciter are saved (downloaded here, or fully saved by playing). */
export function savedSurahs(reciter){return Object.keys(meta()[base(reciter)]||{}).map(Number).sort((a,b)=>a-b)}
export function savedReciters(){return Object.keys(meta())}

const clipFolder=r=>{const m=SN.clipUrl(r,1,1).match(/\/data\/([^/]+)\//);return m?m[1]:null};
/** Is this surah playable offline? Downloaded, or its audio was saved when it was played. Works without network. */
export async function surahAvailable(reciter,s){
 const r=base(reciter);s=+s;if(savedSurahs(r).includes(s))return true;
 try{const c=await caches.open(AUDIO_CACHE);const urls=(await c.keys()).map(k=>k.url);
  const folder=clipFolder(r);
  if(folder&&urls.some(u=>u.includes('/'+folder+'/'+p3(s)+'001.mp3')))return true;
  const mq=FL.mp3qOf(r);if(mq&&urls.some(u=>u.includes('/'+mq[1]+'/'+p3(s)+'.mp3')))return true;
  if(FL.chapterId(r)){const pre='https://api.quran.com/api/v4/chapter_recitations/'+FL.chapterId(r)+'/'+s;
   for(const u of urls)if(u.startsWith(pre)){try{const d=await (await c.match(u)).json();const a=d&&d.audio_file&&d.audio_file.audio_url;if(a&&urls.includes(a))return true}catch{/* ignore */}}}
  return false}catch{return false}}

export async function usage(){
 let bytes=0,files=0;
 try{const c=await caches.open(AUDIO_CACHE);for(const k of await c.keys()){const r=await c.match(k);files++;bytes+=+(r.headers.get('content-length')||0)||(await r.clone().blob()).size}}catch{/* ignore */}
 let quota=0,used=0;try{const e=await navigator.storage?.estimate?.();quota=e?.quota||0;used=e?.usage||0}catch{/* ignore */}
 return {bytes,files,quota,used}}

export const fmtSize=b=>b>=1e9?(b/1e9).toFixed(2)+' GB':b>=1e6?(b/1e6).toFixed(1)+' MB':Math.max(1,Math.round(b/1e3))+' KB';

export async function persist(){try{return await navigator.storage?.persist?.()}catch{return false}}

/** Rough size of one surah / a whole reciter, for the warning before a big download (measured averages). */
export function estimate(reciter,surahs){const r=base(reciter);
 // v106: measured averages per ayah. A download saves the continuous surah file (when the reciter has one) AND the ayah clips
 // (when the reciter has a clip set), because ayah-by-ayah play and repeat use the clips.
 const kb=+((SN.has(r)?SN.clipUrl(r,1,1):'')||'').match(/_(\d+)kbps/i)?.[1]||128;
 let perAyah=0;if(FL.chapterId(r)||FL.mp3qOf(r)||!SN.has(r))perAyah+=270000;if(SN.has(r))perAyah+=Math.round(275000*kb/128);
 return surahs.reduce((t,s)=>t+AYAH_COUNTS[s-1]*perAyah,0)}
