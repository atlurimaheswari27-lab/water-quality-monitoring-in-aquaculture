/* Pages, routing and events */
const NAV=['home','dashboard','about','how','sensors','ai','weather','alerts','reco','history'];
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const COL={normal:'#12915a',warning:'#e07a00',critical:'#d63031',offline:'#7b8a94',info:'#0b7fab'};
const loc=()=>lang==='te'?'te-IN':'en-IN';
const fTime=ts=>ts?new Date(ts).toLocaleTimeString(loc(),{hour:'2-digit',minute:'2-digit'}):t('never');
const fDT=ts=>new Date(ts).toLocaleString(loc(),{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
const fDay=ts=>new Date(ts).toLocaleDateString(loc(),{day:'2-digit',month:'short'});
const isoDay=ts=>{const d=new Date(ts);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const fmt=(k,v)=>v===null||v===undefined?'—':v.toFixed(META[k].dp);
const pill=(s,label)=>`<span class="pill ${s}">${{normal:'✔',warning:'▲',critical:'✖',offline:'⦸',info:'ℹ'}[s]} ${label||t(s)}</span>`;
const srcName=()=>t({demo:'src_demo',thingspeak:'src_ts',firebase:'src_fb',api:'src_api'}[state.cfg.source]);
const ui={range:'daily',filter:'all',hParam:'all',from:'',to:'',cmp:'do',a:'',b:'',step:0,playing:null,test:null,notifyMsg:''};

/* ---------- illustrations (original SVG) ---------- */
const fish=(c,cls)=>`<svg class="fish ${cls}" viewBox="0 0 64 32" aria-hidden="true"><path fill="${c}" d="M4 16C16 0 40 2 50 14L62 5V27L50 18C40 30 16 32 4 16Z"/><circle cx="16" cy="13" r="2.5" fill="#06364a"/></svg>`;
const prawn=cls=>`<svg class="fish ${cls}" viewBox="0 0 80 44" aria-hidden="true"><g fill="none" stroke="#ffb49a" stroke-width="1.5" stroke-linecap="round"><path d="M16 17Q4 4 1 12M17 15Q24 0 52 3"/><path d="M24 28l-5 10M31 29l-3 11M38 29l-1 11M45 29l1 10M52 28l3 9"/></g><path fill="#ff8f70" d="M6 21L21 14C34 6 56 8 66 20C70 25 70 30 67 33L78 32L72 38L76 43L63 40L59 34C62 30 61 27 57 26C46 31 28 31 18 25Z"/><path fill="none" stroke="#d9603f" stroke-width="1.5" d="M33 11q-4 9-1 18M43 11q-3 9 0 18M53 13q-4 7-2 14M61 18q-5 4-4 8"/><circle cx="19" cy="18" r="2.6" fill="#06364a"/></svg>`;
function sensorArt(k){
  const tip={ph:'<circle cx="60" cy="86" r="11" fill="#a8e6cf"/>',temp:'<rect x="54" y="72" width="12" height="28" rx="6" fill="#c9d6de"/>',do:'<rect x="46" y="74" width="28" height="18" rx="4" fill="#0b7fab"/><circle cx="84" cy="70" r="4" fill="#8fd8f0"/><circle cx="92" cy="56" r="3" fill="#8fd8f0"/>',turb:'<path d="M44 72h12v26H44zM64 72h12v26H64z" fill="#34495e"/><path d="M56 84h8" stroke="#ffb142" stroke-width="3" stroke-dasharray="2 2"/>',nh3:'<rect x="48" y="74" width="24" height="22" rx="11" fill="#9b8cd9"/>',cl:'<rect x="48" y="74" width="24" height="22" rx="4" fill="#e9c46a"/>',level:'<path d="M42 74h36l-6 14H48z" fill="#34495e"/><path d="M45 96q15 8 30 0M40 104q20 11 40 0" stroke="#0b7fab" stroke-width="2" fill="none"/>'}[k];
  return `<svg class="sart" viewBox="0 0 120 120" aria-hidden="true"><rect x="0" y="62" width="120" height="58" fill="#d5f1f5"/><path d="M60 4v14" stroke="#06364a" stroke-width="4"/><rect x="44" y="16" width="32" height="24" rx="6" fill="#06364a"/><circle cx="52" cy="28" r="3" fill="#4be38a"/><rect x="53" y="40" width="14" height="36" fill="#5a7786"/>${tip}</svg>`;
}
function pondScene(){
  return `<svg class="scene" viewBox="0 0 1200 420" preserveAspectRatio="${innerWidth<760?'xMaxYMax':'xMidYMax'} slice" aria-hidden="true">
  <circle cx="1010" cy="80" r="42" fill="#ffe29a"/>
  <path d="M0 190Q200 110 420 180T860 165T1200 150V420H0Z" fill="#3f9d78"/>
  <path d="M0 220Q300 185 600 222T1200 205V420H0Z" fill="#2f7f63"/>
  <path d="M0 262Q150 240 300 262T600 262T900 262T1200 262V420H0Z" fill="#1596ad"/>
  <path class="ripple" d="M0 300Q150 285 300 300T600 300T900 300T1200 300V420H0Z" fill="#0b6f8f" opacity=".8"/>
  ${[760,880,1000].map((x,i)=>`<g class="bob" style="animation-delay:${i*.7}s"><rect x="${x}" y="238" width="46" height="30" rx="7" fill="#fff"/><circle cx="${x+11}" cy="253" r="4" fill="#12915a"/><path d="M${x+23} 268v58" stroke="#e6f6f8" stroke-width="4"/><rect x="${x+16}" y="322" width="14" height="22" rx="6" fill="#ffd166"/><path d="M${x+14} 228q9-10 18 0M${x+7} 220q16-18 32 0" stroke="#fff" stroke-width="3" fill="none"/></g>`).join('')}
  </svg>`;
}

/* ---------- shared blocks ---------- */
function banner(){
  const cls=isDemo()?'demo':isFresh()?'live':'down';
  return `<div class="banner ${cls}">${isDemo()?t('demo_badge'):t(isFresh()?'live_badge':'live_down',{src:srcName()})}</div>`;
}
const head=(k,p)=>`<header class="phead"><h1>${t(k)}</h1><p>${t(p)}</p></header>`;
const last24=k=>{const end=state.latest?.ts||Date.now(); return state.history.filter(r=>r.ts>=end-24*HOUR).map(r=>r[k])};
function rangeRows(range){
  const hrs={daily:24,weekly:168,monthly:720}[range], end=state.latest?.ts||Date.now();
  const rows=state.history.filter(r=>r.ts>=end-hrs*HOUR);
  const bucket={daily:.25,weekly:3,monthly:12}[range]*HOUR, map=new Map();
  rows.forEach(r=>{const b=Math.floor(r.ts/bucket); if(!map.has(b)) map.set(b,[]); map.get(b).push(r)});
  return [...map.values()].map(g=>{const o={ts:g.at(-1).ts}; PARAMS.forEach(k=>{const v=g.map(r=>r[k]).filter(x=>x!==null); o[k]=v.length?v.reduce((a,x)=>a+x,0)/v.length:null}); return o});
}
function trendCharts(range, keys){
  const rows=rangeRows(range), fx=(x,full)=>full?fDT(x):range==='daily'?fTime(x):fDay(x);
  return `<div class="grid g2">${keys.map(k=>{const th=state.th[k]; return `<article class="card"><h3>${META[k].icon} ${t('p_'+k)} <small>(${META[k].unit})</small></h3>${lineChart([{name:t('p_'+k),color:'#0b7fab',pts:rows.map(r=>[r.ts,r[k]])}],{band:[th[1],th[2]],fmtX:fx,dp:META[k].dp,unit:META[k].unit})}</article>`}).join('')}</div><p class="muted">${t('safe_band')}</p>`;
}
const rangeTabs=()=>`<div class="tabs">${['daily','weekly','monthly'].map(r=>`<button data-act="range" data-v="${r}" class="${ui.range===r?'on':''}">${t(r)}</button>`).join('')}</div>`;
function monitorCards(){
  const sc=isFresh()?score(state.latest):null, o=overall(), os={healthy:'normal',attention:'warning',crit_cond:'critical',unknown:'offline'}[o];
  const scores=state.history.slice(-30).map(score);
  const card=(icon,name,val,unit,s,values,label)=>`<article class="card mon ${s}"><div class="mtop"><span class="ico">${icon}</span><span class="dot"></span></div><h3>${name}</h3><div class="big">${val} <small>${unit}</small></div>${pill(s,label)}${spark(values,COL[s])}<div class="muted tiny">${t('updated')}: ${fTime(state.latest?.ts)} · ${t(isDemo()?'simulated':'real')}</div></article>`;
  return `<div class="grid g4">${card('🐟',t('p_monitor'),sc??'—','/100',os,scores,t(o))}${PARAMS.map(k=>{const v=current(k),s=status(k,v).s; return card(META[k].icon,t('p_'+k),fmt(k,v),META[k].unit,s,state.history.slice(-30).map(r=>r[k]))}).join('')}</div>`;
}
function scoreCard(){
  const sc=isFresh()?score(state.latest):null, o=overall(), s={healthy:'normal',attention:'warning',crit_cond:'critical',unknown:'offline'}[o];
  return `<article class="card center"><h3>${t('p_score')}</h3>${ring(sc,COL[s])}<div>${pill(s,t(o))}</div></article>`;
}
function recoCard(r){
  const x=R[r.id], name=r.k?` — ${t('p_'+r.k)}`:'';
  const s=r.risk==='high'?'critical':r.risk==='medium'?'warning':'normal';
  return `<article class="card reco ${s}"><h3>${tr(x[0])}${name}</h3><p class="act">👉 ${tr(x[2])}</p><dl><dt>${t('r_reason')}</dt><dd>${tr(x[1])}</dd><dt>${t('r_risk')}</dt><dd>${pill(s,t(r.risk))}</dd><dt>${t('r_priority')}</dt><dd>${t(r.cat==='now'?'c_now':r.cat==='prev'?'c_prev':'c_routine')}</dd><dt>${t('r_benefit')}</dt><dd>${tr(x[3])}</dd><dt>${t('r_farmer')}</dt><dd>${t(r.farmer?'yes':'no')}</dd></dl></article>`;
}
const alertTitle=a=>a.msg==='live_down'?t('live_down',{src:srcName()}):t(a.msg,{p:a.k?t('p_'+a.k):''});
const alertAction=a=>a.type==='weather'?t(a.msg):a.msg==='a_sensor'||a.msg==='live_down'?tr(R.sensor[2]):a.rec?tr(R[a.rec][2]):t('all_ok');
function alertCard(a){
  const val=a.valueText||(a.k&&a.value!=null?`${fmt(a.k,a.value)} ${META[a.k].unit}`:'—');
  const kind=a.type==='weather'?t('a_weather'):a.type==='sensor'?t('sensor'):t(a.type);
  const body=`${alertTitle(a)} (${val}) — ${alertAction(a)}${(isDemo()||a.wdemo)?' [DEMO]':''}`;
  return `<article class="card alert ${a.sev} ${a.type} ${a.read?'isread':''}"><div class="row"><span class="pill ${a.sev}">${kind}</span>${isDemo()||a.wdemo?'<span class="tag">DEMO</span>':''}<span class="muted tiny">${t('datetime')}: ${fDT(a.ts)}</span></div><h3>${alertTitle(a)}</h3><dl><dt>${t('param')}</dt><dd>${a.k?t('p_'+a.k):a.type==='weather'?t('weather'):t('device')}</dd><dt>${t('detected')}</dt><dd>${val}</dd><dt>${t('severity')}</dt><dd>${t(a.sev)}</dd><dt>${t('action')}</dt><dd>${alertAction(a)}</dd></dl><div class="row">${a.read?`<span class="muted">✔ ${t('read')}</span>`:`<button class="btn sm" data-act="read" data-v="${a.id}">${t('mark_read')}</button>`}<a class="btn sm ghost" href="sms:?body=${encodeURIComponent(body)}">${t('sms')}</a><a class="btn sm ghost" href="mailto:?subject=${encodeURIComponent(t('title'))}&body=${encodeURIComponent(body)}">${t('email')}</a></div></article>`;
}
function impactList(){
  const w=weatherImpacts();
  return `${state.weather?.demo?`<div class="banner demo">${t('w_demo')}</div>`:''}<ul class="impact">${!state.weather?`<li>${t('w_loading')}</li>`:w.length?w.map(k=>`<li class="warn">⚠ ${t(k)}</li>`).join(''):`<li>✔ ${t('wi_none')}</li>`}</ul>`;
}
const STEP_ICONS=['⚙️','📡','🧮','☁️','🧠','🔀','🔔','💡','🐟'];

/* ---------- pages ---------- */
const PAGES={
home(){return `<section class="hero">${pondScene()}${fish('#ffb26b','f1')}${fish('#ffd166','f2')}${fish('#a8e6cf','f3')}${prawn('s1')}${prawn('s2')}<div class="htext"><h1>${t('hero_h')}</h1><p>${t('hero_s')}</p><div class="row"><a class="btn" href="#how">${t('b_explore')}</a><a class="btn alt" href="#dashboard">${t('b_live')}</a><a class="btn ghost light" href="#ai">${t('b_ai')}</a></div></div></section>
${banner()}<div class="grid g3">${scoreCard()}<article class="card"><h3>${t('top_actions')}</h3>${recommendations().slice(0,2).map(r=>`<p>👉 ${tr(R[r.id][2])}</p>`).join('')}<a href="#reco">${t('view_all')} →</a></article><article class="card"><h3>${t('wimpact')}</h3>${impactList()}<a href="#weather">${t('view_all')} →</a></article></div>
<section class="final"><h2>${t('final_h')}</h2><p>${t('tagline')}</p><h3>${t('goals')}</h3><div class="chips">${t('st9d').split('|').map(x=>`<span>✔ ${x}</span>`).join('')}</div></section>`},

about(){return `${head('n_about','ab_p')}<div class="grid g3">${[1,2,3,4,5,6,7].map(i=>`<article class="card"><div class="ico">${['💧','🐟','⚠️','📡','🧠','🔔','💡'][i-1]}</div><h3>${t('ab'+i)}</h3><p>${t('ab'+i+'d')}</p></article>`).join('')}</div><h2>${t('arch')}</h2><div class="arch">${t('arch_n').split('|').map((n,i)=>`<div class="node" style="animation-delay:${i*.1}s"><span>${['📡','🔌','🧮','☁️','🧠','🔔','💡','🐟'][i]}</span>${n}</div>`).join('<div class="arrow">➜</div>')}</div>`},

how(){
  const abnormal=overall()!=='healthy';
  const items=Array.from({length:9},(_,i)=>{const n=i+1, on=ui.step===i;
    const detail= n===6 ? `<div class="branches"><div class="branch ok ${!abnormal?'cur':''}"><b>${t('br_ok')}</b><ul>${t('st6ok').split('|').map(x=>`<li>${x}</li>`).join('')}</ul></div><div class="branch bad ${abnormal?'cur':''}"><b>${t('br_bad')}</b><ul>${t('st6bad').split('|').map(x=>`<li>${x}</li>`).join('')}</ul></div></div><p>${t('now_status')}: <b>${t(abnormal?'br_bad':'br_ok')}</b> (${t(overall())})</p>` : `<ul>${t(`st${n}d`).split('|').map(x=>`<li>${x}</li>`).join('')}</ul>`;
    return `<li class="fstep ${on?'on':''} ${i<ui.step?'done':''}"><button data-act="step" data-v="${i}" aria-expanded="${on}"><span class="num">${STEP_ICONS[i]}</span><span><small>${t('step')} ${n}</small><br>${t('st'+n)}</span></button>${on||n===6?`<div class="fdetail card">${detail}</div>`:''}</li>`}).join('');
  return `${head('n_how','how_p')}<button class="btn" data-act="play">${ui.playing?'⏸ '+t('stop'):'▶ '+t('play')}</button><ol class="flow">${items}</ol>`},

sensors(){const c=state.cfg;
  const devOk=!isDemo()&&isFresh();
  return `${head('n_sensors','sense_p')}${banner()}<div class="grid g4 status">${[[t('device'),isDemo()?t('demo_not_conn'):t(devOk?'connected':'disconnected'),devOk],[t('cloud'),isDemo()?t('demo_not_conn'):t(state.cloudOk?'connected':'disconnected'),!isDemo()&&state.cloudOk],[t('last_sync'),isDemo()?`${fTime(state.lastSync)} (${t('simulated')})`:fTime(state.lastSync),devOk],[t('source'),srcName(),devOk]].map(x=>`<article class="card"><small>${x[0]}</small><div><span class="led ${x[2]?'on':''}"></span> <b>${x[1]}</b></div></article>`).join('')}</div>
<div class="grid g4">${PARAMS.map(k=>{const v=current(k),s=status(k,v).s,th=state.th[k];return `<article class="card">${sensorArt(k)}<h3>${t('s_'+k)}</h3><p class="muted">${t('d_'+k)}</p><dl><dt>${t('reading')}</dt><dd class="strong">${fmt(k,v)} ${META[k].unit}</dd><dt>${t('unit')}</dt><dd>${META[k].unit}</dd><dt>${t('range')}</dt><dd>${th[1]!==null&&th[2]!==null?`${th[1]} – ${th[2]}`:th[1]!==null?`≥ ${th[1]}`:`≤ ${th[2]}`}</dd><dt>${t('working')}</dt><dd>${t(v===null?'not_working':isDemo()?'simulated':'ok')}</dd><dt>${t('connection')}</dt><dd>${v===null?t('disconnected'):isDemo()?t('demo_not_conn'):t('connected')}</dd></dl>${pill(s)}</article>`}).join('')}</div>
<article class="card"><h2>${t('conn_h')}</h2><p>${t('conn_p')}</p><form id="connForm" class="form"><label>${t('source')}<select name="source">${['demo','thingspeak','firebase','api'].map((s,i)=>`<option value="${s}" ${c.source===s?'selected':''}>${t(['src_demo','src_ts','src_fb','src_api'][i])}</option>`).join('')}</select></label>
<label data-for="thingspeak">${t('ch_id')}<input name="channel" value="${esc(c.channel)}"></label><label data-for="thingspeak">${t('read_key')}<input name="key" value="${esc(c.key)}"></label><label data-for="firebase">${t('db_url')}<input name="fbUrl" placeholder="https://your-project.firebaseio.com" value="${esc(c.fbUrl)}"></label><label data-for="firebase">${t('db_path')}<input name="fbPath" value="${esc(c.fbPath)}"></label><label data-for="api">${t('api_url')}<input name="api" value="${esc(c.api)}"></label><button class="btn">${t('save_connect')}</button></form><p class="muted">${t('pond_note')}</p></article>`},

dashboard(){
  const T_=ui.test;
  return `${head('n_dashboard','dash_p')}${banner()}${monitorCards()}<div class="grid g3">${scoreCard()}<article class="card"><h3>${t('top_actions')}</h3>${overall()==='healthy'?`<p>✔ ${t('all_ok')}</p>`:recommendations().filter(r=>r.cat!=='routine').slice(0,3).map(r=>`<p>👉 <b>${tr(R[r.id][0])}.</b> ${tr(R[r.id][2])}</p>`).join('')}<a href="#reco">${t('view_all')} →</a></article><article class="card"><h3>${t('recent_alerts')}</h3>${state.alerts.slice(0,4).map(a=>`<p class="mini ${a.sev}">${alertTitle(a)}<br><small>${fDT(a.ts)}</small></p>`).join('')||`<p>${t('no_alerts')}</p>`}<a href="#alerts">${t('view_all')} →</a></article></div>
<h2>${t('trend24')}</h2>${trendCharts('daily',['do','temp','ph','level'])}
<article class="card"><h3>${t('test_h')}</h3><p class="muted">${t('test_p')}</p><form id="testForm" class="form"><label>pH<input name="ph" type="number" step="0.01" min="0" max="14" value="${T_?.ph??''}" required></label><label>${t('p_temp')} (°C)<input name="temp" type="number" step="0.1" min="0" max="50" value="${T_?.temp??''}" required></label><button class="btn">${t('check')}</button></form>${T_?`<div class="row">${['ph','temp'].map(k=>{const x=status(k,T_[k]);return `<div>${t('p_'+k)}: <b>${T_[k]}</b> ${pill(x.s)}${x.dir?`<p>👉 ${tr(R[k+'_'+x.dir][2])}</p>`:''}</div>`}).join('')}</div>`:''}</article>`},

ai(){
  const rows=state.history, end=state.latest?.ts||Date.now(), avg=(k,a,b)=>{const v=rows.filter(r=>r.ts>end-a*HOUR&&r.ts<=end-b*HOUR&&r[k]!==null).map(r=>r[k]);return v.length?v.reduce((x,y)=>x+y,0)/v.length:null};
  const abn=PARAMS.filter(k=>status(k,current(k)).s!=='normal'), pr=projections();
  const an=state.cfg.source!=='api'||!state.anomaly?t('anom_off'):state.anomaly.ready?t(state.anomaly.anomaly?'anom_yes':'anom_no'):t('anom_more');
  return `${head('n_ai','ai_p')}${banner()}<div class="notice">🔎 ${t('rule_label')}</div>
<div class="grid g3">${scoreCard()}<article class="card span2"><h3>${t('wq')}</h3><div class="scroll"><table><tr><th>${t('param')}</th><th>${t('value')}</th><th>${t('severity')}</th></tr>${PARAMS.map(k=>`<tr><td>${t('p_'+k)}</td><td>${fmt(k,current(k))} ${META[k].unit}</td><td>${pill(status(k,current(k)).s)}</td></tr>`).join('')}</table></div><p class="muted">${t('score_how')}</p></article></div>
<div class="grid g2"><article class="card"><h3>${t('abn')}</h3>${abn.length?abn.map(k=>`<p>${pill(status(k,current(k)).s)} ${t('p_'+k)}: ${fmt(k,current(k))} ${META[k].unit}</p>`).join(''):`<p>✔ ${t('none_abn')}</p>`}<h3>${t('anom_h')}</h3><p>${an}</p></article>
<article class="card"><h3>${t('pred')}</h3>${pr.length?pr.map(p=>`<p>▲ ${t('pred_item',{p:t('p_'+p.k),h:p.h})}</p>`).join(''):`<p>✔ ${t('pred_none')}</p>`}<h3>${t('wimpact')}</h3>${impactList()}</article>
<article class="card span2"><h3>${t('pattern')}</h3><div class="chips light">${PARAMS.map(k=>{const a=avg(k,24,0),b=avg(k,192,24);if(a===null||b===null)return `<span>${t('p_'+k)}: ${t('nodata')}</span>`;const d=a-b,w=Math.abs(d)<META[k].amp*.25?'steady':d>0?'higher':'lower';return `<span>${t('p_'+k)}: <b>${t(w)}</b> (${fmt(k,a)} / ${fmt(k,b)})</span>`}).join('')}</div></article></div>
${rangeTabs()}${trendCharts(ui.range,['temp','ph','do','level','nh3','turb'])}<h2>${t('recos')}</h2><div class="grid g3">${recommendations().slice(0,3).map(recoCard).join('')}</div><a class="btn" href="#reco">${t('view_all')}</a>`},

weather(){
  const w=state.weather, code=c=>c>=95?['⛈️','wc_storm']:c>=71&&c<=77?['❄️','wc_snow']:c>=51?['🌧️','wc_rain']:c>=45?['🌫️','wc_fog']:c>=2?['☁️','wc_cloud']:['☀️','wc_clear'];
  const ctl=`<form id="locForm" class="form"><label>${t('search_ph')}<input name="q" required></label><button class="btn">${t('search')}</button><button type="button" class="btn ghost" data-act="geo">📍 ${t('my_loc')}</button><button type="button" class="btn ghost" data-act="wref">↻ ${t('refresh')}</button></form><p id="locMsg" class="muted"></p>`;
  if(!w) return head('n_weather','w_p')+ctl+`<div class="loader"></div>`;
  const c=w.cur, rain24=w.hours.reduce((a,x)=>a+x.rain,0), [ic,nm]=code(c.code);
  return `${head('n_weather','w_p')}${ctl}<div class="banner ${w.demo?'demo':'live'}">${t(w.demo?'w_demo':'w_live')} · ${esc(w.name)}</div>
<article class="card wnow"><div class="wicon">${ic}</div><div><small>${t('cur_w')}</small><div class="big">${t(nm)}</div></div><div><small>${t('air')}</small><div class="big">${c.temp.toFixed(1)} °C</div></div><div><small>${t('water_now')} · ${t(isDemo()?'simulated':'real')}</small><div class="big">${fmt('temp',current('temp'))} °C</div></div></article>
<div class="grid g4">${[['💧','humidity',c.hum+' %'],['🌧️','rain',c.rain.toFixed(1)+' mm'],['☔','rain24',rain24.toFixed(1)+' mm'],['💨','wind',c.wind.toFixed(0)+' km/h'],['☁️','cloudc',c.cloud+' %'],['🌅','sunrise',fTime(w.sunrise)],['🌇','sunset',fTime(w.sunset)]].map(x=>`<article class="card"><span class="ico">${x[0]}</span><small>${t(x[1])}</small><div class="big">${x[2]}</div></article>`).join('')}</div>
<article class="card"><h3>${t('wimpact')}</h3>${impactList()}</article>
<div class="grid g2"><article class="card"><h3>${t('next24')}: ${t('air')} (°C)</h3>${lineChart([{name:t('air'),color:'#e07a00',pts:w.hours.map(h=>[h.ts,h.temp])}],{fmtX:fTime,unit:'°C'})}</article><article class="card"><h3>${t('next24')}: ${t('rain')} (mm)</h3>${lineChart([{name:t('rain'),color:'#0b7fab',pts:w.hours.map(h=>[h.ts,h.rain])}],{fmtX:fTime,unit:'mm'})}</article></div>
<div class="strip">${w.hours.map(h=>`<div><small>${fTime(h.ts)}</small><span>${code(h.code)[0]}</span><b>${h.temp.toFixed(0)}°</b><small>${h.rain.toFixed(1)} mm</small></div>`).join('')}</div>
<h2>${t('forecast')}</h2><div class="strip">${w.days.map(d=>`<div><small>${fDay(d.ts)}</small><span>${code(d.code)[0]}</span><b>${d.max.toFixed(0)}° / ${d.min.toFixed(0)}°</b><small>${d.rain.toFixed(0)} mm</small></div>`).join('')}</div>`},

alerts(){
  const f=ui.filter, match=a=>f==='all'||a.type===f, list=state.alerts.filter(match), un=list.filter(a=>!a.read), rd=list.filter(a=>a.read);
  const perm='Notification'in window?Notification.permission:'denied';
  return `${head('n_alerts','al_p')}${banner()}<div class="tabs">${['all','critical','warning','info','weather','sensor'].map(x=>`<button data-act="filter" data-v="${x}" class="${f===x?'on':''}">${t(x)}</button>`).join('')}</div>
<div class="row"><button class="btn sm" data-act="readall">${t('mark_all')}</button><button class="btn sm ghost" data-act="notify">${t(perm==='granted'?'notify_ok':'notify_on')}</button><button class="btn sm ghost" data-act="clear">${t('clear_hist')}</button></div>${ui.notifyMsg?`<p>${t(ui.notifyMsg)}</p>`:''}<p class="muted">${t('notify_note')}</p>
<h2>${t('active')} (${un.length})</h2><div class="grid g2">${un.slice(0,20).map(alertCard).join('')||`<p>${t('no_alerts')}</p>`}</div><h2>${t('history')} (${rd.length})</h2><div class="grid g2">${rd.slice(0,20).map(alertCard).join('')||`<p>${t('no_alerts')}</p>`}</div>
<article class="card"><h2>${t('th_h')}</h2><p class="muted">${t('th_p')}</p><form id="thForm"><div class="scroll"><table><tr><th>${t('param')}</th><th>${t('cl_low')}</th><th>${t('w_low')}</th><th>${t('w_high')}</th><th>${t('cl_high')}</th></tr>${PARAMS.map(k=>`<tr><td>${t('p_'+k)} (${META[k].unit})</td>${state.th[k].map((v,i)=>`<td><input type="number" step="any" name="${k}_${i}" value="${v??''}" aria-label="${t('p_'+k)} ${t(['cl_low','w_low','w_high','cl_high'][i])}"></td>`).join('')}</tr>`).join('')}</table></div><div class="row"><button class="btn">${t('save')}</button><button type="button" class="btn ghost" data-act="threset">${t('reset')}</button><span id="thMsg"></span></div></form></article>`},

reco(){const all=recommendations();
  return `${head('n_reco','rc_p')}${banner()}<div class="notice">🛡️ ${t('safety')}</div><div class="notice">🔎 ${t('rule_label')}</div>${[['now','c_now','🚨'],['prev','c_prev','🛠️'],['routine','c_routine','📋']].map(([c,k,i])=>{const l=all.filter(r=>r.cat===c);return `<h2>${i} ${t(k)} (${l.length})</h2><div class="grid g3">${l.map(recoCard).join('')||`<p>${t('none_cat')}</p>`}</div>`}).join('')}`},

history(){
  const h=state.history, endT=state.latest?.ts||Date.now();
  if(!ui.to){ui.to=isoDay(endT);ui.from=isoDay(endT-6*24*HOUR);ui.a=isoDay(endT-24*HOUR);ui.b=isoDay(endT-48*HOUR)}
  const rows=filtered(), keys=ui.hParam==='all'?PARAMS:[ui.hParam], shown=rows.slice(-100).reverse();
  const hourly=day=>h.filter(r=>isoDay(r.ts)===day&&r[ui.cmp]!==null).map(r=>[new Date(r.ts).getHours()+new Date(r.ts).getMinutes()/60,r[ui.cmp]]);
  const sel=(name,val,list)=>`<select data-ui="${name}">${list.map(([v,l])=>`<option value="${v}" ${v===val?'selected':''}>${l}</option>`).join('')}</select>`;
  const week=h.filter(r=>r.ts>endT-168*HOUR);
  return `${head('n_history','hi_p')}${banner()}<div class="form"><label>${t('from')}<input type="date" data-ui="from" value="${ui.from}"></label><label>${t('to')}<input type="date" data-ui="to" value="${ui.to}"></label><label>${t('param')}${sel('hParam',ui.hParam,[['all',t('all')],...PARAMS.map(k=>[k,t('p_'+k)])])}</label><button class="btn" data-act="csv">⬇ ${t('csv')}</button></div>
${rangeTabs()}${trendCharts(ui.range,ui.hParam==='all'?['do','temp','ph','nh3']:[ui.hParam])}
<article class="card"><h2>${t('compare')}</h2><div class="form"><label>${t('param')}${sel('cmp',ui.cmp,PARAMS.map(k=>[k,t('p_'+k)]))}</label><label>${t('day_a')}<input type="date" data-ui="a" value="${ui.a}"></label><label>${t('day_b')}<input type="date" data-ui="b" value="${ui.b}"></label></div>${lineChart([{name:t('day_a')+' '+ui.a,color:'#0b7fab',pts:hourly(ui.a)},{name:t('day_b')+' '+ui.b,color:'#e07a00',pts:hourly(ui.b)}],{fmtX:x=>`${String(Math.floor(x)).padStart(2,'0')}:00`,dp:META[ui.cmp].dp,unit:META[ui.cmp].unit})}</article>
<article class="card"><h2>${t('records')}</h2><p class="muted">${t('showing',{n:shown.length,t:rows.length})}</p><div class="scroll tall"><table><tr><th>${t('datetime')}</th>${keys.map(k=>`<th>${t('p_'+k)} (${META[k].unit})</th>`).join('')}</tr>${shown.map(r=>`<tr><td>${fDT(r.ts)}</td>${keys.map(k=>`<td class="${status(k,r[k]).s}">${fmt(k,r[k])}</td>`).join('')}</tr>`).join('')}</table></div></article>
<article class="card"><h2>${t('conn_hist')}</h2><div class="scroll"><table><tr><th>${t('sensor')}</th><th>${t('uptime')}</th><th>${t('gaps')}</th></tr>${PARAMS.map(k=>{const okN=week.filter(r=>r[k]!==null).length;let g=0;week.forEach((r,i)=>{if(r[k]===null&&(i===0||week[i-1][k]!==null))g++});return `<tr><td>${t('s_'+k)}</td><td>${week.length?(okN/week.length*100).toFixed(1)+' %':'—'}</td><td>${g}</td></tr>`}).join('')}</table></div></article>
<article class="card"><h2>${t('prev_alerts')}</h2><div class="scroll tall"><table><tr><th>${t('datetime')}</th><th>${t('severity')}</th><th>${t('action')}</th></tr>${state.alerts.map(a=>`<tr><td>${fDT(a.ts)}</td><td>${pill(a.sev)}</td><td>${alertTitle(a)}</td></tr>`).join('')}</table></div></article>`}
};
function filtered(){ return state.history.filter(r=>{const d=isoDay(r.ts); return d>=ui.from&&d<=ui.to}); }
function downloadCSV(){
  const keys=ui.hParam==='all'?PARAMS:[ui.hParam];
  const lines=[['timestamp','data_type','pond',...keys.map(k=>`${k}_${META[k].unit}`)].join(',')];
  filtered().forEach(r=>lines.push([new Date(r.ts).toISOString(), isDemo()?'DEMO_SIMULATED':'SENSOR', isDemo()?state.pond:'device', ...keys.map(k=>r[k]??'')].join(',')));
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob(['﻿'+lines.join('\n')],{type:'text/csv'}));
  a.download=`water-quality-${isDemo()?'DEMO-':''}${ui.from}_${ui.to}.csv`; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}

/* ---------- shell, routing ---------- */
const route=()=>NAV.includes(location.hash.slice(1))?location.hash.slice(1):'home';
function shell(){
  document.documentElement.lang=lang; document.title=t('title');
  $('#brand').textContent=t('brand');
  $('#nav').innerHTML=NAV.map(n=>`<a href="#${n}" class="${route()===n?'on':''}">${t('n_'+n)}</a>`).join('');
  $('#menuBtn').setAttribute('aria-label',t('menu'));
  $('#langBtn').textContent=lang==='en'?'తెలుగు':'English';
  const unread=state.alerts.filter(a=>!a.read).length;
  $('#badge').textContent=unread>99?'99+':unread; $('#badge').hidden=!unread;
  $('#bell').setAttribute('aria-label',t('n_alerts'));
  $('#controls').innerHTML=`<label>${t('pond')} <select data-set="pond" ${isDemo()?'':'disabled'}>${[1,2,3].map(n=>`<option value="${n}" ${state.pond===n?'selected':''}>${t('pondN',{n})}</option>`).join('')}</select></label>${isDemo()?`<label>${t('scenario')} <select data-set="scenario">${Object.keys(SC).map(s=>`<option value="${s}" ${state.scenario===s?'selected':''}>${t('sc_'+s)}</option>`).join('')}</select></label>`:''}`;
  $('#foot').innerHTML=`<b>${t('final_h')}</b><br>${t('tagline')}`;
}
function formVisibility(){ const f=$('#connForm'); if(!f) return; f.querySelectorAll('[data-for]').forEach(l=>l.hidden=l.dataset.for!==f.source.value); }
function render(){ chartData.clear(); shell(); $('#main').innerHTML=PAGES[route()](); formVisibility(); }
/* Periodic refresh must not wipe what the user is typing or reading */
function softRender(){
  const a=document.activeElement;
  if(a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName)) return shell();
  if(['about'].includes(route()) || ($('#connForm')?.dataset.dirty) || ($('#thForm')?.dataset.dirty)) return shell();
  const y=scrollY, sc=[...document.querySelectorAll('.scroll,.strip')].map(e=>[e.scrollTop,e.scrollLeft]);
  $('#main').classList.add('still'); render();
  document.querySelectorAll('.scroll,.strip').forEach((e,i)=>{if(sc[i]){e.scrollTop=sc[i][0];e.scrollLeft=sc[i][1]}}); scrollTo(0,y);
}
window.onNewAlert=a=>{
  const el=document.createElement('div'); el.className='toast '+a.sev; el.textContent=(isDemo()||a.wdemo?'[DEMO] ':'')+alertTitle(a);
  $('#toasts').append(el); while($('#toasts').children.length>3) $('#toasts').firstChild.remove(); setTimeout(()=>el.remove(),6000);
  if('Notification'in window&&Notification.permission==='granted'){ try{ new Notification(t('title'),{body:el.textContent}) }catch(e){} }
};

let timer=null;
async function start(){
  clearInterval(timer); resetData(); state.weather=null; render();
  await poll(); render();
  loadWeather().then(softRender);
  timer=setInterval(async()=>{ await poll(); softRender(); }, isDemo()?5000:20000);
}
addEventListener('hashchange',()=>{ clearInterval(ui.playing); ui.playing=null; $('#main').classList.remove('still'); $('#nav').classList.remove('open'); render(); scrollTo(0,0); });
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act]'); if(!b) return;
  const v=b.dataset.v;
  switch(b.dataset.act){
    case 'lang': lang=lang==='en'?'te':'en'; try{localStorage.setItem('wq_lang',lang)}catch(e){} $('#toasts').innerHTML=''; break;
    case 'menu': $('#nav').classList.toggle('open'); return;
    case 'range': ui.range=v; break;
    case 'filter': ui.filter=v; break;
    case 'read': state.alerts.find(a=>a.id===v).read=true; store.set(alertKey(),state.alerts); break;
    case 'readall': state.alerts.forEach(a=>a.read=true); store.set(alertKey(),state.alerts); break;
    case 'clear': if(!confirm(t('confirm_clear'))) return; state.alerts=[]; store.set(alertKey(),[]); break;
    case 'notify': { let p='denied'; try{p=await Notification.requestPermission()}catch(e){} ui.notifyMsg=p==='granted'?'notify_ok':'notify_no'; break; }
    case 'threset': state.th=structuredClone(DEFAULT_TH); store.set('th',state.th); active={}; checkAlerts(); $('#thForm').dataset.dirty=''; break;
    case 'step': ui.step=+v; break;
    case 'play':
      if(ui.playing){ clearInterval(ui.playing); ui.playing=null; }
      else { ui.step=0; ui.playing=setInterval(()=>{ ui.step++; if(ui.step>=8){ui.step=8;clearInterval(ui.playing);ui.playing=null} render(); document.querySelector('.fstep.on')?.scrollIntoView({block:'center',behavior:'smooth'}); },2200); }
      break;
    case 'csv': downloadCSV(); return;
    case 'wref': state.weather=null; render(); await loadWeather(); break;
    case 'geo':
      if(!navigator.geolocation){ $('#locMsg').textContent=t('loc_fail'); return; }
      navigator.geolocation.getCurrentPosition(async p=>{ store.set('loc',{name:`${p.coords.latitude.toFixed(2)}, ${p.coords.longitude.toFixed(2)}`,lat:p.coords.latitude,lon:p.coords.longitude}); await loadWeather(); render(); },()=>{$('#locMsg').textContent=t('loc_fail')});
      return;
  }
  render();
});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.dataset.set==='pond'){ state.pond=+el.value; store.set('pond',state.pond); el.blur(); start(); }
  else if(el.dataset.set==='scenario'){ state.scenario=el.value; el.blur(); state.history=demoHistory(); poll().then(()=>loadWeather()).then(render); }
  else if(el.dataset.ui){ ui[el.dataset.ui]=el.value; el.blur(); render(); }
  else if(el.name==='source') formVisibility();
});
document.addEventListener('input',e=>{ const f=e.target.closest('#connForm,#thForm'); if(f) f.dataset.dirty='1'; });
document.addEventListener('submit',async e=>{
  e.preventDefault(); const f=e.target, d=Object.fromEntries(new FormData(f));
  if(f.id==='connForm'){ Object.assign(state.cfg,d); store.set('cfg',state.cfg); if(!isDemo()) state.scenario='normal'; document.activeElement.blur(); start(); }
  if(f.id==='testForm'){ ui.test={ph:+d.ph,temp:+d.temp}; render(); }
  if(f.id==='thForm'){
    const th={}; let bad=false;
    PARAMS.forEach(k=>{ th[k]=[0,1,2,3].map(i=>num(d[`${k}_${i}`])); const v=th[k].filter(x=>x!==null); if(v.some((x,i)=>i&&x<v[i-1])) bad=true; });
    if(bad){ $('#thMsg').textContent=t('th_bad'); return; }
    state.th=th; store.set('th',th); active={}; checkAlerts(); f.dataset.dirty=''; document.activeElement.blur(); render(); $('#thMsg').textContent='✔ '+t('saved');
  }
  if(f.id==='locForm'){
    try{ const j=await getJSON(`https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(d.q)}`); const r=j.results[0];
      store.set('loc',{name:[r.name,r.admin1].filter(Boolean).join(', '),lat:r.latitude,lon:r.longitude}); document.activeElement.blur(); await loadWeather(); render();
    }catch(err){ $('#locMsg').textContent=t('loc_fail'); }
  }
});
setInterval(()=>{ loadWeather().then(softRender) }, 15*60e3);
start();
