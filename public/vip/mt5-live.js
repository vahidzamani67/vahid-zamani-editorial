(function(){
'use strict';
const $=id=>document.getElementById(id),state={data:null,period:'today',busy:false};
const labels={today:'امروز (به وقت تهران)',week:'این هفته (به وقت تهران)',month:'این ماه (به وقت تهران)',quarter:'۹۰ روز اخیر',all:'کل سابقهٔ دریافت‌شده'};
const fmt=(v,d=2)=>Number(v).toLocaleString('fa-IR',{minimumFractionDigits:d,maximumFractionDigits:d});
const money=(v,c='')=>fmt(Number(v)||0,2)+(c?' '+c:'');
const pct=(v,d=2)=>(Number(v)>0?'+':'')+fmt(Number(v),d)+'%';
const date=v=>v?new Date(v).toLocaleDateString('fa-IR',{year:'numeric',month:'short',day:'numeric',timeZone:'Asia/Tehran'}):'—';
const dateTime=v=>v?new Date(v).toLocaleString('fa-IR',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Tehran'}):'—';
const set=(id,v)=>{const e=$(id);if(e)e.textContent=v;};
function emptyTrades(message){const root=$('tradeRows');if(!root)return;const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=6;td.className='mt5-table-empty';td.textContent=message;tr.appendChild(td);root.replaceChildren(tr);}
function showUnavailable(message='در انتظار دریافت دادهٔ واقعی از MetaTrader 5…'){
 state.data=null;
 ['mt5-hero-equity','mt5-hero-balance','mt5-hero-today','mt5-hero-open-count','mt5-hero-floating','mt5-total-return','mt5-net-profit','mt5-win-rate','mt5-win-count','mt5-trade-count','mt5-max-dd','mt5-profit-factor','mt5-avg-trade','mt5-period-profit'].forEach(id=>set(id,'—'));
 set('mt5-hero-change','در انتظار همگام‌سازی');set('mt5-performance-note',message);set('mt5-period-caption',message);emptyTrades(message);emptyOpenPositions(message);renderJournal([], '', message);
 const e=$('mt5-equity-empty');if(e){e.textContent=message;e.hidden=false;}
 const cv=$('equityCanvas');if(cv){const ctx=cv.getContext('2d');if(ctx)ctx.clearRect(0,0,cv.width,cv.height);}
 const spark=$('spark');if(spark)spark.replaceChildren();
}
function drawSpark(curve){
 const svg=$('spark');if(!svg)return;svg.replaceChildren();if(!Array.isArray(curve)||curve.length<2)return;
 const vals=curve.map(x=>Number(x.index)).filter(Number.isFinite);if(vals.length<2)return;
 const min=Math.min(...vals),max=Math.max(...vals),range=max-min||1,pts=vals.map((v,i)=>[i*320/(vals.length-1),58-(v-min)/range*48]);
 const d=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' '),ns='http://www.w3.org/2000/svg';
 const area=document.createElementNS(ns,'path');area.setAttribute('d',d+' L320 64 L0 64 Z');area.setAttribute('fill','rgba(121,216,206,.16)');
 const line=document.createElementNS(ns,'path');line.setAttribute('d',d);line.setAttribute('fill','none');line.setAttribute('stroke','#c0f1e9');line.setAttribute('stroke-width','2');svg.append(area,line);
}
function drawCurve(curve){
 const cv=$('equityCanvas'),empty=$('mt5-equity-empty');if(!cv||!cv.getContext)return;const ctx=cv.getContext('2d');if(!ctx)return;
 const list=Array.isArray(curve)?curve:[],rect=cv.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2),W=Math.max(320,rect.width),H=Math.max(180,rect.height);
 cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
 if(list.length<2){if(empty){empty.hidden=false;empty.textContent='برای ساخت منحنی رشد مرکب، دست‌کم دو روز دادهٔ واقعی لازم است.';}return;}if(empty)empty.hidden=true;
 const vals=list.map(x=>Number(x.index)),min=Math.min(...vals),max=Math.max(...vals),range=max-min||1,pL=38,pR=22,pT=24,pB=32;
 const x=i=>pL+i/(list.length-1)*(W-pL-pR),y=v=>pT+(1-(v-min)/range)*(H-pT-pB),pts=vals.map((v,i)=>[x(i),y(v)]);
 ctx.strokeStyle='rgba(255,255,255,.07)';ctx.lineWidth=1;for(let i=0;i<5;i++){const gy=pT+i*(H-pT-pB)/4;ctx.beginPath();ctx.moveTo(pL,gy);ctx.lineTo(W-pR,gy);ctx.stroke();}
 const grad=ctx.createLinearGradient(0,pT,0,H-pB);grad.addColorStop(0,'rgba(121,216,206,.28)');grad.addColorStop(1,'rgba(121,216,206,0)');
 ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);pts.forEach(p=>ctx.lineTo(p[0],p[1]));ctx.lineTo(pts[pts.length-1][0],H-pB);ctx.lineTo(pts[0][0],H-pB);ctx.closePath();ctx.fillStyle=grad;ctx.fill();
 ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.strokeStyle='#c0f1e9';ctx.lineWidth=2.4;ctx.shadowColor='rgba(121,216,206,.7)';ctx.shadowBlur=12;ctx.stroke();ctx.shadowBlur=0;
 let peak=-Infinity;pts.forEach((p,i)=>{peak=Math.max(peak,vals[i]);if(vals[i]<peak-.0001){ctx.beginPath();ctx.arc(p[0],p[1],2.7,0,Math.PI*2);ctx.fillStyle='rgba(255,95,115,.9)';ctx.fill();}});
 const last=pts[pts.length-1];ctx.beginPath();ctx.arc(last[0],last[1],4,0,Math.PI*2);ctx.fillStyle='#83e3d9';ctx.fill();
 ctx.fillStyle='#91a5a9';ctx.font="10px Vazirmatn, sans-serif";ctx.textAlign='left';ctx.fillText(date(list[0].date),pL,H-8);ctx.textAlign='right';ctx.fillText(date(list[list.length-1].date),W-pR,H-8);
 cv.title='شاخص رشد مرکب: '+fmt(vals[vals.length-1],2);
}
function renderTrades(trades,currency){
 const root=$('tradeRows');if(!root)return;root.replaceChildren();if(!Array.isArray(trades)||!trades.length){emptyTrades('هنوز معاملهٔ بسته‌شده‌ای در تاریخچهٔ MT5 ثبت نشده است.');return;}
 trades.slice(0,10).forEach(t=>{const tr=document.createElement('tr'),d=String(t.direction||''),side=d.includes('BUY')?'خرید':d.includes('SELL')?'فروش':'—';
 [dateTime(t.closed_at),t.symbol,side,fmt(t.entry_price,Number(t.entry_price)>=100?2:5),fmt(t.exit_price,Number(t.exit_price)>=100?2:5),money(t.net_profit,currency)].forEach((v,i)=>{const td=document.createElement('td');td.textContent=v;if(i===5)td.className=Number(t.net_profit)>=0?'pos':'neg';tr.appendChild(td);});root.appendChild(tr);});
}
function renderOpenPositions(positions,currency){
 const root=$('mt5-open-position-rows');if(!root)return;root.replaceChildren();if(!Array.isArray(positions)||!positions.length){emptyOpenPositions('در حال حاضر پوزیشن بازی در حساب MT5 ثبت نشده است.');return;}
 positions.slice(0,50).forEach(p=>{const tr=document.createElement('tr'),side=String(p.position_type||'').toUpperCase().includes('BUY')?'خرید':'فروش',sl=Number(p.stop_loss)>0?fmt(p.stop_loss,Number(p.stop_loss)>=100?2:5):'—',tp=Number(p.take_profit)>0?fmt(p.take_profit,Number(p.take_profit)>=100?2:5):'—',net=Number(p.profit||0)+Number(p.swap||0)+Number(p.commission||0);
 [dateTime(p.opened_at),p.symbol,side,fmt(p.volume,2),fmt(p.price_open,Number(p.price_open)>=100?2:5),fmt(p.price_current,Number(p.price_current)>=100?2:5),sl+' / '+tp,money(net,currency)].forEach((v,i)=>{const td=document.createElement('td');td.textContent=v;if(i===7)td.className=net>=0?'pos':'neg';tr.appendChild(td);});root.appendChild(tr);});
}
function emptyOpenPositions(message){const root=$('mt5-open-position-rows');if(!root)return;const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=8;td.className='mt5-table-empty';td.textContent=message;tr.appendChild(td);root.replaceChildren(tr);}
function journalDuration(openedAt,closedAt){
 const ms=Date.parse(closedAt)-Date.parse(openedAt);if(!Number.isFinite(ms)||ms<0)return '—';
 const minutes=Math.round(ms/60000);if(minutes<60)return fmt(minutes,0)+' دقیقه';
 const hours=Math.floor(minutes/60),rest=minutes%60;return fmt(hours,0)+' ساعت'+(rest?' و '+fmt(rest,0)+' دقیقه':'');
}
function renderJournal(trades,currency,emptyMessage){
 const root=$('journalNotes');if(!root)return;root.replaceChildren();
 if(!Array.isArray(trades)||!trades.length){const empty=document.createElement('div');empty.className='card note';empty.textContent=emptyMessage||'هنوز معاملهٔ بسته‌شده‌ای در تاریخچهٔ MT5 ثبت نشده است.';root.appendChild(empty);return;}
 trades.slice(0,3).forEach(t=>{
  const card=document.createElement('article');card.className='card note';
  const dateNode=document.createElement('div');dateNode.className='date';dateNode.textContent=dateTime(t.closed_at);
  const title=document.createElement('h3'),direction=String(t.direction||'').toUpperCase(),side=direction.includes('BUY')?'خرید':direction.includes('SELL')?'فروش':'نامشخص';
  title.textContent=(t.symbol||'—')+' · '+side;
  const detail=document.createElement('p');detail.className='journal-detail';
  const digits=Number(t.entry_price)>=100?2:5;
  detail.textContent='ورود: '+fmt(t.entry_price,digits)+' · خروج: '+fmt(t.exit_price,digits)+' · مدت: '+journalDuration(t.opened_at,t.closed_at);
  const net=Number(t.net_profit||0),pnl=document.createElement('p');pnl.className=net>=0?'pos':'neg';pnl.textContent='نتیجهٔ خالص: '+(net>0?'+':'')+money(net,currency);
  const analysis=document.createElement('p');analysis.className='journal-analysis-status';
  analysis.textContent='SMC/ICT: تا دریافت کندل‌های MT5 در بازهٔ ورود و خروج، Sweep / MSS / CHoCH / FVG / OB قابل تأیید نیست.';
  card.append(dateNode,title,detail,pnl,analysis);root.appendChild(card);
 });
}
function renderPeriod(){
 const p=state.data?.performance;if(!p)return;const item=p.periods?.[state.period]||{net_profit:0,trades:0},currency=state.data.account?.currency||'';
 set('mt5-period-profit',money(item.net_profit,currency));set('mt5-period-caption',labels[state.period]+' · '+fmt(item.trades,0)+' معاملهٔ بسته‌شده');
 const el=$('mt5-period-profit');if(el)el.className=Number(item.net_profit)>=0?'positive':'negative';
}
function render(data){
 if(!data.connected||!data.account){showUnavailable('هنوز داده‌ای از حساب MT5 دریافت نشده است. پس از همگام‌سازی اکسپرت، اطلاعات اینجا عمومی نمایش داده می‌شود.');return;}
 state.data=data;const a=data.account,p=data.performance||{},c=a.currency||'',today=p.periods?.today||{net_profit:0,trades:0},positions=Array.isArray(data.positions)?data.positions:[];
 set('mt5-hero-equity',money(a.equity,c));set('mt5-hero-balance',money(a.balance,c));set('mt5-hero-today',money(today.net_profit,c));set('mt5-hero-open-count',fmt(positions.length,0));set('mt5-hero-floating',money(a.floating_profit,c));set('mt5-hero-change',fmt(today.trades,0)+' معاملهٔ بسته‌شده امروز');
 set('mt5-total-return',p.compound_return_pct==null?'—':pct(p.compound_return_pct));set('mt5-net-profit',money(p.net_profit||0,c));set('mt5-win-rate',p.win_rate==null?'—':pct(p.win_rate,1));set('mt5-win-count',fmt(p.wins||0,0)+' برد · '+fmt(p.losses||0,0)+' باخت');set('mt5-trade-count',fmt(p.closed_count||0,0));set('mt5-max-dd',p.max_drawdown_pct==null?'—':pct(-Math.abs(p.max_drawdown_pct)));set('mt5-profit-factor',p.profit_factor==null?'—':fmt(p.profit_factor,2));set('mt5-avg-trade',money(p.average_net||0,c));
 set('mt5-performance-note','آخرین همگام‌سازی: '+dateTime(data.lastSync?.completed_at||a.updated_at)+' · آمار از معاملات واقعی MT5 محاسبه شده است.');
 renderPeriod();drawCurve(p.curve||[]);drawSpark(p.curve||[]);renderTrades(data.closedTrades||[],c);renderOpenPositions(positions,c);renderJournal(data.closedTrades||[],c);
}
document.querySelectorAll('[data-mt5-period]').forEach(button=>button.addEventListener('click',()=>{state.period=button.dataset.mt5Period;document.querySelectorAll('[data-mt5-period]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));renderPeriod();}));
async function refresh(){if(state.busy)return;state.busy=true;try{const r=await fetch('/api/mt5/public-summary');if(!r.ok)throw new Error('summary '+r.status);const data=await r.json();if(!data.ok)throw new Error(data.error||'summary unavailable');render(data);}catch(_){if(!state.data)showUnavailable('دریافت اطلاعات واقعی MT5 موقتاً ناموفق بود؛ دوباره تلاش می‌شود.');set('mt5-performance-note','اتصال به منبع دادهٔ MT5 موقتاً برقرار نشد؛ آمار نمونه نمایش داده نمی‌شود.');}finally{state.busy=false;}}
window.addEventListener('resize',()=>{if(state.data)drawCurve(state.data.performance?.curve||[]);});
refresh();setInterval(()=>{if(!document.hidden)refresh();},30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
})();