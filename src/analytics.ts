import type {StudioState} from './catalog';
export type Period = 7 | 30 | null;
export function summarize(state: StudioState, period: Period = 7, now = new Date(), scope:'all'|'factory' = 'all') {
  const end = now.getTime();
  const startDate = new Date(now); startDate.setHours(0,0,0,0);
  if (period) startDate.setDate(startDate.getDate()-period+1);
  const start = period ? startDate.getTime() : -Infinity;
  const within = (created: string) => {const n=Date.parse(created);return Number.isFinite(n)&&n>=start&&n<=end;};
  const periodDesigns=state.designs.filter(d=>within(d.createdAt));
  const archivedDesigns=periodDesigns.filter(d=>!d.craft&&!d.gift),giftDesigns=periodDesigns.filter(d=>d.gift);
  const events = state.events.filter(e=>within(e.createdAt)&&(scope==='all'||e.gameId?.startsWith('craft-')||['qr_scanned','recommendation_clicked','story_viewed'].includes(e.type)));
  const designs = scope==='factory'?periodDesigns.filter(d=>d.craft):periodDesigns;
  const reviews = state.reviews.filter(r=>within(r.createdAt));
  const count = (kind:string)=>scope==='factory'&&kind==='game_started'?new Set(events.filter(e=>e.type===kind).map(e=>e.gameId)).size:events.filter(e=>e.type===kind).length;
  const rank=(values:string[])=>{const counts=new Map<string,number>();values.forEach(value=>counts.set(value,(counts.get(value)||0)+1));return [...counts.entries()].sort((a,b)=>b[1]-a[1]);};
  const allDates=[...events,...designs,...reviews].map(e=>Date.parse(e.createdAt));
  const plotStart = period ? startDate : new Date(allDates.length?Math.min(...allDates):end);
  plotStart.setHours(0,0,0,0);
  const dayCount=Math.max(1,Math.round((new Date(now).setHours(0,0,0,0)-plotStart.getTime())/86400000)+1);
  const binDays=Math.max(1,Math.ceil(dayCount/7));
  const activity=Array.from({length:Math.ceil(dayCount/binDays)},(_,i)=>{
    const from=new Date(plotStart);from.setDate(from.getDate()+i*binDays);
    const until=new Date(from);until.setDate(until.getDate()+binDays);
    const inBin=(created:string)=>Date.parse(created)>=from.getTime()&&Date.parse(created)<until.getTime();
    return {date:from.toISOString(),days:binDays,scans:events.filter(e=>e.type==='qr_scanned'&&inBin(e.createdAt)).length,starts:events.filter(e=>e.type==='game_started'&&inBin(e.createdAt)).length,designs:designs.filter(d=>inBin(d.createdAt)).length};
  });
  return {events,designs,archivedDesigns,giftDesigns,reviews,scans:count('qr_scanned'),starts:count('game_started'),shares:count('design_shared'),recommendations:count('recommendation_clicked'),average:reviews.length?reviews.reduce((sum,r)=>sum+r.rating,0)/reviews.length:null,
    ingredients:rank(designs.flatMap(d=>scope==='factory'&&d.craft?(d.craft.varietyIds??[d.craft.varietyId]):d.ingredients)),shapes:rank(designs.map(d=>d.shape)),wraps:rank(designs.map(d=>scope==='factory'&&d.craft?d.craft.packagingStyle:d.wrap)),stamps:rank(designs.flatMap(d=>d.craft?[d.craft.stampStyle]:[])),colors:rank(designs.map(d=>scope==='factory'&&d.craft?d.craft.color:d.color)),craftPoints:designs.reduce((sum,d)=>sum+(d.craft?.skillPoints||0),0),
    stages:Array.from({length:7},(_,i)=>{const rows=events.filter(e=>i===6?e.type==='game_completed':e.type==='stage_completed'&&e.stage===i);return scope==='factory'?new Set(rows.map(e=>e.gameId)).size:rows.length;}),activity,
    campaigns:state.campaigns.map(c=>({...c,scans:events.filter(e=>e.type==='qr_scanned'&&e.campaign===c.id).length,starts:events.filter(e=>e.type==='game_started'&&e.campaign===c.id).length,designs:designs.filter(d=>d.campaign===c.id).length})),
  };
}
