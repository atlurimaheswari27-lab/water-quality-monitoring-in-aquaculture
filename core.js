/* Parameters, data sources and rule engine. No page markup here. */
const PARAMS = ['level','ph','temp','do','turb','nh3','cl'];
const META = {
  level:{unit:'%',dp:0,icon:'📏',base:84,amp:1.5},
  ph:{unit:'pH',dp:2,icon:'🧪',base:7.6,amp:.25},
  temp:{unit:'°C',dp:1,icon:'🌡️',base:28.4,amp:1.4},
  do:{unit:'mg/L',dp:2,icon:'🫧',base:6.4,amp:.7},
  turb:{unit:'NTU',dp:0,icon:'🌫️',base:32,amp:5},
  nh3:{unit:'mg/L',dp:3,icon:'⚗️',base:.022,amp:.006},
  cl:{unit:'mg/L',dp:3,icon:'💧',base:.002,amp:.001}
};
/* [critical below, warning below, warning above, critical above] — editable starting values */
const DEFAULT_TH = { level:[50,70,95,100], ph:[6,6.5,8.5,9], temp:[20,25,32,35], do:[3,5,null,null], turb:[null,10,60,100], nh3:[null,null,.05,.2], cl:[null,null,.01,.03] };

const store = {
  get(k,d){ try{ const v = localStorage.getItem('wq_'+k); return v===null?d:JSON.parse(v) }catch(e){ return d } },
  set(k,v){ try{ localStorage.setItem('wq_'+k, JSON.stringify(v)) }catch(e){} }
};
const state = {
  th: store.get('th', structuredClone(DEFAULT_TH)),
  cfg: store.get('cfg', {source:'demo', channel:'', key:'', fbUrl:'', fbPath:'ponds/pond1/readings', api:'http://localhost:5000'}),
  pond: store.get('pond', 1), scenario:'normal',
  history:[], latest:null, lastSync:null, cloudOk:false, alerts:[], weather:null, anomaly:null, seq:0
};
const isDemo = () => state.cfg.source==='demo';
const HOUR = 36e5;

/* ---------- Demo simulator: deterministic waves, never presented as real ---------- */
const SC = { lowdo:{do:2.4}, heat:{temp:35.6,do:4.6}, ph:{ph:9.2}, lowph:{ph:5.8}, nh3:{nh3:.26}, turb:{turb:118}, level:{level:56}, cl:{cl:.045}, rain:{level:96,ph:6.4,temp:26}, disc:{do:null}, normal:{} };
function wave(k, ts, step){
  const m = META[k], h = ts/HOUR + state.pond*3.1;
  const day = Math.sin((new Date(ts).getHours()-9)/24*2*Math.PI);
  const dayPart = (k==='temp'||k==='do'||k==='ph') ? day*.7 : 0;
  const wiggle = .3*Math.sin(h*1.7+k.length) + .18*Math.sin(h*.31+k.charCodeAt(0)) + (step? .12*Math.sin(step*.9+k.charCodeAt(0)) : 0);
  return +Math.max(0, m.base + m.amp*(dayPart+wiggle)).toFixed(m.dp+1);
}
function demoHistory(){
  const out=[], now=Date.now();
  for(let i=720;i>0;i--){
    const ts=now-i*HOUR, r={ts}; PARAMS.forEach(k=>r[k]=wave(k,ts));
    if(i>=100&&i<103) r.do=4.3;            // past episodes so history has something to show
    if(i>=55&&i<57) r.nh3=.07;
    if(i>=200&&i<204) r.turb=null;
    out.push(r);
  }
  return out;
}
function demoReading(){
  const ts=Date.now(), r={ts}, sc=SC[state.scenario]; state.seq++;
  PARAMS.forEach(k=>{
    let v = wave(k,ts,state.seq);
    if(k in sc) v = sc[k]===null ? null : +(sc[k] + (v-META[k].base)*.08).toFixed(META[k].dp+1);
    r[k]=v;
  });
  return r;
}

