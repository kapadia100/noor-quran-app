// In-place updates after a location change: only the text and attributes that
// depend on the place are written, and only when the value really changed.
// The page itself is never rebuilt, so there is no flash, scroll jump, or
// lost panel.

export function setText(el, text){
 if(!el||text==null)return false;
 const next=String(text);
 if(el.textContent===next)return false;
 el.textContent=next;
 return true}

export function setAttr(el, name, value){
 if(!el||value==null)return false;
 const next=String(value);
 if(el.getAttribute(name)===next)return false;
 el.setAttribute(name,next);
 return true}

/** True when a live patch should wait (an open sheet, a focused field, or a locating spinner). A hidden document is not busy, so the update can happen off-screen. */
export function busyForLiveUpdate(root,{hidden=false,active=null}={}){
 if(hidden)return false;
 const sheet=root.querySelector?.('#sheet');
 if(sheet&&!sheet.hidden)return true;
 const a=active;
 if(a&&a!==root&&a!==root.body&&a.matches?.('input,textarea,select,option,[contenteditable="true"]'))return true;
 if(root.querySelector?.('#gps.spin, #mGps.spin, .mq-locating'))return true;
 return false}

function setTime12(el, text12){
 if(!el||text12==null)return false;
 const [t,...rest]=String(text12).split(' ');
 const ap=rest.join(' ');
 const want=`${t}${ap||''}`;
 const cur=(el.textContent||'').replace(/\s+/g,'');
 const curAp=el.querySelector?.('small')?.textContent||'';
 if(cur===want&&curAp===(ap||''))return false;
 while(el.firstChild)el.removeChild(el.firstChild);
 el.append(t);
 if(ap){const s=(el.ownerDocument||document).createElement('small');s.textContent=ap;el.append(s)}
 return true}

function setBadge(el, text){
 if(!el||text==null)return false;
 const i=el.querySelector?.('i');
 const cur=[...el.childNodes].filter(n=>n!==i).map(n=>n.textContent).join('').trim();
 if(cur===text)return false;
 [...el.childNodes].forEach(n=>{if(n!==i)n.remove()});
 el.append(text);
 return true}

/**
 * Patch location-dependent nodes in place. `data` is preformatted so this
 * module never rebuilds markup or imports the prayer engine.
 *
 * data.place, data.placeSub,
 * data.times: { fajr:{text,text12,past}, ... },
 * data.next: {name,timeText,at} | null,
 * data.hero: {label,title,timeText,at,from,makrooh,width} | null,
 * data.badge, data.currentKey, data.nextKey, data.endAt,
 * data.makrooh: { sunrise:'5:00–5:20 AM', ... },
 * data.timetable: string[][] (HH:MM cells in prayer order),
 * data.ramadan: {fajr,maghrib}[],
 * data.qibla: {place,coords,km,bearing,q,dec,note},
 * data.cityValue
 */
