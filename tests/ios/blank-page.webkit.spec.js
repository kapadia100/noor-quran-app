import {test,expect} from '@playwright/test';
// Regression (v102 blank page, WebKit iPhone 14): the app must draw even when the browser blocks or refuses storage,
// and a start-up that draws nothing must recover on its own.
const blocked=()=>{Object.defineProperty(window,'localStorage',{get(){throw new DOMException('denied','SecurityError')},configurable:true})};
const quota=()=>{Storage.prototype.setItem=function(){throw new DOMException('quota','QuotaExceededError')}};
for(const [name,fn] of [['localStorage blocked',blocked],['localStorage writes fail',quota]]){
 test('webkit: renders when '+name,async({page})=>{const errs=[];page.on('pageerror',e=>errs.push(String(e)));
  await page.addInitScript(fn);await page.goto('./');await page.waitForFunction(()=>document.getElementById('app')?.innerHTML.length>2000,null,{timeout:20000});
  expect(errs.filter(e=>/Quota|Security|denied|quota/.test(e))).toEqual([])})}
test('webkit: a blank start-up is repaired by itself (watchdog clears caches once and reloads)',async({page})=>{
 // Block the app script once so #app stays empty; the watchdog must wipe the shell caches and reload, and the second load must draw.
 let blockedOnce=false;await page.route('**/assets/index-*.js',r=>{if(!blockedOnce){blockedOnce=true;return r.abort()}return r.continue()});
 await page.goto('./');await page.waitForFunction(()=>document.getElementById('app')?.innerHTML.length>2000,null,{timeout:30000});expect(blockedOnce).toBe(true)});
test('webkit: a stale or broken cached shell is never served while the network works',async({page})=>{
 await page.goto('./');await page.waitForFunction(()=>navigator.serviceWorker.controller&&document.getElementById('app')?.innerHTML.length>2000,null,{timeout:30000});
 // poison the current shell cache with a broken page, as a bad earlier release would have left it
 await page.evaluate(async()=>{const k=(await caches.keys()).find(x=>x.startsWith('qsafar-'));const c=await caches.open(k);await c.put('./',new Response('<html><body>broken</body></html>',{headers:{'content-type':'text/html'}}));await c.put('./index.html',new Response('<html><body>broken</body></html>',{headers:{'content-type':'text/html'}}))});
 await page.goto('./');await page.waitForFunction(()=>document.getElementById('app')?.innerHTML.length>2000,null,{timeout:20000})});
test('webkit: the start-up splash is gone once the app draws (no white or black screen while loading)',async({page})=>{
 await page.goto('./');await page.waitForFunction(()=>document.getElementById('app')?.innerHTML.length>2000,null,{timeout:20000});
 await expect(page.locator('#qsBoot')).toHaveCount(0,{timeout:3000})});
