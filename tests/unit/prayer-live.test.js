/** @vitest-environment jsdom */
import {describe,it,expect} from 'vitest';
import {setText,setAttr,busyForLiveUpdate,patchLocationUI} from '../../src/prayer-live.js';
import {locationChanged} from '../../src/prayer.js';

function fixture(){
 const root=document.createElement('div');
 root.innerHTML=`
  <div id="sheet" hidden></div>
  <section class="ph-hero">
   <div class="ph-dates"><b class="hij">1 Muharram</b></div>
   <small class="ph-lbl">Asr starts in</small>
   <div class="ph-next"><b>Asr</b><span dir="ltr">4:30 PM</span></div>
   <div class="cd ph-cd" data-at="1000"></div>
   <div class="ph-bar" data-from="0" data-at="1000"><i style="--w:10%"></i></div>
  </section>
  <div class="card ph-loc"><b id="pPlace">Karachi</b><small id="pSub">using your location</small></div>
  <select id="city"><option value="">Choose city…</option><option>Karachi</option><option selected>Lahore</option></select>
  <ul class="list ptimes">
   <li class="ph-row past" data-k="fajr"><span class="t"><bdi dir="ltr">5:20 AM</bdi></span><em class="ph-x ph-mk">Avoid praying <bdi dir="ltr">5:40–6:00 AM</bdi></em></li>
   <li class="ph-row" data-k="dhuhr"><span class="t"><bdi dir="ltr">12:30 PM</bdi></span></li>
   <li class="ph-row on cur" data-k="asr"><span class="t"><bdi dir="ltr">4:30 PM</bdi></span><div class="ph-x ph-curbox"><bdi class="cd" data-at="2000"></bdi></div></li>
   <li class="ph-row nextp" data-k="maghrib"><span class="t"><bdi dir="ltr">6:10 PM</bdi></span></li>
  </ul>
  <div class="card datecard"><a class="nextp"><small>Next prayer</small><b>Maghrib 6:10 PM</b><span class="cd" data-at="3000"></span></a></div>
  <a class="pcard" id="homePrayer">
   <span class="pc-badge"><i></i>Next prayer</span>
   <span class="pc-loc" title="Location — change: Karachi"><span class="pc-place" data-place>Karachi</span></span>
   <div class="pc-nx"><b>Maghrib</b><bdi class="pc-at">6:10 PM</bdi><bdi class="cd" data-at="3000"></bdi></div>
   <div class="pc-bar" data-from="0" data-at="3000"><i></i></div>
   <div class="pc-row">
    <div class="pc-i" data-k="fajr"><span class="pc-t">5:20<small>AM</small></span></div>
    <div class="pc-i" data-k="maghrib"><span class="pc-t">6:10<small>PM</small></span></div>
   </div>
  </a>
  <div class="card ph-tt"><table><tbody><tr><th>Mon</th><td data-pt="fajr">05:20</td><td data-pt="dhuhr">12:30</td></tr></tbody></table></div>
  <table class="grid rt"><tbody><tr><th>1</th><td>Mon</td><td data-pt="fajr">5:20 AM</td><td data-pt="maghrib">6:10 PM</td></tr></tbody></table>
  <div class="qf" id="qf" data-dec="1.2">
   <b data-place>Karachi</b>
   <small data-qf-coords>24.86°, 67.00°</small>
   <span class="qf-km"><b data-qf-km>2,800</b></span>
   <div class="qf-hub"><div class="deg">268.0°</div></div>
   <g id="qk" data-q="268.00" transform="rotate(268.00 150 150)"></g>
   <g id="qki" transform="rotate(-268.00 150 6)"></g>
   <small class="qf-note">old note</small>
  </div>
  <button id="gps">gps</button>`;
 document.body.replaceChildren(root);
 return root;
}

const patch = (over={})=>patchLocationUI(document,{
 place:'Lahore',
 placeSub:'using your location',
 times:{
  fajr:{text12:'5:05 AM',past:true},
  dhuhr:{text12:'12:15 PM',past:true},
  asr:{text12:'4:10 PM',past:false},
  maghrib:{text12:'5:55 PM',past:false}},
 currentKey:'asr',
 nextKey:'maghrib',
 next:{name:'Maghrib',timeText:'5:55 PM',at:4000},
 hero:{label:'Asr starts in',title:'Asr',timeText:'4:10 PM',at:4000,from:10,makrooh:false,width:20},
 badge:'Next prayer',
 endAt:5000,
 makrooh:{sunrise:'5:25–5:45 AM'},
 timetable:[['05:05','12:15']],
 ramadan:[{fajr:'5:05 AM',maghrib:'5:55 PM'}],
 qibla:{place:'Lahore',coords:'31.52°, 74.36°',km:'4,000',bearing:'262.3°',q:262.3,dec:1.5,note:'new note'},
 cityValue:'',
 ...over});

describe('setText / setAttr',()=>{
 it('writes only when the value changed',()=>{
  const el=document.createElement('b');el.textContent='Karachi';
  expect(setText(el,'Karachi')).toBe(false);
  expect(setText(el,'Lahore')).toBe(true);
  expect(el.textContent).toBe('Lahore');
  el.setAttribute('data-at','1');
  expect(setAttr(el,'data-at','1')).toBe(false);
  expect(setAttr(el,'data-at','2')).toBe(true);
  expect(el.getAttribute('data-at')).toBe('2')});
});