/* ---------- Real data adapters. Every adapter returns [{ts, level, ph, temp, do, turb, nh3, cl}] ---------- */
const num = v => (v===null||v===undefined||v===''||!isFinite(Number(v))) ? null : Number(v);
const LIMITS = { level:[0,150], ph:[0,14], temp:[-5,60], do:[0,25], turb:[0,4000], nh3:[0,100], cl:[0,20] };
function clean(raw){
  let ts = typeof raw.ts==='number' ? raw.ts : Date.parse(raw.ts);
  if(ts<1e12) ts*=1000;
  const r={ts};
  PARAMS.forEach(k=>{ const v=num(raw[k]); r[k] = (v===null||v<LIMITS[k][0]||v>LIMITS[k][1]) ? null : v; });
  return r;
}
/* ThingSpeak field order */
const TS_FIELDS = {field1:'ph',field2:'temp',field3:'do',field4:'turb',field5:'nh3',field6:'cl',field7:'level'};
async function getJSON(url){ const res = await fetch(url,{signal:AbortSignal.timeout(10000)}); if(!res.ok) throw new Error(res.status); return res.json(); }
const ADAPTERS = {
  async thingspeak(c){
    const j = await getJSON(`https://api.thingspeak.com/channels/${encodeURIComponent(c.channel)}/feeds.json?results=8000${c.key?'&api_key='+encodeURIComponent(c.key):''}`);
    return j.feeds.map(f=>{ const o={ts:f.created_at}; for(const x in TS_FIELDS) o[TS_FIELDS[x]]=f[x]; return o; });
  },
  async firebase(c){
    const j = await getJSON(`${c.fbUrl.replace(/\/$/,'')}/${c.fbPath.replace(/^\/|\/$/g,'')}.json?orderBy=%22%24key%22&limitToLast=2000`);
    return Object.values(j||{});
  },
  async api(c){ return getJSON(`${c.api.replace(/\/$/,'')}/api/readings?limit=5000`); }
};
const STALE_MS = 5*60e3;
const isFresh = () => isDemo() || (state.cloudOk && state.latest && Date.now()-state.latest.ts < STALE_MS);

async function poll(){
  const src = state.cfg.source;
  if(src==='demo'){
    const r=demoReading(); state.latest=r; state.lastSync=Date.now();
    state.history.push(r); if(state.history.length>1500) state.history.shift();
  } else {
    try{
      const rows = (await ADAPTERS[src](state.cfg)).map(clean).filter(r=>isFinite(r.ts)).sort((a,b)=>a.ts-b.ts);
      if(state.cfg.source!==src) return;
      state.history=rows; state.latest=rows.at(-1)||null; state.cloudOk=true; state.lastSync=Date.now();
      if(src==='api') state.anomaly = await getJSON(state.cfg.api.replace(/\/$/,'')+'/api/anomaly').catch(()=>null);
    }catch(e){ state.cloudOk=false; }
  }
  checkAlerts();
}

