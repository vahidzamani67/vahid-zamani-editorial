(function(){
  'use strict';
  const anchor=document.getElementById('live-markets');
  if(!anchor||document.getElementById('mt5-live'))return;
  const section=document.createElement('section');
  section.id='mt5-live';section.className='mt5-live-section';section.setAttribute('aria-labelledby','mt5-live-title');
  section.innerHTML=`<div class="mt5-live-shell">
    <header class="mt5-live-head"><div><span class="mt5-live-kicker">V / MT5 ACCOUNT · READ ONLY</span><h2 id="mt5-live-title">گزارش زنده حساب معاملاتی</h2><p>اطلاعات واقعی حساب متصل‌شده به متاتریدر؛ فقط پس از ورود امن نمایش داده می‌شود و هیچ داده‌ای به‌صورت عمومی افشا نمی‌شود.</p></div>
    <div class="mt5-live-state"><strong id="mt5-live-status">در حال بررسی دسترسی…</strong><small id="mt5-live-updated">در انتظار دریافت داده</small><button class="mt5-live-refresh" id="mt5-live-refresh" type="button">به‌روزرسانی</button></div></header>
    <div class="mt5-live-auth mt5-live-hidden" id="mt5-live-auth"><p>برای مشاهده موجودی، پوزیشن‌های باز و سود محقق‌شده، ابتدا وارد گزارش امن MT5 شو.</p><a class="mt5-live-login" href="/vip/mt5/?return=vip">ورود امن و مشاهده گزارش</a></div>
    <div class="mt5-live-empty mt5-live-hidden" id="mt5-live-empty"><p>هنوز اولین همگام‌سازی حساب دریافت نشده است. متاتریدر را باز کن و فعال‌بودن اکسپرت VZ Read-Only Bridge را بررسی کن.</p></div>
    <div id="mt5-live-content" class="mt5-live-hidden">
      <div class="mt5-live-stats">
        <div class="mt5-live-stat"><span>موجودی حساب</span><strong id="mt5-live-balance">—</strong></div>
        <div class="mt5-live-stat"><span>ارزش حساب · Equity</span><strong id="mt5-live-equity">—</strong></div>
        <div class="mt5-live-stat"><span>سود / زیان شناور</span><strong id="mt5-live-floating">—</strong></div>
        <div class="mt5-live-stat"><span>سود خالص محقق‌شده</span><strong id="mt5-live-realized">—</strong></div>
        <div class="mt5-live-stat"><span>مارجین آزاد</span><strong id="mt5-live-free">—</strong></div>
      </div>
      <div class="mt5-live-tables">
        <article class="mt5-live-panel"><h3>پوزیشن‌های باز <span id="mt5-live-position-count"></span></h3><div class="mt5-live-table-wrap"><table class="mt5-live-table"><thead><tr><th>نماد</th><th>جهت</th><th>حجم</th><th>ورود</th><th>سود شناور</th></tr></thead><tbody id="mt5-live-positions"></tbody></table></div></article>
        <article class="mt5-live-panel"><h3>آخرین معاملات بسته‌شده</h3><div class="mt5-live-table-wrap"><table class="mt5-live-table"><thead><tr><th>زمان</th><th>نماد</th><th>نوع</th><th>سود خالص</th></tr></thead><tbody id="mt5-live-deals"></tbody></table></div></article>
      </div>
      <div class="mt5-live-foot" id="mt5-live-foot">حساب به‌صورت فقط‌خواندنی متصل است.</div>
    </div>
  </div>`;
  anchor.parentNode.insertBefore(section,anchor);
  const $=id=>document.getElementById(id);
  const number=(v,d=2)=>new Intl.NumberFormat('fa-IR',{minimumFractionDigits:d,maximumFractionDigits:d}).format(Number(v)||0);
  const date=v=>v?new Date(v).toLocaleString('fa-IR',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}):'—';
  const net=x=>Number(x.profit||0)+Number(x.commission||0)+Number(x.swap||0)+Number(x.fee||0);
  function cell(row,value,cls){const td=document.createElement('td');td.textContent=value===null||value===undefined||value===''?'—':String(value);if(cls)td.className=cls;row.appendChild(td);}
  function emptyRow(body,cols,label){const tr=document.createElement('tr');const td=document.createElement('td');td.colSpan=cols;td.textContent=label;td.className='empty';tr.appendChild(td);body.replaceChildren(tr);}
  function showAuth(){ $('mt5-live-auth').classList.remove('mt5-live-hidden');$('mt5-live-content').classList.add('mt5-live-hidden');$('mt5-live-empty').classList.add('mt5-live-hidden');$('mt5-live-status').textContent='نیازمند ورود امن';$('mt5-live-updated').textContent='اطلاعات حساب خصوصی است'; }
  function render(data){
    if(!data.connected||!data.account){$('mt5-live-auth').classList.add('mt5-live-hidden');$('mt5-live-content').classList.add('mt5-live-hidden');$('mt5-live-empty').classList.remove('mt5-live-hidden');$('mt5-live-status').textContent='در انتظار همگام‌سازی MT5';$('mt5-live-updated').textContent='هنوز داده‌ای ثبت نشده است';return;}
    const a=data.account,c=a.currency||'',realized=data.realized||{};
    const money=v=>number(v,2)+' '+c;
    $('mt5-live-balance').textContent=money(a.balance);$('mt5-live-equity').textContent=money(a.equity);$('mt5-live-floating').textContent=money(a.floating_profit);$('mt5-live-realized').textContent=money(realized.net_profit);$('mt5-live-free').textContent=money(a.free_margin);
    $('mt5-live-floating').className=Number(a.floating_profit)>=0?'positive':'negative';$('mt5-live-realized').className=Number(realized.net_profit)>=0?'positive':'negative';
    const positions=Array.isArray(data.positions)?data.positions:[],deals=(Array.isArray(data.deals)?data.deals:[]).filter(x=>['OUT','OUT_BY','INOUT','DEAL_ENTRY_OUT','DEAL_ENTRY_OUT_BY','DEAL_ENTRY_INOUT'].includes(String(x.entry_type||'').toUpperCase()));
    $('mt5-live-position-count').textContent='· '+number(positions.length,0);
    const p=$('mt5-live-positions');p.replaceChildren();if(!positions.length)emptyRow(p,5,'در حال حاضر پوزیشن بازی وجود ندارد.');else positions.slice(0,8).forEach(x=>{const tr=document.createElement('tr');cell(tr,x.symbol);cell(tr,String(x.position_type||'').replace('BUY','خرید').replace('SELL','فروش'));cell(tr,number(x.volume,3));cell(tr,number(x.price_open,5));cell(tr,money(x.profit),Number(x.profit)>=0?'positive':'negative');p.appendChild(tr);});
    const d=$('mt5-live-deals');d.replaceChildren();if(!deals.length)emptyRow(d,4,'هنوز معامله بسته‌شده‌ای ثبت نشده است.');else deals.slice(0,8).forEach(x=>{const tr=document.createElement('tr');cell(tr,date(x.deal_time));cell(tr,x.symbol);cell(tr,String(x.deal_type||'').replace('DEAL_TYPE_','').replace('BUY','خرید').replace('SELL','فروش'));const n=net(x);cell(tr,money(n),n>=0?'positive':'negative');d.appendChild(tr);});
    const sync=data.lastSync&&data.lastSync.completed_at?data.lastSync.completed_at:(a.updated_at||null);const age=sync?Date.now()-new Date(sync).getTime():Infinity;
    $('mt5-live-status').textContent=age<120000?'داده‌ها تازه دریافت شده‌اند':'آخرین دریافت ثبت‌شده';$('mt5-live-updated').textContent='آخرین همگام‌سازی: '+date(sync);
    $('mt5-live-foot').textContent='حساب '+('••••'+String(a.account_login||'').slice(-4))+' · '+String(a.server||'')+' · '+number(realized.deals_count,0)+' رکورد معامله در محاسبه سود خالص · دریافت از MT5 هر ۶۰ ثانیه و تازه‌سازی این صفحه هر ۳۰ ثانیه. فقط‌خواندنی.';
    $('mt5-live-auth').classList.add('mt5-live-hidden');$('mt5-live-empty').classList.add('mt5-live-hidden');$('mt5-live-content').classList.remove('mt5-live-hidden');
  }
  let busy=false;
  async function refresh(){if(busy)return;busy=true;const button=$('mt5-live-refresh');button.disabled=true;try{const r=await fetch('/api/mt5/summary',{credentials:'same-origin',cache:'no-store'});if(r.status===401){showAuth();return;}if(!r.ok)throw new Error('summary '+r.status);const data=await r.json();if(!data.ok)throw new Error(data.error||'summary unavailable');render(data);}catch(_){$('mt5-live-status').textContent='دریافت اطلاعات موقتاً ناموفق بود';$('mt5-live-updated').textContent='در به‌روزرسانی بعدی دوباره تلاش می‌شود';}finally{busy=false;button.disabled=false;}}
  $('mt5-live-refresh').addEventListener('click',refresh);
  refresh();setInterval(()=>{if(!document.hidden)refresh();},30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
})();
