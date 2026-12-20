import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Asset} from 'expo-asset';
import {request} from './storage';
import {photos,Product} from './catalog';
import {useAdminCopy} from './adminCopy';
import {productName} from './localizedContent';
import {Language} from './i18n';
import {OfficialNablusSymbol} from './OfficialNablusBrand';
import type {Order,OrderStatus} from './AdminOrders';
import type {CommandCenterProps} from './AdminCommandCenter';

// Admin overview (web): a warm workshop scene with floating glass cards, all fed by real data:
// website orders (/api/admin/orders) and the recorded workshop analytics already loaded by the workspace.
// Markers on the scene open the newest order; advancing its status calls the real API and then
// ripples through every card. The background is an AI illustration and is labeled as such.

export const commandCenterAvailable=true;

const plate=require('../assets/story/heritage-hero.jpg');
const fallbackPhoto=require('../assets/products/catalog/traditional-soap-web.jpg');
const uri=(m:unknown)=>{try{return Asset.fromModule(m as number).uri;}catch{return typeof m==='string'?m:'';}};
const reduced=()=>typeof window!=='undefined'&&!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const NEXT:Partial<Record<OrderStatus,OrderStatus>>={new:'contacted',contacted:'confirmed',confirmed:'delivered'};
const STEP:Record<OrderStatus,number>={new:1,contacted:2,confirmed:3,delivered:4,cancelled:0};
const RAIL=[['overview','grid'],['orders','bag'],['products','soap'],['feedback','chat'],['markets','globe'],['ai','spark']] as const;

/** Animated number: eases from its last value to the new target (1-(1-t)^3). */
function useTween(target:number,duration=800,delay=0){
 const still=reduced(),[value,setValue]=useState(still?target:0),current=useRef(still?target:0),first=useRef(true);
 useEffect(()=>{if(still){current.current=target;setValue(target);return;}let raf=0,start=0;const from=current.current,wait=first.current?delay:0;first.current=false;
  const timer=setTimeout(()=>{const step=(now:number)=>{if(!start)start=now;const k=Math.min(1,(now-start)/duration),e=1-Math.pow(1-k,3);current.current=from+(target-from)*e;setValue(current.current);if(k<1)raf=requestAnimationFrame(step);};raf=requestAnimationFrame(step);},wait);
  return()=>{clearTimeout(timer);cancelAnimationFrame(raf);};},[target]);
 return value;
}

const dayKey=(d:Date)=>`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
const lastDays=(n:number)=>Array.from({length:n},(_,i)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(n-1-i));return d;});
const pieces=(o:Order)=>o.items.reduce((s,i)=>s+i.quantity,0);
const initials=(name:string)=>name.trim().split(/\s+/).slice(0,2).map(w=>[...w][0]||'').join('').toUpperCase()||'•';
/** Smooth line through points (Catmull-Rom, tension 1/6), as an SVG path. */
function smooth(points:[number,number][],closed=false){
 if(points.length<2)return '';const p=(i:number)=>points[closed?(i+points.length)%points.length:Math.max(0,Math.min(points.length-1,i))];
 let d=`M${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;const n=closed?points.length:points.length-1;
 for(let i=0;i<n;i++){const a=p(i-1),b=p(i),c=p(i+1),e=p(i+2);d+=` C${(b[0]+(c[0]-a[0])/6).toFixed(1)} ${(b[1]+(c[1]-a[1])/6).toFixed(1)} ${(c[0]-(e[0]-b[0])/6).toFixed(1)} ${(c[1]-(e[1]-b[1])/6).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`;}
 return closed?d+'Z':d;
}
// The soap pile in the plate (1600×900), outlined when an order is open.
const PILE:[number,number][]=[[940,300],[1070,292],[1200,298],[1206,440],[1330,450],[1336,505],[1440,560],[1420,665],[1396,760],[1270,738],[1160,702],[1010,704],[900,684],[800,662],[797,560],[806,470],[935,468]];

const ICONS:Record<string,React.ReactNode>={
 grid:<><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></>,
 bag:<><path d="M6 8h12l-1 12H7L6 8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></>,
 soap:<><rect x="4" y="9" width="16" height="10" rx="3"/><path d="M8 9V7.5A2.5 2.5 0 0 1 10.5 5h3A2.5 2.5 0 0 1 16 7.5V9"/><circle cx="17.5" cy="4" r="1.2"/><circle cx="20" cy="6.5" r=".8"/></>,
 chat:<path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v6a2.5 2.5 0 0 1-2.5 2.5H11l-4 3.5V15h0a2.5 2.5 0 0 1-2-2.5v-6Z"/>,
 globe:<><circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.5 2.3 3.6 5 3.6 8s-1.1 5.7-3.6 8c-2.5-2.3-3.6-5-3.6-8S9.5 6.3 12 4Z"/></>,
 spark:<path d="M12 3.5l1.8 5.2 5.2 1.8-5.2 1.8L12 17.5l-1.8-5.2L5 10.5l5.2-1.8L12 3.5ZM18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8L18 15Z"/>,
 bell:<><path d="M6.5 16V11a5.5 5.5 0 0 1 11 0v5l1.5 2h-14l1.5-2Z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></>,
 search:<><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></>,
 layers:<><path d="m12 4 8 4.5-8 4.5-8-4.5L12 4Z"/><path d="m4 13 8 4.5 8-4.5"/></>,
 expand:<><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></>,
 phone:<path d="M6.5 4h3l1.5 4-2 1.3a10 10 0 0 0 5.7 5.7L16 13l4 1.5v3a2 2 0 0 1-2.2 2A15.8 15.8 0 0 1 4.5 6.2 2 2 0 0 1 6.5 4Z"/>,
 check:<path d="m5 12.5 4.5 4.5L19 7.5"/>,
 out:<><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M10 16l-4-4 4-4M6 12h10"/></>,
 home:<><path d="M4 11 12 4l8 7"/><path d="M6.5 9.5V20h11V9.5"/></>,
};
const Ico=({name,size}:{name:string;size?:string})=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={size?{width:size,height:size}:undefined}>{ICONS[name]}</svg>;

type FeedRow={id:string;who:string;text:string;at:number;fresh?:boolean};