/* ---------- Rule engine ---------- */
function status(k,v){
  if(v===null||v===undefined) return {s:'offline'};
  const [cl,wl,wh,ch]=state.th[k];
  if(cl!==null&&v<cl) return {s:'critical',dir:'low'};
  if(ch!==null&&v>ch) return {s:'critical',dir:'high'};
  if(wl!==null&&v<wl) return {s:'warning',dir:'low'};
  if(wh!==null&&v>wh) return {s:'warning',dir:'high'};
  return {s:'normal'};
}
/* In live mode, readings older than 5 minutes are not treated as current. */
const current = k => isFresh() && state.latest ? state.latest[k] : null;
function score(reading){
  if(!reading || PARAMS.every(k=>reading[k]===null)) return null;
  let s=100;
  PARAMS.forEach(k=>{ const x=status(k,reading[k]).s, w=(k==='do'||k==='nh3')?1.3:1;
    if(x==='warning') s-=12*w; else if(x==='critical') s-=30*w; else if(x==='offline') s-=5; });
  return Math.max(0,Math.round(s));
}
function overall(){
  const st=PARAMS.map(k=>status(k,current(k)).s);
  if(st.every(s=>s==='offline')) return 'unknown';
  if(st.includes('critical')) return 'crit_cond';
  if(st.includes('warning')||st.includes('offline')||score(state.latest)<80) return 'attention';
  return 'healthy';
}
/* Least-squares slope per hour over the recent window */
function slope(k, hours=3){
  const now=state.latest?.ts||Date.now();
  const pts=state.history.filter(r=>r.ts>=now-hours*HOUR && r[k]!==null).map(r=>[(r.ts-now)/HOUR,r[k]]);
  if(pts.length<3 || pts.at(-1)[0]-pts[0][0] < 1) return 0;
  const mx=pts.reduce((a,p)=>a+p[0],0)/pts.length, my=pts.reduce((a,p)=>a+p[1],0)/pts.length;
  const den=pts.reduce((a,p)=>a+(p[0]-mx)**2,0);
  return den ? pts.reduce((a,p)=>a+(p[0]-mx)*(p[1]-my),0)/den : 0;
}
function projections(){
  return PARAMS.flatMap(k=>{
    const v=current(k); if(status(k,v).s!=='normal') return [];
    const m=slope(k,6); if(Math.abs(m) < META[k].amp*.08) return [];
    const [,wl,wh]=state.th[k], lim = m>0?wh:wl; if(lim===null) return [];
    const h=(lim-v)/m; return h>0&&h<=6 ? [{k,h:Math.max(.5,h).toFixed(1)}] : [];
  });
}
function suddenTemp(){
  const v=current('temp'); if(v===null) return false;
  const old=state.history.find(r=>r.ts>=state.latest.ts-3*HOUR && r.temp!==null);
  return old && Math.abs(v-old.temp)>=3;
}
function weatherImpacts(){
  const w=state.weather; if(!w) return [];
  const h=w.hours, temps=h.map(x=>x.temp), rain=h.reduce((a,x)=>a+x.rain,0), max=Math.max(...temps);
  const out=[];
  if(rain>=35) out.push('wi_heavy'); else if(rain>=5) out.push('wi_rain');
  if(max>=35) out.push('wi_hot');
  if(max>=31 && h.slice(0,12).reduce((a,x)=>a+x.cloud,0)/12>=70) out.push('wi_humid');
  if(max-Math.min(...temps)>=10) out.push('wi_swing');
  return out;
}
function recommendations(){
  const list=[], add=(id,cat,risk,farmer,k)=>list.push({id,cat,risk,farmer,k});
  PARAMS.forEach(k=>{
    const x=status(k,current(k));
    if(x.s==='offline') add('sensor', 'now','medium',true,k);
    else if(x.s!=='normal'){ const id=`${k}_${x.dir}`; if(R[id]) add(id, x.s==='critical'?'now':'prev', x.s==='critical'?'high':'medium', true, k); }
  });
  const wi=weatherImpacts();
  if(wi.includes('wi_heavy')) add('rain','prev','medium',true);
  if(wi.includes('wi_hot')||wi.includes('wi_humid')) add('hot','prev','medium',true);
  projections().forEach(p=>add('trend','prev','medium',true,p.k));
  add('routine','routine','low',true); add('clean','routine','low',true);
  const rank={high:0,medium:1,low:2};
  return list.sort((a,b)=>rank[a.risk]-rank[b.risk]);
}

/* ---------- Alerts (stored separately for demo and each live source) ---------- */
const alertKey = () => isDemo() ? 'alerts_demo_'+state.pond : 'alerts_'+state.cfg.source;
let active = {};
function pushAlert(a){
  const al={id:Date.now()+'-'+Math.random().toString(36).slice(2,6), ts:Date.now(), read:false, ...a};
  state.alerts.unshift(al); state.alerts=state.alerts.slice(0,200); store.set(alertKey(),state.alerts);
  if(!al.seed && al.sev!=='info' && window.onNewAlert) window.onNewAlert(al);
}
function condition(key, sig, make){
  if(sig){ if(active[key]!==sig){ pushAlert(make()); active[key]=sig; } }
  else delete active[key];
}
function checkAlerts(){
  if(!isDemo() && !isFresh()){
    condition('link','stale',()=>({type:'sensor',sev:'warning',k:null,msg:'live_down'}));
    return;
  }
  delete active.link;
  PARAMS.forEach(k=>{
    const v=current(k), x=status(k,v), prev=active[k];
    if(x.s==='normal'){ if(prev){ pushAlert({type:'info',sev:'info',k,value:v,msg:'a_normal'}); delete active[k]; } return; }
    const sig = x.s+(x.dir||'');
    condition(k,sig,()=> x.s==='offline' ? {type:'sensor',sev:'warning',k,value:null,msg:'a_sensor'}
      : {type:x.s,sev:x.s,k,value:v,msg:`a_${x.s==='critical'?'crit':'warn'}_${x.dir}`,rec:`${k}_${x.dir}`});
  });
  condition('trendT', slope('temp',3)>.8 && status('temp',current('temp')).s==='normal' ? 'up':null, ()=>({type:'warning',sev:'warning',k:'temp',value:current('temp'),msg:'a_trend',rec:'temp_high'}));
  condition('sudden', suddenTemp()?'y':null, ()=>({type:'warning',sev:'warning',k:'temp',value:current('temp'),msg:'a_sudden',rec:'trend'}));
}
function weatherAlerts(){
  const w=state.weather; if(!w) return;
  weatherImpacts().forEach(id=>{
    const sig=`${w.demo?'d':'l'}:${w.name}:${new Date().toDateString()}`;
    if(state.alerts.some(a=>a.msg===id && a.sig===sig)) return;
    const rain=w.hours.reduce((a,x)=>a+x.rain,0);
    pushAlert({type:'weather',sev:'warning',k:null,msg:id,sig,wdemo:w.demo,valueText: (id==='wi_rain'||id==='wi_heavy') ? `${rain.toFixed(0)} mm / 24 h` : `${Math.max(...w.hours.map(x=>x.temp)).toFixed(0)} °C`});
  });
}

