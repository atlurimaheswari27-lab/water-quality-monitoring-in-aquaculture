/* Small dependency-free SVG charts (work offline). */
function path(points){ let d='', pen=false; points.forEach(p=>{ if(!p){pen=false;return} d+=(pen?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1); pen=true; }); return d; }
function spark(values, color){
  const v=values.filter(x=>x!==null); if(v.length<2) return '<svg class="spark" viewBox="0 0 120 32"></svg>';
  const min=Math.min(...v), span=(Math.max(...v)-min)||1;
  const p=values.map((x,i)=>x===null?null:[i/(values.length-1)*120, 29-(x-min)/span*26]);
  return `<svg class="spark" viewBox="0 0 120 32" preserveAspectRatio="none" aria-hidden="true"><path d="${path(p)}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
}
/* series: [{name, color, pts:[[x, y|null]]}] ; opt: {band:[lo,hi], fmtX, dp, unit} */
const chartData = new Map(); let chartSeq=0;
function lineChart(series, opt={}){
  const all=series.flatMap(s=>s.pts).filter(p=>p[1]!==null);
  if(!all.length) return `<p class="muted">${t('nodata')}</p>`;
  const W=Math.max(300,Math.min(640,opt.width||(innerWidth<600?340:560))), H=220, L=46, R_=10, T_=10, B=26;
  let x0=Math.min(...all.map(p=>p[0])), x1=Math.max(...all.map(p=>p[0])); if(x1===x0) x1=x0+1;
  let y0=Math.min(...all.map(p=>p[1])), y1=Math.max(...all.map(p=>p[1]));
  const pad=(y1-y0)*.15||Math.abs(y1)*.1||1; y0=Math.max(0,y0-pad); y1+=pad;
  const X=x=>L+(x-x0)/(x1-x0)*(W-L-R_), Y=y=>T_+(1-(y-y0)/(y1-y0))*(H-T_-B);
  const dp=opt.dp??1;
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img">`;
  if(opt.band){ const lo=Math.max(y0,opt.band[0]??y0), hi=Math.min(y1,opt.band[1]??y1); if(hi>lo) s+=`<rect x="${L}" y="${Y(hi)}" width="${W-L-R_}" height="${Y(lo)-Y(hi)}" class="band"/>`; }
  for(let i=0;i<=4;i++){ const y=y0+(y1-y0)*i/4; s+=`<line x1="${L}" x2="${W-R_}" y1="${Y(y)}" y2="${Y(y)}" class="grid"/><text x="${L-6}" y="${Y(y)+4}" text-anchor="end">${y.toFixed(dp)}</text>`; }
  for(let i=0;i<=3;i++){ const x=x0+(x1-x0)*i/3; s+=`<text x="${X(x)}" y="${H-8}" text-anchor="${i===0?'start':i===3?'end':'middle'}">${opt.fmtX?opt.fmtX(x):x.toFixed(0)}</text>`; }
  series.forEach(se=>{ s+=`<path d="${path(se.pts.map(p=>p[1]===null?null:[X(p[0]),Y(p[1])]))}" fill="none" stroke="${se.color}" stroke-width="2.2" stroke-linejoin="round"/>`; });
  s+=`<line class="cursor" y1="${T_}" y2="${H-B}" x1="-9" x2="-9"/></svg>`;
  const id='c'+(++chartSeq); chartData.set(id,{series,opt,x0,x1,L,R_,W,X});
  const legend=series.length>1?`<div class="legend">${series.map(se=>`<span><i style="background:${se.color}"></i>${se.name}</span>`).join('')}</div>`:'';
  return `<div class="chart" data-chart="${id}">${legend}${s}<div class="tip" hidden></div></div>`;
}
document.addEventListener('pointermove', e=>{
  const box=e.target.closest?.('.chart'); document.querySelectorAll('.tip').forEach(x=>{ if(!box||x.parentNode!==box) x.hidden=true });
  if(!box) return; const d=chartData.get(box.dataset.chart); if(!d) return;
  const svg=box.querySelector('svg'), r=svg.getBoundingClientRect();
  const px=(e.clientX-r.left)/r.width*d.W, x=d.x0+(px-d.L)/(d.W-d.L-d.R_)*(d.x1-d.x0);
  let best=null; const rows=d.series.map(se=>{ let n=null; se.pts.forEach(p=>{ if(p[1]!==null&&(!n||Math.abs(p[0]-x)<Math.abs(n[0]-x))) n=p }); if(n&&!best) best=n; return n?`<b style="color:${se.color}">${se.name}: ${n[1].toFixed(d.opt.dp??1)} ${d.opt.unit||''}</b>`:''; });
  if(!best) return;
  const c=svg.querySelector('.cursor'); c.setAttribute('x1',d.X(best[0])); c.setAttribute('x2',d.X(best[0]));
  const tip=box.querySelector('.tip'); tip.hidden=false; tip.innerHTML=`${d.opt.fmtX?d.opt.fmtX(best[0],true):best[0]}<br>${rows.join('<br>')}`;
});
function ring(value, color){
  const C=2*Math.PI*52, v=value??0;
  return `<svg class="ring" viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="track"/><circle cx="60" cy="60" r="52" class="prog" stroke="${color}" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-v/100)}" transform="rotate(-90 60 60)"/><text x="60" y="66" text-anchor="middle">${value??'—'}</text><text x="60" y="86" text-anchor="middle" class="small">/ 100</text></svg>`;
}