export default function AdminCommandCenter({token,report,products,language,ar,reload,onTab,onExit,onLogout}:CommandCenterProps){
 const t=useAdminCopy(),lang=language as Language;
 const [orders,setOrders]=useState<Order[]|null>(null),[failed,setFailed]=useState(false);
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[cardError,setCardError]=useState('');
 const [layers,setLayers]=useState({orders:true,workshop:false}),[railHover,setRailHover]=useState<number|null>(null);
 const [bar,setBar]=useState<number|null>(null),[query,setQuery]=useState(''),[profile,setProfile]=useState(false);
 const [events,setEvents]=useState<FeedRow[]>([]),[focusId,setFocusId]=useState<string|null>(null),[stepped,setStepped]=useState(false);
 const [mobile,setMobile]=useState(()=>typeof window!=='undefined'&&window.matchMedia('(max-width:820px),(max-aspect-ratio:4/5)').matches);
 const root=useRef<HTMLDivElement>(null);
 const css=useMemo(()=>styles(),[]);
 const num=useMemo(()=>new Intl.NumberFormat(language),[language]);
 const rel=useMemo(()=>new Intl.RelativeTimeFormat(language,{numeric:'auto',style:'short'}),[language]);
 const ago=(seconds:number)=>{const s=Math.max(0,Date.now()/1000-seconds);return s<60?rel.format(0,'second'):s<3600?rel.format(-Math.round(s/60),'minute'):s<86400?rel.format(-Math.round(s/3600),'hour'):rel.format(-Math.round(s/86400),'day');};
 const productById=useMemo(()=>Object.fromEntries(products.map(p=>[p.id,p])),[products]);
 const itemName=(i:{productId:string;ar:string;en:string})=>productById[i.productId]?productName(productById[i.productId],lang):(ar?i.ar:i.en);

 useEffect(()=>{let live=true;setFailed(false);request('/api/admin/orders?limit=500',undefined,token).then(v=>{if(live)setOrders(v.items);}).catch(()=>{if(live){setFailed(true);setOrders([]);}});return()=>{live=false;};},[token,reload]);
 useEffect(()=>{const mq=window.matchMedia('(max-width:820px),(max-aspect-ratio:4/5)');const on=()=>setMobile(mq.matches);mq.addEventListener('change',on);return()=>mq.removeEventListener('change',on);},[]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){setOpen(false);setProfile(false);}};const click=(e:MouseEvent)=>{const el=e.target as HTMLElement;if(!el.closest?.('.det,.mk.nw .pill,.hits,.keep'))setOpen(false);if(!el.closest?.('.prof'))setProfile(false);};document.addEventListener('keydown',key);document.addEventListener('click',click);return()=>{document.removeEventListener('keydown',key);document.removeEventListener('click',click);};},[]);
 useEffect(()=>{const el=root.current;if(!el)return;if(reduced()){el.classList.remove('intro');return;}const t1=setTimeout(()=>el.classList.remove('intro'),2600);return()=>clearTimeout(t1);},[]);

 // ---- Derived, all from recorded data ----
 const all=orders||[];
 const live=all.filter(o=>o.status!=='cancelled');
 const count=(s:OrderStatus)=>all.filter(o=>o.status===s).length;
 const newCount=count('new'),totalPieces=live.reduce((s,o)=>s+pieces(o),0);
 const days14=lastDays(14),days12=days14.slice(2),days11=days14.slice(3);
 const byDay=(fn:(o:Order)=>number)=>{const m:Record<string,number>={};for(const o of live){const k=dayKey(new Date(o.created*1000));m[k]=(m[k]||0)+fn(o);}return m;};
 const piecesDay=byDay(pieces),ordersDay=byDay(()=>1);
 const before=live.filter(o=>o.created*1000<days14[0].getTime()).reduce((s,o)=>s+pieces(o),0);
 const cumulative=days14.reduce<number[]>((a,d)=>[...a,(a.length?a[a.length-1]:before)+(piecesDay[dayKey(d)]||0)],[]);
 const weekPieces=days14.slice(7).reduce((s,d)=>s+(piecesDay[dayKey(d)]||0),0);
 const todayOrders=ordersDay[dayKey(days14[13])]||0;
 const lolli=days11.map(d=>ordersDay[dayKey(d)]||0),lolliMax=Math.max(1,...lolli);
 const rate=live.length?Math.round((count('confirmed')+count('delivered'))/live.length*100):0;
 const completedSeries=(report?.activity||[]).slice(-9).map(a=>a.completed);
 const shares=useMemo(()=>{const m:Record<string,{n:number;item:Order['items'][number]}>={};for(const o of live)for(const i of o.items){m[i.productId]={n:(m[i.productId]?.n||0)+i.quantity,item:i};}return Object.values(m).sort((a,b)=>b.n-a.n).slice(0,3);},[orders]);
 const barValues=days12.map(d=>piecesDay[dayKey(d)]||0),barMax=Math.max(4,Math.ceil(Math.max(...barValues)*1.3/4)*4);
 const focus=all.find(o=>o.id===focusId)||all.find(o=>o.status==='new')||all.find(o=>o.status==='contacted'||o.status==='confirmed')||all[0];
 const feed=useMemo(()=>{const rows:FeedRow[]=[...events];
  for(const o of all.slice(0,8))rows.push({id:'o'+o.id,who:o.name,text:`${t('ccNewOrder')} · ${o.items.map(i=>`${i.quantity}× ${itemName(i)}`).join(ar?'، ':', ')} · ${o.city}`,at:o.created});
  for(const r of (report?.reviews||[]).slice(0,6))rows.push({id:'r'+r.id,who:'★'.repeat(r.rating),text:r.text,at:Date.parse(r.createdAt)/1000});
  const seen=new Set<string>();return rows.filter(r=>!seen.has(r.id)&&seen.add(r.id)).sort((a,b)=>b.at-a.at).slice(0,3);},[orders,events,report,language]);
 const searchHits=query.trim().length>=2?all.filter(o=>[o.name,o.phone,o.city,o.id.slice(-8)].some(v=>v.toLowerCase().includes(query.trim().toLowerCase()))).slice(0,5):[];

 // ---- Tweened numbers (intro and live updates) ----
 const tPieces=useTween(totalPieces,800,550),tNew=newCount,tRate=useTween(rate,800,620),tDone=useTween(report?.kpis?.completed||0,800,600);
 const tShareTotal=useTween(totalPieces,800,700),tStep=useTween(focus?STEP[focus.status]*25:0,520,400);
 const [flip,setFlip]=useState<{from:number;to:number}|null>(null);const lastNew=useRef<number|null>(null);
 useEffect(()=>{if(orders===null)return;if(lastNew.current!==null&&lastNew.current!==newCount&&!reduced()){setFlip({from:lastNew.current,to:newCount});const x=setTimeout(()=>setFlip(null),450);lastNew.current=newCount;return()=>clearTimeout(x);}lastNew.current=newCount;},[newCount,orders]);

 const advance=async()=>{if(!focus||busy)return;const next=NEXT[focus.status];if(!next){onTab('orders');return;}setBusy(true);setCardError('');
  try{await request('/api/admin/orders/'+encodeURIComponent(focus.id),{status:next},token,'PATCH');setFocusId(focus.id);setStepped(true);
   const apply=()=>setOrders(list=>(list||[]).map(o=>o.id===focus.id?{...o,status:next}:o));
   if(reduced()){apply();setEvents(e=>[{id:'e'+Date.now(),who:focus.name,text:`${t(next)} · ${focus.items.map(i=>itemName(i)).join(ar?'، ':', ')}`,at:Date.now()/1000},...e]);}
   else{setTimeout(apply,300);setTimeout(()=>setEvents(e=>[{id:'e'+Date.now(),who:focus.name,text:`${t(next)} · ${focus.items.map(i=>itemName(i)).join(ar?'، ':', ')}`,at:Date.now()/1000,fresh:true},...e]),1500);}
  }catch{setCardError(t('error'));}finally{setBusy(false);}};
 const action=focus?({new:t('ccMarkContacted'),contacted:t('ccMarkConfirmed'),confirmed:t('ccMarkDelivered'),delivered:t('ccDone'),cancelled:t('cancelled')} as Record<OrderStatus,string>)[focus.status]:t('ccOpenOrders');

 // ---- Pieces ----
 const sparkPts:[number,number][]=cumulative.map((v,i)=>[i/13*182,54-(v-cumulative[0])/Math.max(1,cumulative[13]-cumulative[0])*46]);
 const spark=smooth(sparkPts);
 const doneMax=Math.max(1,...completedSeries),dashPts:[number,number][]=completedSeries.map((v,i)=>[completedSeries.length>1?i/(completedSeries.length-1)*176:0,40-v/doneMax*32]);
 const arc=(r:number)=>{const p=(a:number)=>`${(92+r*Math.cos(a*Math.PI/180)).toFixed(2)} ${(92+r*Math.sin(a*Math.PI/180)).toFixed(2)}`;return `M${p(135)} A${r} ${r} 0 1 1 ${p(405)}`;};
 const donutColors=['#f2b25c','#c98a3a','#f6ead8'];
 const shareTotal=Math.max(1,shares.reduce((s,x)=>s+x.n,0));
 const highlight=bar??barValues.reduce((best,v,i)=>v>=barValues[best]?i:best,barValues.length-1);
 const focusPhoto=focus?.items.map(i=>productById[i.productId]?.imageUrl||(photos[i.productId]?uri(photos[i.productId]):'')).find(Boolean)||uri(fallbackPhoto);
 const ready=newCount>0;
 const card=(cls:string,children:React.ReactNode,extra?:React.HTMLAttributes<HTMLElement>)=><section className={'card rv '+cls} {...extra}>{children}</section>;

 const detail=<div className={'det'+(open?' open':'')} role="dialog" aria-label={t('ccLatest')} onClick={e=>e.stopPropagation()}>
  {focus?<><div className="ph" style={{backgroundImage:`url("${focusPhoto}")`}}><span className="pchip"><i/>{t(focus.status)}</span></div>
   <div className="db"><b className="dt">{t('orderReference')} #{focus.id.slice(-8).toUpperCase()}</b><div className="ds"><bdi>{focus.name}</bdi> · <bdi>{focus.city}</bdi> · {ago(focus.created)}</div>
    <div className="dbig">{num.format(pieces(focus))}<small>{t('ccPieceUnit')}</small></div>
    <div className="ditems">{focus.items.map(i=><span key={i.productId}>{i.quantity}× {itemName(i)}</span>)}</div>
    <div className="dstats"><a href={`tel:${focus.phone.replace(/[^\d+]/g,'')}`} className="tel"><Ico name="phone"/><bdi>{focus.phone}</bdi></a>{!!focus.notes&&<span title={focus.notes}>{t('notes')} ✓</span>}</div></div>
   <button type="button" className={'go'+(stepped&&!NEXT[focus.status]?' done':'')} disabled={busy} onClick={advance} data-testid="cc-advance">{busy?<span>…</span>:<span>{NEXT[focus.status]?<Ico name="check"/>:<Ico name="bag"/>}{NEXT[focus.status]?action:t('ccOpenOrders')}</span>}</button>
   {!!cardError&&<p className="derr" role="alert">{cardError}</p>}</>
  :<div className="db"><b className="dt">{t('ccNoOrders')}</b><button type="button" className="go" onClick={()=>onTab('orders')}><span><Ico name="bag"/>{t('ccOpenOrders')}</span></button></div>}
 </div>;

 const marker=(id:string,x:number,y:number,label:string,value:string,cls='',delay=0,onClick?:()=>void,child?:React.ReactNode)=><div key={id} className={'mk rv '+cls} style={{left:(ar?100-x:x)+'%',top:y+'%','--d':delay+'ms'} as React.CSSProperties}>
  <span className="stem"/><span className="dot"/>
  <button type="button" className="pill" data-testid={'cc-marker-'+id} aria-expanded={onClick?open:undefined} onClick={e=>{e.stopPropagation();onClick?.();}}><i/>{label}<em> · {value}</em></button>{child}</div>;

 return <div ref={root} className={'cc intro'+(open?' focus':'')+(layers.orders?' l-orders':'')+(layers.workshop?' l-workshop':'')} dir={ar?'rtl':'ltr'} lang={language} data-testid="admin-command-center">
  <style>{css}</style>
  <div className="app">
   <div className="map">
    <div className="world">
     <div className="scene"><img className="plate" src={uri(plate)} alt={t('ccAiArt')}/>
     <svg className="field" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">
      <defs><filter id="ccblur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="38"/></filter></defs>
      <ellipse className="glow" cx="820" cy="230" rx="190" ry="110" filter="url(#ccblur)"/><ellipse className="glow" cx="1360" cy="230" rx="170" ry="110" filter="url(#ccblur)"/>
      <ellipse className="glow ws" cx="680" cy="570" rx="230" ry="110" filter="url(#ccblur)"/>
      <path className="field-fill" d={smooth(PILE,true)}/><path className="field-line" d={smooth(PILE,true)} pathLength={1}/>
     </svg></div>
     <div className="vig"/>
     <div className="layer orders">
      {marker('confirmed',50,20,t('confirmed'),num.format(count('confirmed')),'',350)}
      {marker('delivered',84.5,17.5,t('delivered'),num.format(count('delivered')),'far',400)}
      {marker('new',66.9,42.2,t('newOrders'),num.format(newCount),ready?'nw ready':'nw',650,()=>setOpen(o=>!o),mobile?null:detail)}
     </div>
     <div className="layer workshop">
      {marker('completed',42,62,t('completed'),num.format(report?.kpis?.completed||0),'ws',0)}
      {marker('designs',68.8,57.8,t('savedDesigns'),num.format(report?.kpis?.saved||0),'ws',0)}
     </div>
    </div>
    {mobile&&detail}
    <span className="aiart">✦ {t('ccAiArt')}</span>
   </div>

   <header className="brand rv" style={{'--d':'120ms'} as React.CSSProperties}>
    <button type="button" className="logo" onClick={()=>onTab('overview')}><span className="mark"><OfficialNablusSymbol height={26}/></span><span className="word">NABLUS</span></button>
    <div className="search"><Ico name="search"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={t('ccSearch')} aria-label={t('search')} data-testid="cc-search"/>
     {searchHits.length>0&&<ul className="hits">{searchHits.map(o=><li key={o.id}><button type="button" onClick={()=>{setQuery('');setFocusId(o.id);setOpen(true);}}><b>{o.name}</b><span>{o.city} · #{o.id.slice(-8).toUpperCase()} · {t(o.status)}</span></button></li>)}</ul>}</div>
   </header>
   <div className="user rv" style={{'--d':'120ms'} as React.CSSProperties}>
    <button type="button" className="bell" aria-label={t('newOrders')} onClick={()=>onTab('orders')}><Ico name="bell"/>{newCount>0&&<i/>}</button>
    <div className="prof"><button type="button" className="pp" aria-expanded={profile} onClick={()=>setProfile(p=>!p)}><span className="av">NS</span><span className="pt"><b>Nablus Soap</b><small>{t('workspace')}</small></span></button>
     {profile&&<div className="pmenu"><button type="button" onClick={onExit}><Ico name="home"/>{t('back')}</button><button type="button" onClick={onLogout} data-testid="cc-logout"><Ico name="out"/>{t('logout')}</button></div>}</div>
   </div>

   <nav className="rail rv" style={{'--d':'150ms','--a':0,'--h':railHover??0} as React.CSSProperties} onMouseLeave={()=>setRailHover(null)} aria-label={t('workspace')}>
    <span className="act"/><span className={'hi'+(railHover!==null?' on':'')}/>
    {RAIL.map(([key,icon],i)=><button key={key} type="button" className={'row'+(i===0?' on':'')} onMouseEnter={()=>setRailHover(i)} onFocus={()=>setRailHover(i)} onClick={()=>onTab(key)} data-testid={'cc-nav-'+key} aria-current={i===0?'page':undefined}><Ico name={icon}/>{key==='orders'&&newCount>0&&<i className="badge"/>}<span className="lbl">{t(key)}</span></button>)}
   </nav>

   <div className="chips rv" style={{'--d':'650ms'} as React.CSSProperties}>
    {(['orders','workshop'] as const).map(k=><button key={k} type="button" className={'lchip'+(layers[k]?' on':'')} aria-pressed={layers[k]} onClick={()=>setLayers(l=>({...l,[k]:!l[k]}))}><Ico name="layers"/>{k==='orders'?t('orders'):t('ccWorkshop')}</button>)}
   </div>

   {card('ov',<>
    <div className="hd"><h2 className="ttl">{t('ccOverview')}</h2><button type="button" className="ibtn" aria-label={t('orders')} onClick={()=>onTab('orders')}><Ico name="expand"/></button></div>
    <div className="grid">
     <div className="tile"><div className="tl">{t('ccPieces')}</div><div className="tv"><b>{num.format(Math.round(tPieces))}<small>{t('ccPieceUnit')}</small></b>{weekPieces>0&&<span className="chip">{t('ccThisWeek').replace('{0}',num.format(weekPieces))}</span>}</div>
      <svg className="spark" viewBox="0 0 182 58" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="ccg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e8a54e" stopOpacity=".9"/><stop offset="1" stopColor="#8a5a24" stopOpacity=".3"/></linearGradient><clipPath id="ccc1"><rect className="clip1" x="0" y="0" height="58" width="182"/></clipPath></defs><g clipPath="url(#ccc1)"><path d={spark+' L182 58 L0 58Z'} fill="url(#ccg1)"/><path d={spark} fill="none" stroke="#f6c47a" strokeWidth="1.6"/></g></svg></div>
     <div className="tile"><div className="tl">{t('newOrders')}</div><div className="tv"><b className="flipbox">{flip?<><span className="out">{num.format(flip.from)}</span><span className="in">{num.format(flip.to)}</span></>:num.format(tNew)}</b>{todayOrders>0&&<span className="chip">{t('ccToday').replace('{0}',num.format(todayOrders))}</span>}</div>
      <div className="maxl"><span>{t('ccBestDay')} {num.format(Math.max(...lolli))}</span></div>
      <svg className="lolli" viewBox="0 0 182 46" aria-hidden="true">{lolli.map((v,i)=>{const h=v/lolliMax;const y=46-Math.max(.06,h)*40;return <g key={i} className="lp" style={{'--i':i} as React.CSSProperties}><line x1={6+i*17} x2={6+i*17} y1={46} y2={y} stroke="rgba(246,234,216,.55)" strokeWidth="1.4"/><circle cx={6+i*17} cy={y} r={v?3.2:2} fill={v?'#f6c47a':'rgba(246,234,216,.35)'}/></g>;})}</svg></div>
     <div className="tile"><div className="tl">{t('completed')}</div><div className="tv"><b>{num.format(Math.round(tDone))}</b><span className="chip">{t('ccWorkshop')}</span></div>
      <svg className="dash" viewBox="0 0 182 44" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="ccg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e8a54e" stopOpacity=".7"/><stop offset="1" stopColor="#8a5a24" stopOpacity=".15"/></linearGradient><clipPath id="ccc2"><rect className="clip2" x="0" y="0" height="44" width="182"/></clipPath></defs>{dashPts.length>1&&<g clipPath="url(#ccc2)"><path d={`M${dashPts.map(p=>p.join(' ')).join(' L')} L176 44 L0 44Z`} fill="url(#ccg2)"/><path d={`M${dashPts.map(p=>p.join(' ')).join(' L')}`} fill="none" stroke="#f6c47a" strokeWidth="1.4" strokeDasharray="3 3"/>{dashPts.map((p,i)=><circle key={i} cx={p[0]} cy={p[1]} r="2.4" fill="#f6c47a"/>)}</g>}</svg></div>
     <div className="tile"><div className="tl">{t('ccRate')}</div>
      <svg className="gauge" viewBox="0 0 182 86" aria-hidden="true">{Array.from({length:34},(_,i)=>{const a=Math.PI+i/33*Math.PI,on=i<Math.round(tRate/100*34);return <line key={i} x1={91+60*Math.cos(a)} y1={82+60*Math.sin(a)} x2={91+76*Math.cos(a)} y2={82+76*Math.sin(a)} strokeWidth="4.2" strokeLinecap="round" stroke={on?`hsl(${30+i/34*8} 78% ${52+i/34*16}%)`:'rgba(246,234,216,.16)'}/>;})}</svg>
      <b className="gv">{num.format(Math.round(tRate))}%</b></div>
    </div></>,{'aria-label':t('ccOverview'),style:{'--d':'120ms'} as React.CSSProperties})}

   {card('wo',<>
    <div className="wtop"><div><div className="wl">{focus?`${t('ccLatest')} #${focus.id.slice(-8).toUpperCase()}`:t('ccLatest')}</div><div className="wt">{focus?<>{focus.items.map(i=>itemName(i)).join(' + ')} · <bdi>{focus.city}</bdi></>:t('ccNoOrders')}</div></div>
     {focus&&<div className="wlead"><span className="av sm">{initials(focus.name)}</span><span><b><bdi>{focus.name}</bdi></b></span><button type="button" className="ibtn sm keep" aria-label={t('ccLatest')} onClick={e=>{e.stopPropagation();setOpen(true);}}>i</button></div>}</div>
    <div className="prog"><span>{t('ccProgress')} {num.format(Math.round(tStep))}%</span><span>{focus?`${num.format(STEP[focus.status])} / ${num.format(4)} · ${t(focus.status)}`:''}</span></div>
    <div className="segs">{[1,2,3,4].map(n=><span key={n}><i style={{width:focus&&STEP[focus.status]>=n?'100%':'0%',transitionDelay:`${(n-1)*250}ms`}}/></span>)}</div></>,{style:{'--d':'230ms'} as React.CSSProperties})}

   {card('msgs',<>
    <div className="hd"><h2 className="ttl">{t('recent')}</h2><button type="button" className="link" onClick={()=>onTab('orders')}>{t('ccViewAll')}</button></div>
    <ul className="list">{feed.length?feed.map(r=><li key={r.id} className={r.fresh?'fresh':''}><span className="av">{r.who.startsWith('★')?'★':initials(r.who)}</span><span className="mt"><b><bdi>{r.who}</bdi></b><span><bdi>{r.text}</bdi></span></span><time>{ago(r.at)}</time></li>):<li className="empty">{failed?t('error'):orders===null?t('loading'):t('ccNoOrders')}</li>}</ul></>,{style:{'--d':'270ms'} as React.CSSProperties})}

   {card('var',<>
    <h2 className="ttl">{t('ccTopVarieties')}</h2><div className="sub">{t('ccShare')}</div>
    <div className="vrow"><div className="donut"><svg viewBox="0 0 184 184" aria-hidden="true">{[78,60,42].map((r,i)=><g key={r}><path d={arc(r)} fill="none" stroke="rgba(246,234,216,.09)" strokeWidth="13" strokeLinecap="round"/>{shares[i]&&<path className="arcv" d={arc(r)} fill="none" stroke={donutColors[i]} strokeWidth="13" strokeLinecap="round" pathLength={100} style={{'--v':Math.min(96,shares[i].n/shareTotal*100)} as React.CSSProperties}/>}</g>)}</svg>
      <div className="dc"><b>{num.format(Math.round(tShareTotal))}</b><small>{t('ccPieceUnit')}</small></div></div>
     <ul className="legend">{shares.length?shares.map((s,i)=><li key={s.item.productId}><span><i style={{background:donutColors[i]}}/>{itemName(s.item)}</span><b>{num.format(Math.round(s.n/shareTotal*100))}%</b></li>):<li className="empty">{t('ccNoOrders')}</li>}</ul></div></>,{style:{'--d':'250ms'} as React.CSSProperties})}

   {card('bo',<>
    <div className="hd"><div><h2 className="ttl">{t('ccPerDay')}</h2><div className="sub">{t('ccLast12')}</div></div><button type="button" className="ibtn" aria-label={t('orders')} onClick={()=>onTab('orders')}><Ico name="bag"/></button></div>
    <div className="chart" onMouseLeave={()=>setBar(null)}>
     <div className="ylab">{[4,3,2,1,0].map(k=><span key={k}>{num.format(barMax*k/4)}</span>)}</div>
     <div className="plot"><div className="bars">{barValues.map((v,i)=><button type="button" key={i} className={'b'+(i===highlight?' on':'')} style={{height:`${Math.max(1.5,v/barMax*100)}%`,'--i':i} as React.CSSProperties} aria-label={`${days12[i].toLocaleDateString(language,{day:'numeric',month:'short'})} · ${num.format(v)} ${t('ccPieceUnit')}`} onMouseEnter={()=>setBar(i)} onFocus={()=>setBar(i)} onClick={()=>setBar(i)}/>)}</div>
      <span className="tip" style={{transform:`translate(${highlight>=9?-82:highlight<=1?-14:-28}%,calc(-1*var(--u)*14 - 100%))`,left:`${(highlight+.5)/12*100}%`,bottom:`${Math.max(1.5,barValues[highlight]/barMax*100)}%`}}>{days12[highlight].toLocaleDateString(language,{day:'numeric',month:'short'})} · {num.format(barValues[highlight])} {t('ccPieceUnit')}</span></div>
     <div/><div className="xlab">{days12.map((d,i)=><span key={i}>{d.toLocaleDateString(language,{day:'numeric'})}</span>)}</div>
    </div></>,{style:{'--d':'290ms'} as React.CSSProperties})}
  </div>
 </div>;
}

function styles(){
 const u=(n:number)=>`calc(var(--u)*${n})`;
 return `
.cc{--u:min(calc(100vw/1440),calc(100vh/900));--card:rgba(31,20,10,.80);--tile:rgba(255,232,200,.045);--line:rgba(255,226,190,.10);--line2:rgba(255,226,190,.16);--text:#f6ead8;--muted:#a8937a;--accent:#f2b25c;--ink:#2b1a06;--ease:cubic-bezier(.22,1,.36,1);position:fixed;inset:0;z-index:2000;background:#1a0f06;color:var(--text);font-family:"Inter",system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;-webkit-font-smoothing:antialiased;overflow:hidden;font-variant-numeric:tabular-nums}
.cc *{box-sizing:border-box;margin:0;padding:0}.cc button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}.cc svg{display:block}.cc ul{list-style:none}
.cc :focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.map{position:fixed;inset:0;overflow:hidden;container-type:size}
.world{position:absolute;left:50%;top:50%;width:max(100cqw,calc(100cqh*1600/900));aspect-ratio:1600/900;transform:translate(-50%,-50%)}
.scene{position:absolute;inset:0}[dir=rtl] .scene{transform:scaleX(-1)}
.plate{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;animation:ccdrift 28s ease-in-out 1s infinite alternate}
@keyframes ccdrift{from{transform:scale(1)}to{transform:scale(1.035) translate(-.4%,-.3%)}}
.field{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.glow{fill:#f2b25c;opacity:0;transition:opacity .6s var(--ease)}.l-orders .glow:not(.ws){opacity:.30}.l-workshop .glow.ws{opacity:.34}
.field-fill{fill:#f2b25c;opacity:0;transition:opacity .6s var(--ease)}.focus .field-fill{opacity:.22}
.field-line{fill:none;stroke:#ffe7bf;stroke-width:3.2;stroke-linejoin:round;opacity:0;transition:opacity .5s var(--ease)}.l-orders .field-line{opacity:.85}
.vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(120% 90% at 60% 45%,transparent 50%,rgba(20,10,3,.5) 100%)}
.layer{position:absolute;inset:0;pointer-events:none;opacity:0;visibility:hidden;transition:opacity .35s var(--ease),visibility 0s .35s}
.l-orders .layer.orders,.l-workshop .layer.workshop{opacity:1;visibility:visible;transition:opacity .35s var(--ease)}
.mk{position:absolute;width:0;height:0;pointer-events:auto}
.mk .dot{position:absolute;left:${u(-7.5)};top:${u(-7.5)};width:${u(15)};height:${u(15)};border-radius:50%;background:#fff;box-shadow:0 0 0 ${u(3)} rgba(31,20,10,.35),0 ${u(2)} ${u(8)} rgba(0,0,0,.35)}
.mk .stem{position:absolute;left:${u(-.6)};bottom:${u(7)};width:${u(1.2)};height:${u(14)};background:rgba(255,236,210,.55)}
.mk .pill{position:absolute;bottom:${u(21)};left:0;transform:translateX(-50%);height:${u(33)};padding:0 ${u(15)} 0 ${u(13)};border-radius:${u(17)};display:flex;align-items:center;gap:${u(8)};white-space:nowrap;background:rgba(31,20,10,.82);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid var(--line);font-size:max(12px,${u(15)});font-weight:500;transition:background .2s,border-color .2s}
[dir=rtl] .mk .pill{transform:translateX(50%);left:auto;right:0}
.mk .pill:hover{background:rgba(45,29,14,.9);border-color:var(--line2)}.mk .pill i{width:${u(8)};height:${u(8)};border-radius:50%;background:#fff}.mk .pill em{font-style:normal;color:var(--muted)}
.mk.ready .pill i,.mk.ready .pill em{background:var(--accent);color:var(--accent)}.mk.ready .pill em{background:none}
.mk.ready .dot{background:var(--accent);box-shadow:0 0 0 ${u(3)} rgba(255,231,191,.9),0 0 ${u(14)} rgba(242,178,92,.7)}.mk.ready .stem{background:rgba(255,231,191,.8)}
.mk.ready .dot::after{content:"";position:absolute;inset:${u(-9)};border-radius:50%;border:1px solid rgba(242,178,92,.55);animation:ccping 2.4s var(--ease) infinite}
@keyframes ccping{from{transform:scale(.4);opacity:.9}to{transform:scale(1.6);opacity:0}}
.mk.ws .pill i{background:#cfe0a6}.mk.ws .dot{background:#e6efcc}
.aiart{position:fixed;left:50%;bottom:${u(8)};transform:translateX(-50%);font-size:11px;color:rgba(246,234,216,.55);letter-spacing:.02em;pointer-events:none;z-index:1}
.card{position:absolute;background:var(--card);border:1px solid var(--line);border-radius:${u(20)};backdrop-filter:blur(18px) saturate(1.15);-webkit-backdrop-filter:blur(18px) saturate(1.15);box-shadow:0 ${u(18)} ${u(40)} rgba(12,6,1,.35);z-index:2}
.ttl{font-size:max(14px,${u(21)});font-weight:500;letter-spacing:-.01em}.sub{font-size:max(11px,${u(13)});color:var(--muted);margin-top:${u(3)}}
.hd{display:flex;align-items:center;justify-content:space-between;gap:${u(10)}}
.ibtn{width:${u(38)};height:${u(38)};min-width:28px;min-height:28px;border-radius:${u(11)};display:grid;place-items:center;background:rgba(255,232,200,.06)!important;border:1px solid var(--line)!important;font-size:max(11px,${u(13)});font-weight:600;transition:background .2s}.ibtn:hover{background:rgba(255,232,200,.12)!important}.ibtn svg{width:${u(17)};height:${u(17)};min-width:14px;min-height:14px}.ibtn.sm{width:${u(34)};height:${u(34)}}
.chip{height:${u(20)};min-height:18px;padding:0 ${u(8)};border-radius:${u(10)};background:var(--accent);color:var(--ink);font-size:max(11px,${u(11.5)});font-weight:600;display:inline-flex;align-items:center;white-space:nowrap}
.link{font-size:max(11px,${u(13)});color:var(--muted)}.link:hover{color:var(--text)}
.av{width:${u(42)};height:${u(42)};min-width:30px;min-height:30px;border-radius:50%;flex:none;display:grid;place-items:center;background:linear-gradient(160deg,#f8c574,#e9a043);color:var(--ink);font-size:max(11px,${u(13)});font-weight:600}.av.sm{width:${u(34)};height:${u(34)}}
.brand{position:absolute;top:${u(20)};inset-inline-start:calc(50% - ${u(303)});display:flex;align-items:center;gap:${u(27)};z-index:4}
.logo{display:flex;align-items:center;gap:${u(10)}}.mark{width:${u(38)};height:${u(38)};min-width:30px;min-height:30px;border-radius:${u(10)};display:grid;place-items:center;background:linear-gradient(160deg,#3a2812,#22170a);box-shadow:inset 0 1px 0 rgba(255,231,191,.25),0 0 0 1px rgba(242,178,92,.35)}
.mark svg{height:${u(26)}!important;width:auto!important}.word{font-size:max(18px,${u(27)});font-weight:500;letter-spacing:.08em;font-family:Georgia,"Times New Roman",serif}
.search{position:relative;width:${u(419)};height:${u(46)};min-height:38px;border-radius:${u(23)};padding:0 ${u(19)};display:flex;align-items:center;gap:${u(10)};background:rgba(31,20,10,.80);border:1px solid var(--line);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
.search>svg{width:${u(19)};height:${u(19)};min-width:15px;color:var(--muted)}.search input{flex:1;min-width:0;background:none;border:0;outline:0;color:var(--text);font:inherit;font-size:max(13px,${u(15)})}.search input::placeholder{color:rgba(246,234,216,.6)}
.hits{position:absolute;top:calc(100% + 8px);inset-inline:0;background:rgba(31,20,10,.94);border:1px solid var(--line2);border-radius:14px;padding:6px;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)}
.hits button{width:100%;text-align:start;padding:9px 12px;border-radius:10px;display:grid;gap:2px}.hits button:hover{background:rgba(255,232,200,.08)}.hits b{font-size:13px;font-weight:500}.hits span{font-size:11.5px;color:var(--muted)}
.user{position:absolute;top:${u(15)};inset-inline-end:${u(23)};display:flex;align-items:center;gap:${u(18)};z-index:7}
.bell{position:relative;width:${u(50)};height:${u(50)};min-width:40px;min-height:40px;border-radius:50%;display:grid;place-items:center;background:rgba(31,20,10,.80)!important;border:1px solid var(--line)!important;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}.bell svg{width:${u(21)};height:${u(21)};min-width:17px}
.bell i{position:absolute;top:${u(13)};inset-inline-end:${u(14)};width:8px;height:8px;border-radius:50%;background:#ff9a3d;box-shadow:0 0 0 2px rgba(31,20,10,.9)}
.prof{position:relative}.pp{height:${u(54)};min-height:44px;border-radius:${u(27)};padding-inline:${u(8)} ${u(30)};display:flex;align-items:center;gap:${u(11)};background:rgba(31,20,10,.80)!important;border:1px solid var(--line)!important;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
.pp .av{width:${u(40)};height:${u(40)}}.pt{display:grid;text-align:start}.pt b{font-size:max(12px,${u(15.5)});font-weight:500}.pt small{font-size:max(11px,${u(13)});opacity:.72}
.pmenu{position:absolute;top:calc(100% + 8px);inset-inline-end:0;min-width:200px;padding:6px;border-radius:14px;background:rgba(31,20,10,.94);border:1px solid var(--line2);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)}
.pmenu button{width:100%;display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;font-size:13px}.pmenu button:hover{background:rgba(255,232,200,.08)}.pmenu svg{width:17px;height:17px}
.rail{position:absolute;top:${u(106)};inset-inline-end:${u(15)};width:${u(63)};min-width:52px;padding:${u(7)};border-radius:${u(31)};background:rgba(31,20,10,.82);border:1px solid var(--line);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);overflow:hidden;z-index:6;transition:width .3s var(--ease)}
.rail:hover,.rail:focus-within{width:${u(290)}}
.rail .row{position:relative;z-index:1;display:flex;align-items:center;gap:${u(14)};width:100%;height:${u(51)};min-height:40px;border-radius:${u(20)};padding-inline-start:${u(13)};white-space:nowrap}
.rail .row svg{width:${u(22)};height:${u(22)};min-width:18px;min-height:18px;flex:none}.rail .row.on{color:var(--ink)}
.rail .lbl{font-size:max(12px,${u(14.5)});opacity:0;transform:translateX(-6px);transition:opacity .2s,transform .2s}[dir=rtl] .rail .lbl{transform:translateX(6px)}
.rail:hover .lbl,.rail:focus-within .lbl{opacity:1;transform:none;transition-delay:.12s}
.rail .badge{position:absolute;inset-inline-start:${u(29)};top:${u(13)};width:7px;height:7px;border-radius:50%;background:#ff9a3d}
.rail .act,.rail .hi{position:absolute;inset-inline:${u(7)};top:${u(7)};height:max(40px,${u(51)});border-radius:${u(20)};transition:transform .3s var(--ease)}
.rail .act{background:var(--accent);transform:translateY(calc(max(40px,${u(51)})*var(--a)))}
.rail .hi{background:rgba(255,232,200,.10);opacity:0;transform:translateY(calc(max(40px,${u(51)})*var(--h)));transition:transform .14s var(--ease),opacity .2s}.rail .hi.on{opacity:1}
.chips{position:absolute;inset-inline-end:${u(77)};top:${u(456)};display:flex;flex-direction:column;gap:${u(11)};align-items:flex-start;z-index:5}
.lchip{height:${u(37)};min-height:32px;padding-inline:${u(14)} ${u(17)};border-radius:${u(19)};display:flex;align-items:center;gap:${u(8)};background:rgba(31,20,10,.84)!important;border:1px solid var(--line)!important;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);font-size:max(12px,${u(15)});font-weight:500}
.lchip svg{width:${u(18)};height:${u(18)};min-width:15px}.lchip.on{background:var(--accent)!important;color:var(--ink)}
.ov{inset-inline-start:${u(27)};top:${u(86)};width:${u(470)};height:${u(352)};padding:${u(12)} ${u(16)}}.ov .hd{padding:0 ${u(7)}}
.grid{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:${u(139)} ${u(132)};gap:${u(11)} ${u(13)};margin-top:${u(6)}}
.tile{position:relative;border-radius:${u(14)};background:var(--tile);border:1px solid rgba(255,226,190,.07);padding:${u(10)} ${u(14)};overflow:hidden}
.tl{font-size:max(11px,${u(13.5)});opacity:.78}.tv{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:${u(1)}}
.tv b{font-size:max(16px,${u(26)});font-weight:500;line-height:1.15}.tv small{font-size:max(11px,${u(15)});font-weight:400;margin-inline-start:${u(4)};opacity:.85}
.spark{position:absolute;inset-inline:${u(14)};bottom:${u(10)};height:${u(58)};width:calc(100% - ${u(28)})}
.clip1,.clip2{animation:ccclip .8s var(--ease) .55s backwards}@keyframes ccclip{from{width:0}}
.maxl{position:absolute;inset-inline:${u(14)};top:${u(80)};border-top:1px dashed rgba(246,234,216,.35)}.maxl span{position:absolute;inset-inline-start:0;top:-9px;height:17px;padding:0 7px;border-radius:9px;background:#f6ead8;color:var(--ink);font-size:max(10px,${u(10.5)});font-weight:600;display:flex;align-items:center}
.lolli{position:absolute;inset-inline:${u(14)};bottom:${u(8)};height:${u(46)};width:calc(100% - ${u(28)});direction:ltr}
.lp{transform-box:fill-box;transform-origin:50% 100%;animation:ccgrow .6s var(--ease) backwards;animation-delay:calc(550ms + var(--i)*40ms)}@keyframes ccgrow{from{transform:scaleY(0)}}
.dash{position:absolute;inset-inline:${u(14)};bottom:${u(12)};height:${u(44)};width:calc(100% - ${u(28)})}
.gauge{position:absolute;inset-inline:${u(14)};bottom:${u(6)};height:${u(86)};width:calc(100% - ${u(28)})}
.gv{position:absolute;left:0;right:0;bottom:${u(14)};text-align:center;font-size:max(15px,${u(25)});font-weight:500}
.flipbox{display:inline-grid;overflow:hidden}.flipbox span{grid-area:1/1}.flipbox .out{animation:ccout .16s ease-in forwards}.flipbox .in{animation:ccin .26s var(--ease) .16s backwards}
@keyframes ccout{to{transform:translateY(-40%);opacity:0}}@keyframes ccin{from{transform:translateY(40%);opacity:0}}
.wo{inset-inline-start:${u(27)};top:${u(450)};width:${u(470)};height:${u(150)};padding:${u(17)} ${u(24)}}
.wtop{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}.wtop>div:first-child{min-width:0}
.wl{font-size:max(11px,${u(13.5)});opacity:.78}.wt{font-size:max(13px,${u(17.5)});font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wlead{display:flex;align-items:center;gap:${u(9)};flex:none}.wlead>span:nth-child(2){display:grid}.wlead small{font-size:max(11px,${u(12.5)});opacity:.7;display:none}.wlead b{font-size:max(12px,${u(13.5)});font-weight:500}.wlead .ibtn{margin-inline-start:${u(8)}}
.prog{display:flex;justify-content:space-between;margin-top:${u(21)};font-size:max(11px,${u(12.5)});opacity:.9}
.segs{display:grid;grid-template-columns:repeat(4,1fr);gap:${u(7)};margin-top:${u(8)}}.segs span{height:${u(27)};min-height:16px;border-radius:${u(6)};background:rgba(255,232,200,.10);overflow:hidden}
.segs i{display:block;height:100%;background:linear-gradient(180deg,#f7c06d,#eba24a);transition:width .26s var(--ease)}
.msgs{inset-inline-start:${u(27)};top:${u(612)};width:${u(470)};height:${u(252)};padding:${u(17)} ${u(24)};overflow:hidden}
.list{margin-top:${u(6)}}.list li{display:flex;align-items:center;gap:${u(12)};height:${u(63)};min-height:52px;border-bottom:1px solid rgba(255,226,190,.08)}.list li:last-child{border-bottom:0}
.list .mt{flex:1;min-width:0;display:grid}.list .mt b{font-size:max(12px,${u(14.5)});font-weight:500}.list .mt span{font-size:max(11px,${u(13)});opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.list time{align-self:flex-start;margin-top:${u(12)};font-size:max(11px,${u(12.5)});color:var(--muted);white-space:nowrap}.list li.empty{color:var(--muted);font-size:13px}
.list li.fresh{animation:ccfresh .45s var(--ease)}@keyframes ccfresh{from{opacity:0;transform:translateY(-100%)}}
.var{inset-inline-start:${u(512)};bottom:${u(36)};width:${u(340)};height:${u(278)};padding:${u(17)} ${u(23)}}
.vrow{display:flex;align-items:center;gap:${u(14)};margin-top:${u(8)}}.donut{position:relative;width:${u(184)};height:${u(184)};flex:none}.donut svg{width:100%;height:100%}
.arcv{stroke-dasharray:var(--v) 100;animation:ccarc .8s var(--ease) .7s backwards}@keyframes ccarc{from{stroke-dasharray:0 100}}
.dc{position:absolute;inset:0;display:grid;place-content:center;text-align:center}.dc b{font-size:max(16px,${u(24)});font-weight:500}.dc small{font-size:max(11px,${u(12.5)});color:var(--muted)}
.legend{display:grid;gap:${u(13)};margin-top:${u(-10)};min-width:0}.legend span{display:flex;align-items:center;gap:7px;font-size:max(11px,${u(13.5)});white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.legend i{width:8px;height:8px;border-radius:50%;flex:none}
.legend b{display:block;font-size:max(14px,${u(21)});font-weight:500}.legend .empty{font-size:12px;color:var(--muted)}
.bo{inset-inline-end:${u(23)};bottom:${u(36)};width:${u(550)};height:${u(278)};padding:${u(17)} ${u(22)}}
.chart{position:absolute;inset-inline:${u(22)};top:${u(82)};bottom:${u(16)};display:grid;grid-template-columns:${u(42)} 1fr;grid-template-rows:1fr ${u(22)};direction:ltr}
.ylab{display:flex;flex-direction:column;justify-content:space-between;font-size:max(11px,${u(11.5)});opacity:.78;padding-bottom:2px}
.plot{position:relative}.bars{position:absolute;inset:0;display:flex;align-items:flex-end;gap:${u(11)};padding:0 ${u(6)}}
.b{flex:1;border-radius:${u(4)} ${u(4)} ${u(2)} ${u(2)};background:linear-gradient(180deg,rgba(214,160,92,.95),rgba(150,100,48,.75))!important;transform-origin:50% 100%;animation:ccgrow .6s var(--ease) backwards;animation-delay:calc(700ms + var(--i)*30ms);position:relative;transition:height .5s var(--ease)}
.b.on{background:linear-gradient(180deg,#ffd089,#f0a545)!important;box-shadow:0 0 ${u(16)} rgba(242,178,92,.35)}.b.on::after{content:"";position:absolute;left:50%;top:0;width:9px;height:9px;border-radius:50%;background:#fff;transform:translate(-50%,-50%);box-shadow:0 0 0 2px rgba(242,178,92,.6)}
.tip{position:absolute;height:${u(28)};min-height:24px;padding:0 ${u(11)};border-radius:${u(14)};display:flex;align-items:center;white-space:nowrap;background:rgba(58,38,18,.95);border:1px solid rgba(242,178,92,.35);font-size:max(11px,${u(13)});font-weight:500;transform:translate(-28%,calc(-1*${u(14)} - 100%));transition:left .25s var(--ease),bottom .25s var(--ease);pointer-events:none;animation:ccfade .3s 1.35s backwards}
@keyframes ccfade{from{opacity:0}}
.xlab{display:flex;gap:${u(11)};padding:0 ${u(6)}}.xlab span{flex:1;text-align:center;font-size:max(11px,${u(12)});opacity:.8;padding-top:4px}
.det{position:absolute;inset-inline-start:${u(100)};top:${u(-300)};width:${u(262)};min-width:230px;padding:${u(9)};border-radius:${u(18)};background:rgba(31,20,10,.86);border:1px solid var(--line2);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);box-shadow:0 ${u(22)} ${u(50)} rgba(10,5,0,.45);z-index:5;opacity:0;visibility:hidden;transform:translateY(${u(8)}) scale(.96);transform-origin:0% 70%;filter:blur(6px);transition:opacity .17s linear,transform .2s var(--ease),filter .17s linear,visibility 0s .2s}
.det.open{opacity:1;visibility:visible;transform:none;filter:none;transition:opacity .17s linear,transform .2s var(--ease),filter .17s linear}
.ph{position:relative;height:${u(128)};min-height:100px;border-radius:${u(11)};background:#3a2812 50% 45%/cover}
.pchip{position:absolute;top:8px;inset-inline-start:8px;display:flex;align-items:center;gap:6px;height:24px;padding:0 10px;border-radius:12px;background:rgba(31,20,10,.72);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);font-size:11px;font-weight:500}.pchip i{width:6px;height:6px;border-radius:50%;background:var(--accent)}
.db{padding:${u(11)} ${u(7)} ${u(4)}}.dt{display:block;font-size:max(13px,${u(15.5)});font-weight:500}.ds{font-size:max(11px,${u(11.5)});color:var(--muted);margin-top:2px}
.dbig{font-size:max(17px,${u(22)});font-weight:500;margin-top:${u(8)}}.dbig small{font-size:11px;color:var(--accent);margin-inline-start:6px;font-weight:400}
.ditems{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:11.5px;opacity:.85;margin-top:3px}
.dstats{display:flex;justify-content:space-between;gap:8px;margin-top:${u(8)};font-size:11px;opacity:.8}.dstats .tel{display:flex;align-items:center;gap:5px;color:var(--accent);text-decoration:none}.dstats svg{width:13px;height:13px}
.go{position:relative;width:100%;height:${u(38)};min-height:34px;margin-top:${u(9)};border-radius:${u(11)};background:var(--accent)!important;color:var(--ink)!important;font-size:max(12px,${u(13.5)})!important;font-weight:600;overflow:hidden;transition:background .2s}
.go span{display:flex;align-items:center;justify-content:center;gap:7px}.go svg{width:16px;height:16px}.go:active{background:#d8963f!important}.go:disabled{opacity:.7;cursor:progress}
.go.done{background:rgba(31,20,10,.6)!important;box-shadow:inset 0 0 0 1px rgba(242,178,92,.6);color:var(--text)!important}.go.done svg{color:var(--accent)}
.derr{font-size:11px;color:#ffb39a;margin-top:6px}
.rv{animation:ccrise .45s var(--ease) backwards;animation-delay:var(--d,0ms)}.rail.rv,.chips.rv{animation-name:ccright}
@keyframes ccrise{from{opacity:0;transform:translateY(${u(14)});filter:blur(6px)}}@keyframes ccright{from{opacity:0;translate:${u(14)} 0;filter:blur(6px)}}
.mk.rv{animation:ccmk .38s var(--ease) backwards;animation-delay:var(--d,0ms)}@keyframes ccmk{from{opacity:0;translate:0 ${u(8)}}}
.intro .plate{animation:ccplate .7s var(--ease) backwards,ccdrift 28s ease-in-out 1s infinite alternate}@keyframes ccplate{from{opacity:0;transform:scale(1.03)}}
.intro .field-line{stroke-dasharray:1 1;animation:ccdraw .9s var(--ease) .65s backwards}@keyframes ccdraw{from{stroke-dashoffset:1;opacity:0}}
@media (max-width:820px),(max-aspect-ratio:4/5){
 .cc{--u:calc(min(100vw,520px)/430);overflow-y:auto;overflow-x:hidden}
 .app{display:flex;flex-direction:column;gap:12px;padding:0 12px 24px;position:relative}
 .map{position:relative;inset:auto;height:min(58svh,520px);margin:0 -12px;border-radius:0 0 22px 22px;flex:none}
 .world{transform:translate(-56%,-50%)}
 [dir=rtl] .world{transform:translate(-44%,-50%)}
 .brand{position:absolute;top:12px;inset-inline-start:12px}.search{display:none}.word{font-size:22px}.mark{width:34px;height:34px}
 .user{position:absolute;top:12px;inset-inline-end:12px}.bell{width:44px;height:44px}.pp{padding:2px;height:auto;min-height:0}.pp .pt{display:none}.pp .av{width:40px;height:40px}
 .rail{position:absolute;top:calc(min(58svh,520px) - 74px);bottom:auto;inset-inline:auto;left:50%;transform:translateX(-50%);display:flex;width:auto!important;padding:5px;border-radius:24px;direction:ltr}
 .rail .row{width:46px;height:46px;min-height:46px;padding:0;justify-content:center;border-radius:18px}.rail .lbl{display:none}
 .rail .act,.rail .hi{top:5px;bottom:5px;height:46px;width:46px;inset-inline:auto;left:5px}.rail .act{transform:translateX(calc(46px*var(--a)))}.rail .hi{transform:translateX(calc(46px*var(--h)))}
 .chips{position:absolute;top:calc(min(58svh,520px) - 124px);inset-inline-start:12px;inset-inline-end:auto;flex-direction:row}
 .mk .pill{height:28px;font-size:12px}.aiart{position:absolute;top:calc(min(58svh,520px) - 17px);bottom:auto;font-size:10px}
 .card{position:relative;inset:auto!important;width:auto!important;height:auto!important}
 .ov{padding:14px;order:1}.grid{grid-template-rows:139px 132px}.wo{order:2}.wtop{flex-wrap:wrap}.var{order:3}.bo{order:4}.msgs{order:5}
 .chart{position:relative;inset:auto;height:210px;margin-top:12px;grid-template-columns:34px 1fr}.bars,.xlab{gap:5px}
 .tile .chip{transform:scale(.92)}
 .det{position:absolute;left:50%;top:auto;bottom:72px;inset-inline-start:auto;width:min(300px,86vw);transform:translate(-50%,8px) scale(.96);z-index:9}
 [dir=rtl] .det{left:50%}
 .det.open{transform:translate(-50%,0)}
}
@media (max-width:480px){.mk.far{display:none}}
@media (prefers-reduced-motion:reduce){.cc *,.cc *::before,.cc *::after{animation:none!important;transition:none!important}}
`;}