/* ---------- Weather: Open-Meteo (free, no key) with labelled sample fallback ---------- */
function sampleWeather(heavy){
  const now=new Date(); now.setMinutes(0,0,0);
  const hours=Array.from({length:24},(_,i)=>{ const ts=+now+i*HOUR, d=Math.sin((new Date(ts).getHours()-9)/24*2*Math.PI);
    return {ts,temp:29+4*d-(heavy?3:0),rain:heavy&&i>2&&i<15?5.5:0,cloud:heavy?92:45,code:heavy&&i>2&&i<15?63:2}; });
  const days=Array.from({length:7},(_,i)=>({ts:+now+i*24*HOUR,max:33-(heavy&&i<2?4:i%3),min:24+i%2,rain:heavy&&i<2?55:i%4===3?6:0,code:heavy&&i<2?63:2}));
  const at=(h,m)=>new Date(now).setHours(h,m);
  return {demo:true,name:'Bhimavaram (sample)',cur:{temp:hours[0].temp,hum:heavy?91:68,rain:heavy?2:0,wind:heavy?24:11,cloud:hours[0].cloud,code:heavy?61:2},hours,days,sunrise:at(6,18),sunset:at(17,30)};
}
async function loadWeather(){
  const loc=store.get('loc',{name:'Bhimavaram',lat:16.5449,lon:81.5212});
  if(isDemo() && state.scenario==='rain'){ state.weather=sampleWeather(true); }
  else try{
    const j=await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,cloud_cover,weather_code&hourly=temperature_2m,precipitation,cloud_cover,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code,sunrise,sunset&timezone=auto&timeformat=unixtime&forecast_days=7`);
    const c=j.current, H=j.hourly, D=j.daily, i0=Math.max(0,H.time.findIndex(x=>x*1000>Date.now()-HOUR));
    state.weather={demo:false,name:loc.name,
      cur:{temp:c.temperature_2m,hum:c.relative_humidity_2m,rain:c.precipitation,wind:c.wind_speed_10m,cloud:c.cloud_cover,code:c.weather_code},
      hours:H.time.slice(i0,i0+24).map((x,n)=>({ts:x*1000,temp:H.temperature_2m[i0+n],rain:H.precipitation[i0+n],cloud:H.cloud_cover[i0+n],code:H.weather_code[i0+n]})),
      days:D.time.map((x,n)=>({ts:x*1000,max:D.temperature_2m_max[n],min:D.temperature_2m_min[n],rain:D.precipitation_sum[n],code:D.weather_code[n]})),
      sunrise:D.sunrise[0]*1000, sunset:D.sunset[0]*1000};
  }catch(e){ state.weather=sampleWeather(false); }
  weatherAlerts();
}

function resetData(){
  state.history=[]; state.latest=null; state.lastSync=null; state.cloudOk=false; state.anomaly=null; state.seq=0; active={};
  state.alerts=store.get(alertKey(),null);
  if(isDemo()) state.history=demoHistory();
  if(state.alerts===null){
    state.alerts=[];
    if(isDemo()){
      const h=state.history;
      pushAlert({seed:true,read:true,ts:h.at(-101).ts,type:'warning',sev:'warning',k:'do',value:4.3,msg:'a_warn_low',rec:'do_low'});
      pushAlert({seed:true,read:true,ts:h.at(-56).ts,type:'warning',sev:'warning',k:'nh3',value:.07,msg:'a_warn_high',rec:'nh3_high'});
      state.alerts.sort((a,b)=>b.ts-a.ts);
    }
  }
}