describe('busyForLiveUpdate',()=>{
 it('is not busy when nothing is open',()=>{
  const root=fixture();
  expect(busyForLiveUpdate(root,{hidden:false})).toBe(false)});
 it('waits while a sheet is open',()=>{
  const root=fixture();root.querySelector('#sheet').hidden=false;
  expect(busyForLiveUpdate(root)).toBe(true)});
 it('waits while a field is focused',()=>{
  const root=fixture();const city=root.querySelector('#city');
  expect(busyForLiveUpdate(root,{active:city})).toBe(true)});
 it('waits while a locating spinner is showing',()=>{
  const root=fixture();root.querySelector('#gps').classList.add('spin');
  expect(busyForLiveUpdate(root)).toBe(true);
  root.querySelector('#gps').classList.remove('spin');
  const s=document.createElement('span');s.className='mq-locating';s.textContent='Locating…';
  root.append(s);
  expect(busyForLiveUpdate(root)).toBe(true)});
 it('is not busy when the app is hidden, even with a sheet open',()=>{
  const root=fixture();root.querySelector('#sheet').hidden=false;
  expect(busyForLiveUpdate(root,{hidden:true})).toBe(false)});
});

describe('patchLocationUI',()=>{
 it('updates only the changed nodes and keeps the existing elements and scroll',()=>{
  const root=fixture();
  root.scrollTop=48;
  const place=root.querySelector('#pPlace');
  const hero=root.querySelector('.ph-hero');
  const asr=root.querySelector('[data-k="asr"]');
  const qf=root.querySelector('#qf');
  const r=patch();
  expect(r.changed).toBeGreaterThan(0);
  expect(root.querySelector('#pPlace')).toBe(place);
  expect(root.querySelector('.ph-hero')).toBe(hero);
  expect(root.querySelector('[data-k="asr"]')).toBe(asr);
  expect(root.querySelector('#qf')).toBe(qf);
  expect(root.scrollTop).toBe(48);
  expect(place.textContent).toBe('Lahore');
  expect(root.querySelector('[data-place]').textContent).toBe('Lahore');
  expect(root.querySelector('[data-k="fajr"] .t bdi').textContent).toBe('5:05 AM');
  expect(root.querySelector('.ph-next span').textContent).toBe('4:10 PM');
  expect(root.querySelector('.ph-cd').getAttribute('data-at')).toBe('4000');
  expect(root.querySelector('.datecard .nextp b').textContent).toBe('Maghrib 5:55 PM');
  expect(root.querySelector('.pc-t').textContent).toBe('5:05AM');
  expect(root.querySelector('[data-pt="fajr"]').textContent).toBe('05:05');
  expect(root.querySelector('table.rt [data-pt="maghrib"]').textContent).toBe('5:55 PM');
  expect(root.querySelector('[data-qf-coords]').textContent).toBe('31.52°, 74.36°');
  expect(root.querySelector('.qf-hub .deg').textContent).toBe('262.3°');
  expect(root.querySelector('#qk').getAttribute('data-q')).toBe('262.30');
  expect(root.querySelector('#city').value).toBe('')});

 it('writes nothing when every value is already the same',()=>{
  const root=fixture();
  const same={
   place:'Karachi',placeSub:'using your location',
   times:{fajr:{text12:'5:20 AM',past:true},dhuhr:{text12:'12:30 PM'},asr:{text12:'4:30 PM'},maghrib:{text12:'6:10 PM'}},
   currentKey:'asr',nextKey:'maghrib',
   next:{name:'Maghrib',timeText:'6:10 PM',at:3000},
   hero:{label:'Asr starts in',title:'Asr',timeText:'4:30 PM',at:1000,from:0,makrooh:false,width:10},
   badge:'Next prayer',endAt:2000,makrooh:{sunrise:'5:40–6:00 AM'},
   timetable:[['05:20','12:30']],ramadan:[{fajr:'5:20 AM',maghrib:'6:10 PM'}],
   qibla:{place:'Karachi',coords:'24.86°, 67.00°',km:'2,800',bearing:'268.0°',q:268,dec:1.2,note:'old note'}};
  const r=patchLocationUI(root,same);
  expect(r.changed).toBe(0);
  const mutations=[];
  const mo=new MutationObserver(m=>mutations.push(...m));
  mo.observe(root,{subtree:true,childList:true,characterData:true,attributes:true});
  const r2=patchLocationUI(root,same);
  mo.disconnect();
  expect(r2.changed).toBe(0);
  expect(mutations).toEqual([])});

 it('does not replace the page container',()=>{
  const root=fixture();
  const before=root.innerHTML;
  patch();
  // container still has the same sections, not a rebuilt document
  expect(root.querySelector('.ph-hero')).toBeTruthy();
  expect(root.querySelector('#pPlace')).toBeTruthy();
  expect(root.querySelector('#qf')).toBeTruthy();
  expect(before.includes('id="pPlace"')).toBe(true);
  expect(root.innerHTML.includes('id="pPlace"')).toBe(true)});
});

describe('jitter does not imply a UI patch',()=>{
 it('a move under 10 km in the same city is not a location change',()=>{
  const a={lat:24.8607,lng:67.0011,city:'Karachi',country:'Pakistan',tz:'Asia/Karachi'};
  const b={lat:24.9057,lng:67.0011,city:'Karachi',country:'Pakistan',tz:'Asia/Karachi'};
  expect(locationChanged(a,b).changed).toBe(false)});
});
