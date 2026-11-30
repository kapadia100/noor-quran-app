// Silent GPS refresh for prayer times: on launch, when the app comes back to the
// foreground, and every 12 minutes while it is open. Never prompts for permission
// (only runs when it is already granted, or when GPS was used before and the
// Permissions API is unavailable). A city the user picked is left alone until
// they tap the location button (which turns automatic mode back on).
import * as PR from './prayer.js';
import * as PL from './places.js';

export const AUTO_INTERVAL_MS=12*60*1000;
const GAP_MS=60*1000;
let running=false,lastTry=0,timer=null,started=false,onChange=null;

export async function geoPermission(){
 try{if(navigator.permissions?.query){const s=await navigator.permissions.query({name:'geolocation'});if(s&&s.state)return s.state}}catch{}
 return 'unknown'}

/** Auto-locate only when the user did not pick a city, and only if we will not trigger a permission prompt. */
export async function canAutoLocate(P=PR.P){
 if(P.manual)return false;
 const st=await geoPermission();
 if(st==='denied'||st==='prompt')return false;
 if(st==='unknown'&&P.src!=='gps')return false;
 return true}

function snapshot(P=PR.P){
 const key=`${P.lat},${P.lng}`,nr=P.near&&P.near.at===key?P.near:null;
 return{lat:+P.lat,lng:+P.lng,city:nr?.en||(!PR.isCoordLabel(P.city)?P.city:P.place)||'',country:P.country||'',tz:P.tz,src:P.src}}

export async function autoLocate({force=false}={}){
 if(PR.P.manual)return{ok:false,reason:'manual'};
 if(running)return{ok:false,reason:'busy'};
 if(!force&&lastTry&&Date.now()-lastTry<GAP_MS)return{ok:false,reason:'cooldown'};
 if(!await canAutoLocate())return{ok:false,reason:'permission'};
 running=true;lastTry=Date.now();
 const prev=snapshot();
 try{
  const pos=await PR.readPosition();
  let near=null,city='';
  try{near=PL.nearest(pos.lat,pos.lng,await PL.load());city=near?.en||''}catch{}
  const tz=Intl.DateTimeFormat().resolvedOptions().timeZone;
  const next={lat:pos.lat,lng:pos.lng,city,country:prev.country,tz};
  const hit=PR.shouldUpdateLocation(prev,next,{manual:!!PR.P.manual,src:PR.P.src});
  if(!hit.changed)return{ok:true,changed:false,km:hit.km};
  PR.applyGps({...pos,city:city||undefined,near:near||undefined,country:prev.country||undefined});
  try{await PL.resolve(PR.P)}catch{}
  onChange?.(PR.P,hit);
  return{ok:true,changed:true,reason:hit.reason,km:hit.km}}
 catch{return{ok:false,reason:'failed'}}
 finally{running=false}}

function onForeground(){if(!document.hidden)autoLocate().catch(()=>{})}

export function startAutoLocation({onChange:cb}={}){
 if(started){onChange=cb||onChange;return}
 started=true;onChange=cb||null;
 autoLocate({force:true}).catch(()=>{});
 ['visibilitychange','pageshow','focus','resume'].forEach(ev=>addEventListener(ev,onForeground));
 timer=setInterval(()=>{if(!document.hidden)autoLocate().catch(()=>{})},AUTO_INTERVAL_MS)}

export function stopAutoLocation(){
 if(!started)return;
 started=false;onChange=null;
 ['visibilitychange','pageshow','focus','resume'].forEach(ev=>removeEventListener(ev,onForeground));
 if(timer){clearInterval(timer);timer=null}}
