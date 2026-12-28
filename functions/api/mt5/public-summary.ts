import { json } from './_lib/auth.ts';
const EXIT_TYPES = "('DEAL_ENTRY_OUT','DEAL_ENTRY_OUT_BY','DEAL_ENTRY_INOUT')";
function tehranPeriodStarts(now = new Date()) {
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now),part=k=>Number(parts.find(x=>x.type===k)?.value||0),y=part('year'),m=part('month'),d=part('day'),offset=210*60*1000,localDay=new Date(Date.UTC(y,m-1,d)),monday=new Date(localDay);
 monday.setUTCDate(monday.getUTCDate()-((monday.getUTCDay()+6)%7));
 return {today:localDay.getTime()-offset,week:monday.getTime()-offset,month:Date.UTC(y,m-1,1)-offset,quarter:now.getTime()-90*86400000,all:0};
}
function summarizeTrades(trades,snapshots,operations){
 const net=trades.reduce((s,t)=>s+Number(t.net_profit||0),0),wins=trades.filter(t=>Number(t.net_profit)>0),losses=trades.filter(t=>Number(t.net_profit)<0),grossWins=wins.reduce((s,t)=>s+Number(t.net_profit),0),grossLosses=Math.abs(losses.reduce((s,t)=>s+Number(t.net_profit),0)),periods={};
 for(const [key,start] of Object.entries(tehranPeriodStarts())){const rows=key==='all'?trades:trades.filter(t=>Date.parse(t.closed_at)>=start);periods[key]={net_profit:rows.reduce((s,t)=>s+Number(t.net_profit||0),0),trades:rows.length};}
 let index=100,peak=100,maxDrawdown=0;const curve=[],sorted=[...snapshots].sort((a,b)=>String(a.snapshot_date).localeCompare(String(b.snapshot_date))),cashFlows=operations.filter(o=>['DEAL_TYPE_BALANCE','DEAL_TYPE_CREDIT','BALANCE','CREDIT'].includes(String(o.operation_type).toUpperCase()));
 for(let i=0;i<sorted.length;i++){const cur=sorted[i],prev=i?sorted[i-1]:null,startAt=Date.parse(prev?prev.snapshot_at:(cur.opening_at||cur.snapshot_at)),startEquity=prev?Number(prev.equity||0):Number(cur.opening_equity??cur.equity??0),currentAt=Date.parse(cur.snapshot_at),flows=cashFlows.filter(o=>Date.parse(o.occurred_at)>startAt&&Date.parse(o.occurred_at)<=currentAt).reduce((s,o)=>s+Number(o.amount||0),0);
 if(i===0&&startEquity>0)curve.push({date:cur.snapshot_date,snapshot_at:cur.opening_at||cur.snapshot_at,index:100,daily_return_pct:0});
 let dailyReturnPct=0;if(startEquity>0){const dailyReturn=(Number(cur.equity||0)-startEquity-flows)/startEquity;dailyReturnPct=dailyReturn*100;index*=1+dailyReturn;}
 peak=Math.max(peak,index);if(peak>0)maxDrawdown=Math.max(maxDrawdown,(peak-index)/peak*100);
 if(!curve.length||curve[curve.length-1].snapshot_at!==cur.snapshot_at)curve.push({date:cur.snapshot_date,snapshot_at:cur.snapshot_at,index,daily_return_pct:dailyReturnPct});
 }
 return {closed_count:trades.length,wins:wins.length,losses:losses.length,win_rate:trades.length?wins.length/trades.length*100:null,net_profit:net,gross_profit:grossWins,gross_loss:grossLosses,profit_factor:grossLosses>0?grossWins/grossLosses:(grossWins>0?null:0),average_net:trades.length?net/trades.length:0,compound_return_pct:curve.length>1?index-100:null,max_drawdown_pct:curve.length>1?maxDrawdown:null,curve,periods};
}
export async function onRequestGet({env}){
 if(!env.MT5_DB)return json({ok:false,error:'service_not_configured'},503,{'cache-control':'no-store'});
 const a=await env.MT5_DB.prepare('SELECT currency,leverage,balance,equity,margin,free_margin,floating_profit,updated_at,account_login FROM mt5_accounts ORDER BY updated_at DESC LIMIT 1').first();
 if(!a)return json({ok:true,connected:false,account:null,positions:[],closedTrades:[],lastSync:null,performance:null},200,{'cache-control':'no-store'});
 const login=a.account_login;
 const results=await Promise.all([
 env.MT5_DB.prepare('SELECT symbol,position_type,volume,price_open,price_current,stop_loss,take_profit,profit,swap,commission,opened_at FROM mt5_positions WHERE account_login=? ORDER BY opened_at DESC LIMIT 100').bind(login).all(),
 env.MT5_DB.prepare('WITH grouped AS (SELECT position_id,MAX(symbol) AS symbol,MIN(CASE WHEN entry_type=\'DEAL_ENTRY_IN\' THEN deal_time END) AS opened_at,MAX(CASE WHEN entry_type IN '+EXIT_TYPES+' THEN deal_time END) AS closed_at,MAX(CASE WHEN entry_type=\'DEAL_ENTRY_IN\' THEN deal_type END) AS direction,SUM(CASE WHEN entry_type=\'DEAL_ENTRY_IN\' THEN volume ELSE 0 END) AS volume,CASE WHEN SUM(CASE WHEN entry_type=\'DEAL_ENTRY_IN\' THEN volume ELSE 0 END)>0 THEN SUM(CASE WHEN entry_type=\'DEAL_ENTRY_IN\' THEN price*volume ELSE 0 END)/SUM(CASE WHEN entry_type=\'DEAL_ENTRY_IN\' THEN volume ELSE 0 END) ELSE 0 END AS entry_price,CASE WHEN SUM(CASE WHEN entry_type IN '+EXIT_TYPES+' THEN volume ELSE 0 END)>0 THEN SUM(CASE WHEN entry_type IN '+EXIT_TYPES+' THEN price*volume ELSE 0 END)/SUM(CASE WHEN entry_type IN '+EXIT_TYPES+' THEN volume ELSE 0 END) ELSE 0 END AS exit_price,SUM(profit+commission+swap+fee) AS net_profit FROM mt5_deals WHERE account_login=? AND position_id IS NOT NULL AND position_id!=\'\' AND position_id!=\'0\' GROUP BY position_id HAVING SUM(CASE WHEN entry_type IN '+EXIT_TYPES+' THEN 1 ELSE 0 END)>0) SELECT * FROM grouped g WHERE NOT EXISTS (SELECT 1 FROM mt5_positions p WHERE p.account_login=? AND p.ticket=g.position_id) ORDER BY closed_at DESC LIMIT 500').bind(login,login).all(),
 env.MT5_DB.prepare('SELECT completed_at FROM mt5_sync_runs WHERE account_login=? ORDER BY completed_at DESC LIMIT 1').bind(login).first(),
 env.MT5_DB.prepare('SELECT snapshot_date,snapshot_at,opening_at,opening_equity,equity FROM mt5_account_snapshots WHERE account_login=? ORDER BY snapshot_date ASC LIMIT 4000').bind(login).all(),
 env.MT5_DB.prepare('SELECT operation_type,amount,occurred_at FROM mt5_account_operations WHERE account_login=? ORDER BY occurred_at ASC LIMIT 10000').bind(login).all()
 ]);
 const trades=results[1].results||[],performance=summarizeTrades(trades,results[3].results||[],results[4].results||[]);
 return json({ok:true,connected:true,account:{currency:a.currency,leverage:a.leverage,balance:a.balance,equity:a.equity,margin:a.margin,free_margin:a.free_margin,floating_profit:a.floating_profit,updated_at:a.updated_at},
 positions:results[0].results||[],closedTrades:trades.map(t=>({symbol:t.symbol,direction:t.direction,volume:t.volume,opened_at:t.opened_at,closed_at:t.closed_at,entry_price:t.entry_price,exit_price:t.exit_price,net_profit:t.net_profit})),
 lastSync:results[2]?{completed_at:results[2].completed_at}:null,performance},200,{'cache-control':'public, max-age=10, s-maxage=15, stale-while-revalidate=45'});
}
