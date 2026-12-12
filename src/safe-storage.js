// The app keeps its settings in localStorage. Some browsers block it or refuse writes:
// Safari with "Block All Cookies", in-app browsers, private mode, a full quota.
// Every one of those used to throw during start-up and leave a blank page. This module
// is the first import of main.js. It makes storage failures harmless: values that cannot
// be saved live in memory for the session, and the app starts normally.

class MemoryStorage{
 constructor(){this.m=new Map()}
 get length(){return this.m.size}
 key(i){return [...this.m.keys()][i]??null}
 getItem(k){k=String(k);return this.m.has(k)?this.m.get(k):null}
 setItem(k,v){this.m.set(String(k),String(v))}
 removeItem(k){this.m.delete(String(k))}
 clear(){this.m.clear()}}

/** Install the fallbacks on a window-like object. Returns what it did, for tests. */
export function installSafeStorage(win=globalThis.window,proto=win&&win.Storage&&win.Storage.prototype){
 if(!win)return 'none';
 let real;
 try{real=win.localStorage}catch{real=null}
 if(!real){
  // Access itself is blocked: use a memory store so `localStorage` still works.
  try{Object.defineProperty(win,'localStorage',{value:new MemoryStorage(),configurable:true,writable:true})}catch{/* cannot replace: nothing more to do */}
  return 'memory'}
 if(!proto||proto.__qsSafe)return 'native';
 // Storage works but writes can fail (quota, private mode): keep failed writes in memory.
 const over=new WeakMap(),of=s=>{let m=over.get(s);if(!m){m=new Map();over.set(s,m)}return m};
 const set=proto.setItem,get=proto.getItem,rem=proto.removeItem;
 try{
  proto.setItem=function(k,v){try{set.call(this,k,v);of(this).delete(String(k))}catch{of(this).set(String(k),String(v))}};
  proto.getItem=function(k){const m=of(this),key=String(k);if(m.has(key))return m.get(key);return get.call(this,k)};
  proto.removeItem=function(k){of(this).delete(String(k));try{rem.call(this,k)}catch{/* ignore */}};
  Object.defineProperty(proto,'__qsSafe',{value:true});
 }catch{return 'native'}
 return 'patched'}

installSafeStorage();
