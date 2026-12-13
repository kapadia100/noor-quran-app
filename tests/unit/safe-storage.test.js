import {describe,it,expect} from 'vitest';
import {installSafeStorage} from '../../src/safe-storage.js';
import {readFileSync} from 'node:fs';

// Regression (v102 blank page): when the browser blocked or refused localStorage, start-up threw and the screen stayed empty.
function fakeStorageProto(failSet){const data=new Map();
 class Storage{}
 Storage.prototype.setItem=function(k,v){if(failSet())throw new DOMException('quota','QuotaExceededError');data.set(String(k),String(v))};
 Storage.prototype.getItem=function(k){return data.has(String(k))?data.get(String(k)):null};
 Storage.prototype.removeItem=function(k){data.delete(String(k))};
 return {Storage,store:new Storage(),data}}

describe('safe storage',()=>{
 it('blocked localStorage (SecurityError) becomes a working in-memory store',()=>{
  const win={};Object.defineProperty(win,'localStorage',{get(){throw new DOMException('denied','SecurityError')},configurable:true});
  expect(installSafeStorage(win,null)).toBe('memory');
  expect(()=>win.localStorage.setItem('a','1')).not.toThrow();
  expect(win.localStorage.getItem('a')).toBe('1');expect(win.localStorage.getItem('zz')).toBeNull();
  win.localStorage.removeItem('a');expect(win.localStorage.getItem('a')).toBeNull();
  win.localStorage.setItem('x','1');win.localStorage.clear();expect(win.localStorage.length).toBe(0)});
 it('writes that fail (quota / private mode) are kept in memory and read back',()=>{
  let fail=true;const {Storage,store}=fakeStorageProto(()=>fail);const win={localStorage:store,Storage};
  expect(installSafeStorage(win)).toBe('patched');
  expect(()=>store.setItem('k','v')).not.toThrow();expect(store.getItem('k')).toBe('v');
  fail=false;store.setItem('k','v2');expect(store.getItem('k')).toBe('v2');
  store.removeItem('k');expect(store.getItem('k')).toBeNull()});
 it('normal storage keeps behaving normally and installing twice is harmless',()=>{
  const {Storage,store,data}=fakeStorageProto(()=>false);const win={localStorage:store,Storage};
  installSafeStorage(win);expect(installSafeStorage(win)).toBe('native');
  store.setItem('a','1');expect(data.get('a')).toBe('1');expect(store.getItem('a')).toBe('1')});
 it('main.js loads it right after the TTS guard, before everything else, and index.html has the start-up watchdog',()=>{
  const m=readFileSync(new URL('../../src/main.js',import.meta.url),'utf8');expect(m.startsWith("import './tts-guard.js';\nimport './safe-storage.js';")).toBe(true);
  const h=readFileSync(new URL('../../index.html',import.meta.url),'utf8');expect(h).toContain('Start-up watchdog');expect(h).toContain("indexOf('qsafar-')===0");
  // v105: the splash fades in only after 1.5 s; the repair needs a real failure signal; a slow download is never a failure
  expect(h).toContain('animation:qsb .3s ease 1.5s');expect(h).toContain('id="qsBoot" style="opacity:0;');expect(h).toContain('function downloaded()');expect(h).toContain('Still loading');expect(h).toContain('s>=60)fail()');expect(h).not.toContain('setTimeout(check,8000)');
  const sw=readFileSync(new URL('../../public/sw.js',import.meta.url),'utf8');expect(sw).toContain("e.data==='fill'");expect(sw).toContain('async function appAssets()');expect(sw).toContain('ignoreSearch:true,ignoreVary:true');expect(sw).toContain('...await appAssets(),...SHELL');
  expect(m).toContain("postMessage('fill')")});
 it('no regex lookbehind in source (breaks older iPhones)',()=>{
  const s=readFileSync(new URL('../../src/sharecards.js',import.meta.url),'utf8');expect(s).not.toMatch(/\(\?<[=!]/)});
 it('service worker takes over at once, drops old caches, and survives a missing precache file',()=>{
  const sw=readFileSync(new URL('../../public/sw.js',import.meta.url),'utf8');
  expect(sw).toContain('skipWaiting()');expect(sw).toContain('clients.claim()');expect(sw).toContain("startsWith('qsafar-')");expect(sw).toContain('settle(c,CORE)');expect(sw).toContain('offlinePage()');expect(sw).toMatch(/const res=await fetch\(r\);/);expect(sw).toContain('try{handle(e)}catch');expect(sw).toContain('navigationPreload.disable()');
  const m=readFileSync(new URL('../../src/main.js',import.meta.url),'utf8');expect(m).toContain("addEventListener('controllerchange'");expect(m).toContain("updateViaCache:'none'")})
});
