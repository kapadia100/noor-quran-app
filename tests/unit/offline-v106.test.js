import {describe,it,expect} from 'vitest';
import fs from 'node:fs';
const sw=fs.readFileSync(new URL('../../public/sw.js',import.meta.url),'utf8');
const html=fs.readFileSync(new URL('../../index.html',import.meta.url),'utf8');
describe('v106 offline',()=>{
 it('cache is qsafar-v106 and the audio cache is never deleted on activate',()=>{
  expect(sw).toContain("const C='qsafar-v106'");
  expect(sw).toMatch(/x!==C&&x\.startsWith\('qsafar-'\)&&x!==AUDIO/);
 });
 it('installs the app scripts and fills the offline data right away',()=>{
  expect(sw).toMatch(/install[\s\S]{0,200}appAssets\(\)/);
  expect(sw).toMatch(/claim\(\)\}catch\{\}\s*try\{await fill\(\)/);
 });
 it('finds the app scripts when the site is served under /noor-quran-app/',()=>{
  const re=/(?:src|href)="([^"]*?assets\/[^"]+)"/g;
  const html='<script type="module" crossorigin src="/noor-quran-app/assets/index-A.js"></script><link rel="stylesheet" href="/noor-quran-app/assets/index-B.css">';
  const got=[...html.matchAll(re)].map(m=>'./assets/'+m[1].split('/assets/').pop());
  expect(got).toEqual(['./assets/index-A.js','./assets/index-B.css']);
  expect(sw).toContain('([^"]*?assets\\/[^"]+)');
 });
 it('serves the saved app when a page load hangs for 3 s',()=>{
  expect(sw).toContain('const NET_WAIT=3000');
  expect(sw).toContain('Promise.race([net,timeout])');
 });
 it('only the app page is saved as the offline copy',()=>{
  expect(sw).toContain('isHtml(res)&&isAppPage(');
  expect(sw).toContain('const saved=await savedIndex()');
 });
 it('saves every font for offline use',()=>{
  for(const f of ['amiri-la','amiri-lx','nastaliq-la','nastaliq-lx','schehera-la','schehera-lx'])expect(sw).toContain('./fonts/'+f+'.woff2');
 });
 it('answers Range requests for saved audio with 206',()=>{
  expect(sw).toContain('status:206');
  expect(sw).toContain('if(isAudio(u)){e.respondWith(audioFetch(r,u));return}');
  // run ranged() from the worker source on a fake cached file
  const src=sw.slice(sw.indexOf('async function ranged'),sw.indexOf('async function audioFetch'));
  const ranged=new Function(src+';return ranged')();
  const file=new Response(new Uint8Array(1000).map((_,i)=>i%256),{headers:{'content-type':'audio/mpeg'}});
  return (async()=>{
   let r=await ranged(file.clone(),'bytes=100-199');expect(r.status).toBe(206);expect(r.headers.get('content-range')).toBe('bytes 100-199/1000');expect((await r.arrayBuffer()).byteLength).toBe(100);
   r=await ranged(file.clone(),'bytes=900-');expect(r.headers.get('content-range')).toBe('bytes 900-999/1000');
   r=await ranged(file.clone(),'bytes=-50');expect(r.headers.get('content-range')).toBe('bytes 950-999/1000');
   r=await ranged(file.clone(),'bytes=0-');expect(r.status).toBe(206);expect((await r.arrayBuffer()).byteLength).toBe(1000);
   r=await ranged(file.clone(),'bytes=5000-');expect(r.status).toBe(416);
   r=await ranged(file.clone(),null);expect(r.status).toBe(200);expect((await r.arrayBuffer()).byteLength).toBe(1000);
  })();
 });
 it('the start-up watchdog never repairs or reloads while offline',()=>{
  expect(html).toMatch(/function reset\(\)\{if\(off\(\)\)return;/);
  expect(html).toMatch(/function fail\(\)\{[^}]*if\(off\(\)\)\{quiet\(\);return\}/);
  expect(html).toMatch(/if\(off\(\)\)return quiet\(\);/);
  expect(html).toMatch(/if\(off\(\)\)\{quiet\(\);return\}slow=true|slow=true;if\(off\(\)\)\{quiet\(\);return\}/);
 });
});
