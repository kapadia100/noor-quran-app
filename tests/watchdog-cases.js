// Start-up watchdog (v105): the splash and the Reload button must appear ONLY when the app really fails to start,
// never on a normal or merely slow start, and the automatic repair (clear caches + reload) must never run on a normal open.
// Shared by the Chromium (tests/e2e) and WebKit (tests/ios) specs.
const drawn=()=>(document.getElementById('app')?.innerHTML.length||0)>2000;
const SAMPLER=()=>{window.__wd={maxOp:0,btn:false,msg:''};setInterval(()=>{const b=document.getElementById('qsBoot');if(b)window.__wd.maxOp=Math.max(window.__wd.maxOp,+getComputedStyle(b).opacity);if(document.getElementById('qsReload'))window.__wd.btn=true;window.__wd.msg=document.getElementById('qsBootMsg')?.textContent||window.__wd.msg},25)};
const mark=page=>page.evaluate(()=>sessionStorage.getItem('qsr104'));
const sentinel=async page=>{await page.goto('./icon.svg');await page.evaluate(()=>caches.open('qsafar-sentinel'))};
const hasSentinel=page=>page.evaluate(async()=>(await caches.keys()).includes('qsafar-sentinel'));
export function watchdogCases(test,expect){
 test.describe('start-up watchdog',()=>{
  test.use({serviceWorkers:'block'});
  test('normal fast start: the splash and the Reload button are never visible (not even a flash), nothing is wiped, no repair runs',async({page})=>{
   await page.addInitScript(SAMPLER);await page.goto('./');await page.waitForFunction(drawn,null,{timeout:20000});
   await page.evaluate(()=>caches.open('qsafar-sentinel'));await page.waitForTimeout(10000); // well past the old 8 s trigger
   const w=await page.evaluate(()=>window.__wd);expect(w.maxOp).toBe(0);expect(w.btn).toBe(false);
   expect(await mark(page)).toBeNull();expect(await hasSentinel(page)).toBe(true);
   expect(await page.locator('#qsBoot').count()).toBe(0)});
  test('five reopens in a row: the automatic repair never runs',async({page})=>{
   await page.goto('./');await page.waitForFunction(drawn);await page.evaluate(()=>caches.open('qsafar-sentinel'));
   for(let i=0;i<5;i++){await page.reload();await page.waitForFunction(drawn);await page.waitForTimeout(500);expect(await mark(page)).toBeNull()}
   expect(await hasSentinel(page)).toBe(true)});
  test('slow but working network: after 12 s still no Reload and no wipe; it says it is still loading; everything goes the moment the app draws',async({page})=>{
   await sentinel(page);await page.addInitScript(SAMPLER);
   await page.route('**/assets/index-*.js',async r=>{await new Promise(s=>setTimeout(s,12000));await r.continue()});
   await page.goto('./',{waitUntil:'commit'});await page.waitForTimeout(11000);
   expect((await page.evaluate(()=>window.__wd)).btn).toBe(false);expect(await page.locator('#qsReload').count()).toBe(0);
   expect(await page.locator('#qsBootMsg').innerText()).toMatch(/Still loading/);
   expect(await mark(page)).toBeNull();expect(await hasSentinel(page)).toBe(true);
   await page.waitForFunction(drawn,null,{timeout:30000});
   expect(await page.locator('#qsBoot').count()).toBe(0);expect(await page.locator('#qsReload').count()).toBe(0);
   const w=await page.evaluate(()=>window.__wd);expect(w.btn).toBe(false);expect(await mark(page)).toBeNull();expect(await hasSentinel(page)).toBe(true)});
  test('the app script never answers: not treated as a failure for the first 20 s (no Reload, no wipe)',async({page})=>{
   await sentinel(page);await page.route('**/assets/index-*.js',()=>{});
   await page.goto('./',{waitUntil:'commit'});await page.waitForTimeout(20000);
   expect(await page.locator('#qsReload').count()).toBe(0);expect(await mark(page)).toBeNull();expect(await hasSentinel(page)).toBe(true)});
  test('real failure, app script blocked: repair once, then Reload shows, and Reload works once the problem is gone',async({page})=>{
   await page.route('**/assets/index-*.js',r=>r.abort());
   await page.goto('./',{waitUntil:'commit'}).catch(()=>{});await expect(page.locator('#qsReload')).toBeVisible({timeout:20000});
   expect(await mark(page)).not.toBeNull();expect(await page.locator('#qsBoot').evaluate(e=>+getComputedStyle(e).opacity)).toBe(1);
   await page.unroute('**/assets/index-*.js');await page.click('#qsReload');await page.waitForFunction(drawn,null,{timeout:20000});
   expect(await page.locator('#qsBoot').count()).toBe(0);expect(await page.locator('#qsReload').count()).toBe(0)});
  test('real failure, app script runs but draws nothing (blank screen): one automatic repair first, then Reload, and Reload works',async({page})=>{
   let loads=0;await page.route('**/assets/index-*.js',r=>{loads++;return r.fulfill({status:200,contentType:'text/javascript',body:'/* runs, draws nothing */'})});
   await page.goto('./',{waitUntil:'commit'});await expect(page.locator('#qsReload')).toBeVisible({timeout:40000});
   expect(loads).toBeGreaterThanOrEqual(2); // the page was reloaded once by the automatic repair before Reload was offered
   expect(await mark(page)).not.toBeNull();
   await page.unroute('**/assets/index-*.js');await page.click('#qsReload');await page.waitForFunction(drawn,null,{timeout:20000});
   expect(await page.locator('#qsBoot').count()).toBe(0)});
  test('real failure, app script crashes while starting: Reload shows within seconds and works',async({page})=>{
   await page.route('**/assets/index-*.js',r=>r.fulfill({status:200,contentType:'text/javascript',body:'throw new Error("boom");'}));
   await page.goto('./',{waitUntil:'commit'});await expect(page.locator('#qsReload')).toBeVisible({timeout:20000});
   await page.unroute('**/assets/index-*.js');await page.click('#qsReload');await page.waitForFunction(drawn,null,{timeout:20000});
   expect(await page.locator('#qsBoot').count()).toBe(0)});
 });
 test.describe('offline data',()=>{
  test('the offline Quran is downloaded after the FIRST visit (no second visit needed) and opens with no network',async({page,context,browserName})=>{
   await page.goto('./');await page.waitForFunction(drawn,null,{timeout:20000});
   await expect.poll(()=>page.evaluate(async()=>{const k=(await caches.keys()).find(x=>x.startsWith('qsafar-'));return !!k&&(await(await caches.open(k)).keys()).length>=600}),{timeout:90000,intervals:[500]}).toBe(true);
   // the app's own start-up script must be in the cache too (a first-time visitor never loaded it through the worker)
   expect(await page.evaluate(async()=>{const s=document.querySelector('script[type=module][src]').src;const k=(await caches.keys()).find(x=>x.startsWith('qsafar-'));return !!(await(await caches.open(k)).match(s))})).toBe(true);
   test.skip(browserName!=='chromium','Playwright WebKit cannot reload while offline');
   await context.setOffline(true);await page.reload();await page.goto('./#/surah/18');
   await expect(page.locator('#a1')).toBeVisible({timeout:20000});await expect(page.locator('#a1 .tr')).not.toBeEmpty();await context.setOffline(false)});
 });
}
