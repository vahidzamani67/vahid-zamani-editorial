import { generateEditorialImage, resolveLeadSource, serveEditorialImage } from "./image-pipeline.mjs";
const MODEL="@cf/google/gemma-4-26b-a4b-it";
const FEEDS=["https://cointelegraph.com/rss","https://www.coindesk.com/arc/outboundfeeds/rss/","https://cryptoslate.com/feed/","https://www.theblock.co/rss.xml","https://bitcoinmagazine.com/.rss/full/"];
const json=(x,s=200)=>new Response(JSON.stringify(x),{status:s,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","access-control-allow-origin":"*"}});
const clean=s=>String(s||"").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
const tag=(x,t)=>{const m=x.match(new RegExp("<"+t+"[^>]*>([\\s\\S]*?)</"+t+">","i"));return m?clean(m[1].replace(/<!\[CDATA\[|\]\]>/g,"")):"";};
const dateTehran=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const iso=()=>new Date().toISOString();
const rssImage=x=>{const pats=[/<(?:media:content|media:thumbnail|enclosure)[^>]*url=["']([^"']+)["']/i,/<img[^>]+src=["']([^"']+)["']/i];for(const p of pats){const m=x.match(p);if(m?.[1]){try{const u=new URL(m[1]);if(u.protocol==="https:")return u.href;}catch{}}}return null;};
const parseAI=r=>{const candidates=[r?.choices?.[0]?.message?.content,r?.response,r?.result?.response,r?.output_text,r?.choices?.[0]?.text];for(const raw of candidates){if(typeof raw!=="string"||!raw.trim())continue;const s=raw.trim().replace(/^```(?:json)?/i,"").replace(/```$/,"").trim();const a=s.indexOf("{"),b=s.lastIndexOf("}");if(a<0||b<=a)continue;try{return JSON.parse(s.slice(a,b+1));}catch{}}throw Error("AI returned invalid JSON or empty message content");};
async function news(){const out=[];for(const url of FEEDS){try{const r=await fetch(url,{headers:{"user-agent":"VZEditorialBot/1.0","accept":"application/rss+xml,application/xml,text/xml"}});if(!r.ok)continue;const x=await r.text();for(const m of [...x.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)].slice(0,8)){const z=m[1],title=tag(z,"title"),link=tag(z,"link");if(title&&/^https?:\/\//.test(link))out.push({title,link,date:tag(z,"pubDate"),summary:tag(z,"description").slice(0,700),image:rssImage(z)});}}catch{}}const seen=new Set();return out.filter(x=>{if(seen.has(x.link))return false;seen.add(x.link);return true;}).sort((a,b)=>{const da=Date.parse(a.date||"")||0,db=Date.parse(b.date||"")||0;return db-da;}).slice(0,16);}
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
function ema(a,n){let v=avg(a.slice(0,n)),k=2/(n+1);for(let i=n;i<a.length;i++)v=a[i]*k+v*(1-k);return v;}
function rsi(a,n=14){let g=0,l=0;for(let i=a.length-n;i<a.length;i++){const d=a[i]-a[i-1];if(d>0)g+=d;else l-=d;}return l===0?100:100-100/(1+g/l);}
async function market(){const assets=[],chartAssets=[];const emaLine=(values,n)=>{const out=Array(values.length).fill(null);if(values.length<n)return out;let v=avg(values.slice(0,n)),k=2/(n+1);out[n-1]=v;for(let i=n;i<values.length;i++){v=values[i]*k+v*(1-k);out[i]=v;}return out;};for(const asset of ["BTC","ETH","BNB"]){const pair=asset==="BTC"?"XBTUSDT":asset+"USDT";const r=await fetch("https://api.kraken.com/0/public/OHLC?pair="+pair+"&interval=240");if(!r.ok)throw Error("Kraken unavailable for "+asset+" ("+r.status+")");const payload=await r.json();const key=Object.keys(payload.result||{}).find(k=>k!=="last");const c=key&&Array.isArray(payload.result[key])?payload.result[key].slice(0,-1).slice(-100):[];if(payload.error?.length||c.length<55)throw Error("Insufficient closed Kraken candles: "+asset+" "+JSON.stringify(payload.error||[]));const close=c.map(x=>+x[4]),high=c.map(x=>+x[2]),low=c.map(x=>+x[3]),last=close.at(-1),prev=close.at(-2),tr=[];for(let i=1;i<c.length;i++)tr.push(Math.max(high[i]-low[i],Math.abs(high[i]-close[i-1]),Math.abs(low[i]-close[i-1])));const e20=ema(close,20),e50=ema(close,50),rr=rsi(close),line20=emaLine(close,20),line50=emaLine(close,50),offset=Math.max(0,c.length-80);const candles=c.slice(-80).map((x,j)=>{const i=offset+j;return {t:+x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],ema20:line20[i],ema50:line50[i]};});assets.push({asset,price:last,change4hPct:(last/prev-1)*100,ema20:e20,ema50:e50,rsi14:rr,atr14:avg(tr.slice(-14)),atrPct:avg(tr.slice(-14))/last*100,trend:last>e20&&e20>e50?"bullish":last<e20&&e20<e50?"bearish":"mixed",lastCandleClosedAt:new Date(+c.at(-1)[0]*1000+4*60*60*1000).toISOString()});chartAssets.push({asset,candles});}const observedAt=iso();return {provider:"Kraken public spot OHLC",timeframe:"4H",observedAt,assets,chartData:{provider:"Kraken public spot OHLC",timeframe:"4H",observedAt,assets:chartAssets}};}
async function ai(env,kind,input){const system=kind==="article"?"You are the bilingual editorial desk of Vahid Zamani. Produce original evidence-led financial/crypto journalism in Persian and English. Use ONLY facts in supplied source items; invent no figures, quotes, events or causality. Distinguish reported facts from analysis and state uncertainty. Return ONLY valid JSON keys title_fa,title_en,excerpt_fa,excerpt_en,body_fa,body_en,lead_source_url,image_prompt. lead_source_url must exactly match the single RSS item chosen as the lead story. image_prompt must describe a specific editorial visual grounded only in that lead story, without adding facts. Both bodies must be Markdown, substantive and at least 500 characters. Include source links inline.":"You are the market research desk of Vahid Zamani. Write a scenario-based, non-predictive BTC/ETH/BNB 4H report. Use ONLY the supplied numeric data, preserve values exactly, never invent support/resistance levels, and do not give buy/sell commands. Discuss mixed/bullish/bearish scenarios, conditions and invalidation. Return ONLY valid JSON keys title_fa,title_en,summary_fa,summary_en,body_fa,body_en,bias (bullish|bearish|neutral). Both bodies at least 500 characters in Markdown. Do not include calendar dates or timestamps in the generated title, summaries, or body; the system appends the authoritative observation timestamp and data source.";
const compact=kind==="article"?{observedAt:input.observedAt,items:(input.items||[]).slice(0,10).map(x=>({title:x.title,link:x.link,date:x.date,summary:String(x.summary||"").slice(0,600)}))}:input;const user=kind==="article"?"Create one news-led bilingual article from these current RSS items. Choose exactly ONE lead story and return its exact link as lead_source_url. Write image_prompt as a concrete visual brief for that exact story (no text or logos). Use another item only if it reports the same event or independently corroborates the same facts. Never combine unrelated news stories in one article. Do not infer facts beyond the supplied summaries; attribute claims and state what remains unknown. Use 3-5 sections. INPUT: "+JSON.stringify(compact):"Create one bilingual 4H BTC/ETH/BNB market report. Interpret EMA20/EMA50, RSI14, 4h change and ATR descriptively, not as standalone signals. Provide three conditional scenarios. INPUT: "+JSON.stringify(compact);
const messages=[{role:"system",content:system},{role:"user",content:user}];let lastError;for(let attempt=0;attempt<2;attempt++){try{const result=await env.AI.run(MODEL,{messages,max_tokens:3200,temperature:attempt===0?0.2:0.1,chat_template_kwargs:{enable_thinking:false}});return parseAI(result);}catch(error){lastError=error;}}throw Error("AI generation failed after retry: "+String(lastError?.message||lastError));}
async function run(env,kind,slot){
 const day=dateTehran(),key=day+":"+slot;
 let old=await env.DB.prepare("SELECT status,created_at FROM ai_editorial_runs WHERE slot_key=?").bind(key).first();
 if(old?.status==="published")return {skipped:true,reason:"slot already published"};
 if(old?.status==="started"){
  const age=Date.now()-Date.parse(String(old.created_at||"").replace(" ","T")+"Z");
  if(Number.isFinite(age)&&age<15*60*1000)return {skipped:true,reason:"slot is already running"};
  await env.DB.prepare("UPDATE ai_editorial_runs SET status='failed',error='stale run recovered' WHERE slot_key=? AND status='started' AND created_at=?").bind(key,old.created_at).run();
  old={...old,status:"failed"};
 }
 const cap=kind==="article"?3:1;
 const used=await env.DB.prepare("SELECT COUNT(*) n FROM ai_editorial_runs WHERE run_date=? AND content_type=? AND status='published'").bind(day,kind).first();
 if(Number(used?.n||0)>=cap)return {skipped:true,reason:"daily publishing cap reached"};
 if(old?.status==="failed"){
  const retry=await env.DB.prepare("UPDATE ai_editorial_runs SET status='started',error=NULL,created_at=CURRENT_TIMESTAMP,finished_at=NULL,title=NULL WHERE slot_key=? AND status='failed'").bind(key).run();
  if(!retry.meta?.changes)return {skipped:true,reason:"another run claimed this slot"};
 }else if(!old){
  const claim=await env.DB.prepare("INSERT OR IGNORE INTO ai_editorial_runs(slot_key,run_date,content_type,status) VALUES(?,?,?,'started')").bind(key,day,kind).run();
  if(!claim.meta?.changes)return {skipped:true,reason:"slot already claimed"};
 }else return {skipped:true,reason:"slot state is not retryable"};
 let generatedImageKey=null;
 try{
  let data,d;
  if(kind==="article"){
   data=await news();
   const recent=await env.DB.prepare("SELECT body_en FROM articles WHERE category='ai-editorial' AND status='published' AND published_at>=?").bind(new Date(Date.now()-24*60*60*1000).toISOString()).all();
   data=data.filter(item=>!(recent.results||[]).some(row=>String(row.body_en||"").includes(item.link)));
   if(data.length<2)throw Error("Not enough fresh, unused RSS sources; publication withheld.");
   d=await ai(env,kind,{observedAt:iso(),items:data});
   for(const k of ["title_fa","title_en","excerpt_fa","excerpt_en","body_fa","body_en"])if(typeof d[k]!=="string"||d[k].trim().length<(k.startsWith("title")?8:k.startsWith("excerpt")?35:500))throw Error("Quality gate failed: "+k);
   const citedLinks=[...new Set([...d.body_fa.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g),...d.body_en.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)].map(m=>m[1]))];
   const allowedSources=new Map(data.map(item=>[item.link,item]));
   const unsupportedLinks=citedLinks.filter(url=>!allowedSources.has(url));
   if(unsupportedLinks.length)throw Error("Quality gate failed: article contains links outside supplied RSS sources.");
   const leadSource=resolveLeadSource(d.lead_source_url,data);
   if(!citedLinks.includes(leadSource.link))throw Error("Quality gate failed: selected lead story must be cited in the article.");
   const citedSources=data.filter(item=>citedLinks.includes(item.link));
   if(!citedSources.length)throw Error("Quality gate failed: article has no traceable source citations.");
   const sourceBlock="\n\n---\n### منابع / Sources\n"+citedSources.map(x=>"- ["+x.title.replace(/[\[\]]/g,"")+"]("+x.link+") — "+(x.date||"date unavailable")).join("\n");
   const suffix=slot==="article-pm"?"-b":slot==="article-night"?"-c":"-a";
   const slug=day+"-"+d.title_en.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,55)+suffix;
   const generatedCover=await generateEditorialImage(env,{slug,leadSource,imagePrompt:d.image_prompt});
   generatedImageKey=generatedCover.key;
   await env.DB.prepare("INSERT INTO articles(slug,title_fa,title_en,excerpt_fa,excerpt_en,body_fa,body_en,cover_image,category,status,published_at,updated_at) VALUES(?,?,?,?,?,?,?,?,'ai-editorial','published',?,CURRENT_TIMESTAMP)").bind(slug,d.title_fa,d.title_en,d.excerpt_fa,d.excerpt_en,d.body_fa+sourceBlock,d.body_en+sourceBlock,generatedCover.url,iso()).run();
  }else{
   data=await market();d=await ai(env,kind,{provider:data.provider,timeframe:data.timeframe,observedAt:data.observedAt,assets:data.assets});
   for(const k of ["title_fa","title_en","summary_fa","summary_en","body_fa","body_en"])if(typeof d[k]!=="string"||d[k].trim().length<(k.startsWith("title")?8:k.startsWith("summary")?35:500))throw Error("Quality gate failed: "+k);
   const marketText=[d.title_fa,d.title_en,d.summary_fa,d.summary_en,d.body_fa,d.body_en].join("\n");
   const dateLike=/(?:\b(?:19|20)\d{2}[-/]\d{1,2}[-/]\d{1,2}\b|\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+(?:19|20)\d{2}\b|[۰-۹]{4}[-/][۰-۹]{1,2}[-/][۰-۹]{1,2}|[۰-۹]{1,2}\s+(?:فروردین|اردیبهشت|خرداد|تیر|مرداد|شهریور|مهر|آبان|آذر|دی|بهمن|اسفند)\s+[۰-۹]{4})/i;
   if(dateLike.test(marketText))throw Error("Quality gate failed: model-generated calendar date is not allowed; canonical timestamp is appended by the system.");
   if(!["bullish","bearish","neutral"].includes(d.bias))d.bias="neutral";
   const note="\n\n---\n**Data source:** Kraken public spot 4H OHLC. **Observed:** "+data.observedAt+" UTC. **Indicators:** EMA20/EMA50, RSI14, ATR14.";
   await env.DB.prepare("INSERT INTO market_reports(asset,timeframe,bias,title_fa,title_en,summary_fa,summary_en,body_fa,body_en,chart_data,status,published_at,updated_at) VALUES(?,'4H',?,?,?,?,?,?,?,?,'published',?,CURRENT_TIMESTAMP)").bind("BTC/ETH/BNB",d.bias,d.title_fa,d.title_en,d.summary_fa,d.summary_en,d.body_fa+note,d.body_en+note,JSON.stringify(data.chartData),iso()).run();
  }
  await env.DB.prepare("UPDATE ai_editorial_runs SET status='published',title=?,finished_at=CURRENT_TIMESTAMP WHERE slot_key=?").bind(d.title_fa,key).run();
  let rebuild=null;
  if(kind==="article"&&env.PAGES_DEPLOY_HOOK_URL){
   try{const response=await fetch(env.PAGES_DEPLOY_HOOK_URL,{method:"POST",signal:AbortSignal.timeout(12000)});rebuild={triggered:response.ok,status:response.status};if(!response.ok)console.error("VZ_PAGES_REBUILD_FAILED",response.status,(await response.text()).slice(0,300));}
   catch(error){rebuild={triggered:false,error:String(error?.message||error).slice(0,200)};console.error("VZ_PAGES_REBUILD_FAILED",rebuild.error);}
  }
  return {published:true,kind,title:d.title_fa,date:day,rebuild};
 }catch(e){
  if(generatedImageKey&&env.IMAGE_BUCKET?.delete){try{await env.IMAGE_BUCKET.delete(generatedImageKey);}catch(cleanupError){console.error("VZ_EDITORIAL_IMAGE_CLEANUP_FAILED",String(cleanupError?.message||cleanupError));}}
  await env.DB.prepare("UPDATE ai_editorial_runs SET status='failed',error=?,finished_at=CURRENT_TIMESTAMP WHERE slot_key=?").bind(String(e?.message||e).slice(0,500),key).run();
  throw e;
 }
}
export default {
 async fetch(req,env){
  const u=new URL(req.url);
  if(u.pathname==="/health")return json({ok:true,service:"VZ AI Editorial Engine",model:MODEL,timezone:"Asia/Tehran",limits:{articles:3,market:1},time:iso()});
  if(u.pathname.startsWith("/image/")){
   const key=u.pathname.slice("/image/".length).split("/").map(part=>{try{return decodeURIComponent(part);}catch{return "";}}).join("/");
   return serveEditorialImage(env.IMAGE_BUCKET,key);
  }
  if(u.pathname==="/status"){
   const day=dateTehran();
   const rows=await env.DB.prepare("SELECT content_type,status,COUNT(*) count FROM ai_editorial_runs WHERE run_date=? GROUP BY content_type,status").bind(day).all();
   return json({date:day,usage:rows.results,limits:{article:3,market:1}});
  }
  if(u.pathname==="/run"&&req.method==="POST"){
   if(!env.EDITORIAL_RUN_KEY||req.headers.get("authorization")!=="Bearer "+env.EDITORIAL_RUN_KEY)return json({error:"unauthorized"},401);
   const kind=u.searchParams.get("kind")==="market"?"market":"article";
   try{return json(await run(env,kind,"manual-"+Date.now()+"-"+Math.random().toString(36).slice(2)));}catch(e){return json({error:String(e?.message||e)},502);}
  }
  return json({error:"not found"},404);
 },
 async scheduled(event,env,ctx){
  const slot=event.cron==="30 5 * * *"?"article-am":event.cron==="30 10 * * *"?"article-pm":event.cron==="30 15 * * *"?"market-daily":event.cron==="50 15 * * *"?"article-night":null;
  if(!slot)return;
  if(slot==="article-night"){
   ctx.waitUntil((async()=>{
    for(const retrySlot of ["article-am","article-pm"]){try{await run(env,"article",retrySlot);}catch(e){console.error("VZ_EDITORIAL_RETRY_FAILED",retrySlot,String(e?.message||e));}}
    try{await run(env,"article","article-night");}catch(e){console.error("VZ_EDITORIAL_FAILED",slot,String(e?.message||e));}
   })());
   return;
  }
  const kind=slot==="market-daily"?"market":"article";
  ctx.waitUntil(run(env,kind,slot).catch(e=>console.error("VZ_EDITORIAL_FAILED",slot,String(e?.message||e))));
 }
};