export function patchLocationUI(root, data={}){
 if(!root)return{changed:0};
 let changed=0;
 const $=s=>root.querySelector(s);
 const all=s=>[...root.querySelectorAll(s)];

 if(data.place!=null){
  if(setText($('#pPlace'),data.place))changed++;
  for(const e of all('[data-place]'))if(setText(e,data.place))changed++;
  const loc=$('.pc-loc');
  if(loc&&loc.title&&loc.title.includes(':')){
   const next=`${loc.title.split(':')[0]}: ${data.place}`;
   if(loc.title!==next){loc.title=next;changed++}}}
 if(data.placeSub!=null&&setText($('#pSub'),data.placeSub))changed++;

 if(data.times){
  for(const [k,t] of Object.entries(data.times)){
   const cell=$(`.ph-row[data-k="${k}"] .t bdi`)||$(`.ph-row[data-k="${k}"] .t`);
   if(t.text12&&setText(cell,t.text12))changed++;
   const pc=$(`.pc-i[data-k="${k}"] .pc-t`);
   if(t.text12&&setTime12(pc,t.text12))changed++}}

 if(data.currentKey!=null||data.nextKey!=null){
  for(const row of all('.ph-row[data-k]')){
   const k=row.getAttribute('data-k');
   const isCur=k===data.currentKey,isNext=k===data.nextKey,past=!!(data.times?.[k]?.past);
   const hadCur=row.classList.contains('cur'),hadNext=row.classList.contains('nextp'),hadPast=row.classList.contains('past');
   if(isCur!==hadCur){row.classList.toggle('on',isCur);row.classList.toggle('cur',isCur);changed++}
   if(isNext!==hadNext){row.classList.toggle('nextp',isNext);changed++}
   if(data.times&&past!==hadPast){row.classList.toggle('past',past);changed++}}}

 if(data.hero){
  const hero=$('.ph-hero');
  if(hero){
   if(!!data.hero.makrooh!==hero.classList.contains('mk')){hero.classList.toggle('mk',!!data.hero.makrooh);changed++}
   if(setText(hero.querySelector('.ph-lbl'),data.hero.label))changed++;
   const box=hero.querySelector('.ph-next');
   if(box){
    if(setText(box.querySelector('b'),data.hero.title))changed++;
    let span=box.querySelector('span');
    if(data.hero.makrooh){if(span){span.remove();changed++}}
    else if(data.hero.timeText!=null){
     if(!span){span=(root.ownerDocument||document).createElement('span');span.dir='ltr';box.append(span)}
     if(setText(span,data.hero.timeText))changed++}}
   const cd=hero.querySelector('.cd');
   if(setAttr(cd,'data-at',data.hero.at))changed++;
   const bar=hero.querySelector('.ph-bar');
   if(bar){
    if(setAttr(bar,'data-from',data.hero.from))changed++;
    if(setAttr(bar,'data-at',data.hero.at))changed++;
    const i=bar.firstElementChild;
    if(i&&data.hero.width!=null){
     const w=Number(data.hero.width).toFixed(1)+'%';
     const cur=i.style.getPropertyValue('--w');
     if(cur!==w&&Number.parseFloat(cur)!==Number(data.hero.width)){i.style.setProperty('--w',w);changed++}}}}}

 if(data.next){
  const np=$('.datecard .nextp');
  if(np){
   if(setText(np.querySelector('b'),`${data.next.name} ${data.next.timeText}`))changed++;
   if(setAttr(np.querySelector('.cd'),'data-at',data.next.at))changed++}
  const pc=$('#homePrayer .pc-nx, .pcard .pc-nx');
  if(pc){
   if(setText(pc.querySelector('b'),data.next.name))changed++;
   if(setText(pc.querySelector('.pc-at'),data.next.timeText))changed++;
   if(setAttr(pc.querySelector('.cd'),'data-at',data.next.at))changed++}
  const pbar=$('#homePrayer .pc-bar, .pcard .pc-bar');
  if(pbar&&data.hero){
   if(setAttr(pbar,'data-from',data.hero.from))changed++;
   if(setAttr(pbar,'data-at',data.next.at))changed++}}
 if(data.badge&&setBadge($('.pc-badge'),data.badge))changed++;

 if(data.endAt!=null){
  const cd=$('.ph-curbox .cd');
  if(setAttr(cd,'data-at',data.endAt))changed++}

 if(data.makrooh){
  for(const [k,text] of Object.entries(data.makrooh)){
   const el=$(`.ph-row[data-k="${k}"] .ph-mk bdi`);
   if(setText(el,text))changed++}}

 if(data.timetable){
  const rows=all('.ph-tt tbody tr');
  data.timetable.forEach((cells,i)=>{
   const tds=rows[i]?.querySelectorAll('td[data-pt], td');
   if(!tds)return;
   cells.forEach((text,j)=>{if(setText(tds[j],text))changed++})})}

 if(data.ramadan){
  const rows=all('table.rt tbody tr');
  data.ramadan.forEach((r,i)=>{
   const fajr=rows[i]?.querySelector('[data-pt="fajr"]')||rows[i]?.children[2];
   const mag=rows[i]?.querySelector('[data-pt="maghrib"]')||rows[i]?.children[3];
   if(setText(fajr,r.fajr))changed++;
   if(setText(mag,r.maghrib))changed++})}

 if(data.qibla){
  const q=data.qibla,box=$('#qf');
  if(box){
   if(q.place!=null){for(const e of box.querySelectorAll('[data-place]'))if(setText(e,q.place))changed++}
   if(q.coords!=null&&setText(box.querySelector('[data-qf-coords]'),q.coords))changed++;
   if(q.km!=null&&setText(box.querySelector('[data-qf-km], .qf-km b'),q.km))changed++;
   if(q.bearing!=null){
    const b=q.bearing.endsWith('°')?q.bearing:`${q.bearing}°`;
    if(setText(box.querySelector('.qf-hub .deg'),b))changed++}
   if(q.note!=null&&setText(box.querySelector('.qf-note'),q.note))changed++;
   if(q.dec!=null&&setAttr(box,'data-dec',q.dec))changed++;
   const qk=box.querySelector('#qk');
   if(qk&&q.q!=null){
    const qs=Number(q.q).toFixed(2);
    if(setAttr(qk,'data-q',qs))changed++;
    const tr=`rotate(${qs} 150 150)`;
    if(qk.getAttribute('transform')!==tr){qk.setAttribute('transform',tr);changed++}
    const ki=box.querySelector('#qki');
    if(ki&&!box.classList.contains('live')){
     const t2=`rotate(${(-Number(q.q)).toFixed(2)} 150 6)`;
     if(ki.getAttribute('transform')!==t2){ki.setAttribute('transform',t2);changed++}}}}}

 if(data.cityValue!=null){
  const city=$('#city');
  if(city&&city.value!==data.cityValue){city.value=data.cityValue;changed++}}

 return{changed}}
