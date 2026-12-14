export type Point={x:number;y:number};
export type PackagingStyle='original'|'traditional'|'modern'|'premium';
export type StampStyle='nablus'|'olive'|'initials';
export type CraftChoices={packagingStyle:PackagingStyle;color:string;pattern:'olive'|'tiles'|'plain';labelStyle:'classic'|'arched'|'band';ribbonStyle:'none'|'linen'|'gold';personalName:string;stampStyle:StampStyle;stampText:string};
export type CraftDetails=CraftChoices&{version:1;gameId:string;varietyId:string;varietyIds?:string[];skillPoints:number;stageTimesMs:number[];achievement:'Master Soap Maker'};
export type Simulation={version:2;id:string;varietyId:string;varietyIds?:string[];started:boolean;stage:number;phase:'choosing'|'active'|'celebrate'|'finished';collected:string[];mixAdded:string[];mixTurns:number;mixArc:number;pourFill:number;pourReady:boolean;smoothed:number[];cuts:number[];stamped:number[];stacked:number[];dryMs:number;inserted:boolean;folds:string[];labelPlaced:boolean;ribbonPlaced:boolean;choices:CraftChoices;completed:boolean[];stageTimesMs:number[];errors:number[];retries:number[];skillPoints:number;saved:boolean;pointsAwarded:number};
export type Drag={kind:'ingredient'|'spoon'|'bowl'|'smoother'|'knife'|'stamp'|'bar'|'fold'|'label'|'ribbon';item?:string;point:Point;previous:Point;startedAt:number;lastAt:number;angle?:number;guide?:number;coverage:number[];travel:number;invalid:boolean};
export type Interaction={run:Simulation;drag:Drag|null;feedback?:'correct'|'wrongIngredient'|'return'|'circle'|'earlyPour'|'overflow'|'cutGuide'|'support'|'fold'|'placeLabel';success?:boolean};
export const SCENE={width:800,height:680,bowl:{x:400,y:410,rx:205,ry:145},basket:{x:180,y:475,w:440,h:165},mold:{x:120,y:410,w:560,h:175},slab:{x:130,y:170,w:540,h:300},pack:{x:400,y:360}};
export const POUR_TARGET={min:.72,max:.86,rate:.19};
export const MIX_TURNS=5;
export const DRY_MS=4500;
export const CUT_LINES=[{a:{x:310,y:170},b:{x:310,y:470}},{a:{x:490,y:170},b:{x:490,y:470}},{a:{x:130,y:320},b:{x:670,y:320}}];
export const BAR_CENTERS=[{x:220,y:245},{x:400,y:245},{x:580,y:245},{x:220,y:395},{x:400,y:395},{x:580,y:395}];
export const TOWER_SLOTS=[{x:255,y:480,support:[]},{x:400,y:480,support:[]},{x:545,y:480,support:[]},{x:327,y:382,support:[0,1]},{x:472,y:382,support:[1,2]},{x:400,y:284,support:[3,4]}];
export const FOLD_HANDLES=[{id:'left',x:175,y:360},{id:'right',x:625,y:360},{id:'top',x:400,y:145},{id:'bottom',x:400,y:575}];
export const VARIETY_COLORS:Record<string,string>={'olive-oil':'#b8bd81',lavender:'#b7a1c4',mint:'#9dbd9c',lemon:'#dfcf83',fig:'#b398a9'};
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
export type VarietySelection=string|string[]|{varietyId:string;varietyIds?:string[]};
export function selectedVarieties(value:VarietySelection):string[]{return typeof value==='string'?[value]:Array.isArray(value)?value:value.varietyIds??[value.varietyId];}
export function recipe(value:VarietySelection){return ['oil','water','base',...selectedVarieties(value).filter(id=>id!=='olive-oil').map(id=>`variety:${id}`)];}
export function catalogIngredients(value:VarietySelection){return [...new Set(['olive-oil',...selectedVarieties(value)])];}
export function collectionItems(value:VarietySelection){const required=recipe(value),extra=['variety:mint','variety:lemon','variety:lavender','variety:fig'].filter(id=>!required.includes(id));return [...required,...extra].slice(0,6);}
export function blendColors(colors:string[]){if(!colors.length)return '#b8bd81';const channels=[0,2,4].map(offset=>Math.round(colors.reduce((sum,color)=>sum+parseInt(color.slice(1+offset,3+offset),16),0)/colors.length));return '#'+channels.map(n=>n.toString(16).padStart(2,'0')).join('');}
export function toggleVariety(ids:string[],id:string){return ids.includes(id)?ids.filter(value=>value!==id):ids.length<3?[...ids,id]:ids;}
export function ingredientPosition(index:number):Point{return {x:[140,400,660][index%3],y:index<3?155:320};}
export function mixingIngredientPosition(index:number,total:number):Point{return {x:100+(index+.5)*600/total,y:135};}
export function freshSimulation(selection:string|string[],color?:string):Simulation{
 const varietyIds=[...new Set(typeof selection==='string'?[selection]:selection)].slice(0,3),varietyId=varietyIds[0]||'olive-oil';
 return {version:2,id:`craft-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,10)}`,varietyId,varietyIds,started:false,stage:0,phase:'choosing',collected:[],mixAdded:[],mixTurns:0,mixArc:0,pourFill:0,pourReady:false,smoothed:[],cuts:[],stamped:[],stacked:[],dryMs:0,inserted:false,folds:[],labelPlaced:false,ribbonPlaced:false,choices:{packagingStyle:'original',color:color||'#49694d',pattern:'olive',labelStyle:'classic',ribbonStyle:'linen',personalName:'',stampStyle:'nablus',stampText:'NA'},completed:Array(7).fill(false),stageTimesMs:Array(7).fill(0),errors:Array(7).fill(0),retries:Array(7).fill(0),skillPoints:0,saved:false,pointsAwarded:0};
}
export function validSimulation(value:unknown,available:string[]):value is Simulation{
 const r=value as Simulation;
 if(!r||r.version!==2||!/^craft-[a-z0-9-]{1,65}$/.test(r.id)||!available.includes(r.varietyId)||!Number.isInteger(r.stage)||r.stage<0||r.stage>6||!['choosing','active','celebrate','finished'].includes(r.phase))return false;
 if(r.varietyIds!==undefined&&(!Array.isArray(r.varietyIds)||r.varietyIds.length>3||new Set(r.varietyIds).size!==r.varietyIds.length||r.varietyIds.some(id=>!available.includes(id))||r.varietyIds.length>0&&r.varietyIds[0]!==r.varietyId||r.varietyIds.length===0&&(r.started||r.phase!=='choosing')))return false;
 if(!r.choices||!['original','traditional','modern','premium'].includes(r.choices.packagingStyle)||!/^#[a-fA-F0-9]{6}$/.test(r.choices.color)||!['olive','tiles','plain'].includes(r.choices.pattern)||!['classic','arched','band'].includes(r.choices.labelStyle)||!['none','linen','gold'].includes(r.choices.ribbonStyle)||!['nablus','olive','initials'].includes(r.choices.stampStyle)||typeof r.choices.personalName!=='string'||r.choices.personalName.length>24||typeof r.choices.stampText!=='string'||r.choices.stampText.length>8)return false;
 if(![r.completed,r.stageTimesMs,r.errors,r.retries].every(a=>Array.isArray(a)&&a.length===7)||!r.stageTimesMs.every(n=>Number.isFinite(n)&&n>=0&&n<=7200000)||!r.errors.every(n=>Number.isInteger(n)&&n>=0)||!r.retries.every(n=>Number.isInteger(n)&&n>=0)||!r.completed.every(n=>typeof n==='boolean'))return false;
 if(![r.mixTurns,r.mixArc,r.pourFill,r.dryMs,r.skillPoints,r.pointsAwarded].every(Number.isFinite)||r.mixTurns<0||r.mixTurns>5||Math.abs(r.mixArc)>Math.PI*2+.01||r.pourFill<0||r.pourFill>1||r.dryMs<0||r.dryMs>DRY_MS||r.skillPoints<0||r.pointsAwarded<0)return false;
 const lists:[unknown,string[]|number[]][]=[[r.collected,recipe(r)],[r.mixAdded,recipe(r)],[r.smoothed,Array.from({length:16},(_,i)=>i)],[r.cuts,[0,1,2]],[r.stamped,[0,1,2,3,4,5]],[r.stacked,[0,1,2,3,4,5]],[r.folds,['left','right','top','bottom']]];
 if(lists.some(([list,allowed])=>!Array.isArray(list)||new Set(list).size!==list.length||list.some(item=>!(allowed as unknown[]).includes(item))))return false;
 if(![r.started,r.pourReady,r.inserted,r.labelPlaced,r.ribbonPlaced,r.saved].every(v=>typeof v==='boolean'))return false;
 if(r.stage>0&&!r.completed.slice(0,r.stage).every(Boolean)||r.phase==='finished'&&(r.stage!==6||!r.completed.every(Boolean)))return false;
 return true;
}
export function stageProgress(r:Simulation){
 switch(r.stage){case 0:return r.collected.length/recipe(r).length;case 1:return r.mixAdded.length/recipe(r).length*.35+Math.min(1,(r.mixTurns+Math.abs(r.mixArc)/(Math.PI*2))/MIX_TURNS)*.65;case 2:return (r.pourReady?.5:Math.min(.5,r.pourFill/POUR_TARGET.min*.5))+r.smoothed.length/16*.5;case 3:return r.cuts.length/3*.4+r.stamped.length/6*.6;case 4:return r.stacked.length/6*.7+r.dryMs/DRY_MS*.3;case 5:return (r.inserted?.2:0)+r.folds.length/4*.4+(r.labelPlaced?.2:0)+(r.choices.ribbonStyle==='none'||r.ribbonPlaced?.2:0);default:return 1;}
}
export function stageComplete(r:Simulation){switch(r.stage){case 0:return r.collected.length===recipe(r).length;case 1:return r.mixAdded.length===recipe(r).length&&r.mixTurns>=MIX_TURNS;case 2:return r.pourReady&&r.smoothed.length>=16;case 3:return r.cuts.length===3&&r.stamped.length===6;case 4:return r.stacked.length===6&&r.dryMs>=DRY_MS;case 5:return r.inserted&&r.folds.length===4&&r.labelPlaced&&(r.choices.ribbonStyle==='none'||r.ribbonPlaced);default:return false;}}
export function retryStage(r:Simulation):Simulation{
 const next={...r,phase:'active' as const,completed:r.completed.map((done,i)=>i===r.stage?false:done),skillPoints:r.completed[r.stage]?Math.max(0,r.skillPoints-100-Math.max(0,50-r.errors[r.stage]*5)):r.skillPoints,retries:r.retries.map((n,i)=>i===r.stage?n+1:n)};
 switch(r.stage){case 0:return {...next,collected:[]};case 1:return {...next,mixAdded:[],mixTurns:0,mixArc:0};case 2:return {...next,pourFill:0,pourReady:false,smoothed:[]};case 3:return {...next,cuts:[],stamped:[]};case 4:return {...next,stacked:[],dryMs:0};case 5:return {...next,inserted:false,folds:[],labelPlaced:false,ribbonPlaced:false};default:return r;}
}
const within=(p:Point,rect:{x:number;y:number;w:number;h:number})=>p.x>=rect.x&&p.x<=rect.x+rect.w&&p.y>=rect.y&&p.y<=rect.y+rect.h;
export function pourPosition(p:Point){return p.x>=250&&p.x<=600&&p.y>=170&&p.y<=310;}
function bowlContains(p:Point){return Math.hypot((p.x-SCENE.bowl.x)/SCENE.bowl.rx,(p.y-SCENE.bowl.y)/SCENE.bowl.ry)<=1.12;}
function makeDrag(kind:Drag['kind'],point:Point,now:number,item?:string):Drag{return {kind,item,point,previous:point,startedAt:now,lastAt:now,coverage:[],travel:0,invalid:false};}
export function beginGesture(r:Simulation,p:Point,now:number):Drag|null{
 if(r.phase!=='active')return null;
 if(r.stage===0){const items=collectionItems(r);const i=items.findIndex((id,i)=>!r.collected.includes(id)&&distance(p,ingredientPosition(i))<80);return i<0?null:makeDrag('ingredient',p,now,items[i]);}
 if(r.stage===1){const required=recipe(r),i=required.findIndex((id,i)=>!r.mixAdded.includes(id)&&distance(p,mixingIngredientPosition(i,required.length))<74);if(i>=0)return makeDrag('ingredient',p,now,required[i]);if(r.mixAdded.length===required.length&&distance(p,{x:585,y:410})<84)return makeDrag('spoon',p,now);}
 if(r.stage===2){if(!r.pourReady&&distance(p,{x:150,y:165})<95)return makeDrag('bowl',p,now);if(r.pourReady&&distance(p,{x:95,y:310})<78)return makeDrag('smoother',p,now);}
 if(r.stage===3){
  if(distance(p,{x:75,y:100})<80)return makeDrag(r.cuts.length===3?'stamp':'knife',p,now);
  if(r.cuts.length<3){const index=CUT_LINES.findIndex((line,i)=>{const vertical=line.a.x===line.b.x;return !r.cuts.includes(i)&&(vertical?Math.abs(p.x-line.a.x)<32&&p.y>=line.a.y-35&&p.y<=line.b.y+35:Math.abs(p.y-line.a.y)<32&&p.x>=line.a.x-35&&p.x<=line.b.x+35);});if(index>=0){const line=CUT_LINES[index],vertical=line.a.x===line.b.x,value=vertical?(p.y-line.a.y)/(line.b.y-line.a.y):(p.x-line.a.x)/(line.b.x-line.a.x);return {...makeDrag('knife',p,now),guide:index,coverage:[Math.min(17,Math.max(0,Math.floor(value*18)))]};}}
  if(r.cuts.length===3&&BAR_CENTERS.some(c=>Math.abs(p.x-c.x)<75&&Math.abs(p.y-c.y)<62))return makeDrag('stamp',p,now);
 }
 if(r.stage===4&&r.stacked.length<6&&distance(p,{x:105,y:565})<90)return makeDrag('bar',p,now);
 if(r.stage===5){if(!r.inserted&&distance(p,{x:110,y:510})<90)return makeDrag('bar',p,now);if(r.inserted&&r.folds.length<4){const handle=FOLD_HANDLES[r.folds.length];if(distance(p,handle)<80)return makeDrag('fold',p,now,handle.id);}if(r.folds.length===4&&!r.labelPlaced&&distance(p,{x:100,y:135})<82)return makeDrag('label',p,now);if(r.labelPlaced&&r.choices.ribbonStyle!=='none'&&!r.ribbonPlaced&&distance(p,{x:695,y:135})<80)return makeDrag('ribbon',p,now);}
 return null;
}
function samples(a:Point,b:Point){const count=Math.max(1,Math.ceil(distance(a,b)/12));return Array.from({length:count+1},(_,i)=>({x:a.x+(b.x-a.x)*i/count,y:a.y+(b.y-a.y)*i/count}));}
export function moveGesture(r:Simulation,drag:Drag,p:Point,now:number):Interaction{
 let next=r,d={...drag,point:p,previous:drag.point,lastAt:now,travel:drag.travel+distance(p,drag.point)};
 if(d.kind==='spoon'){
  const x=(p.x-SCENE.bowl.x)/180,y=(p.y-SCENE.bowl.y)/115,rad=Math.hypot(x,y),angle=Math.atan2(y,x);
  if(rad>=.45&&rad<=1.35&&drag.angle!==undefined){let delta=angle-drag.angle;if(delta>Math.PI)delta-=Math.PI*2;if(delta< -Math.PI)delta+=Math.PI*2;const elapsed=now-drag.lastAt;
   if(Math.abs(delta)<.65&&elapsed>0&&Math.abs(delta)/elapsed<.014){let arc=r.mixArc+delta,turns=r.mixTurns;if(Math.abs(arc)>=Math.PI*2){turns++;arc-=Math.sign(arc)*Math.PI*2;}next={...r,mixArc:arc,mixTurns:Math.min(MIX_TURNS,turns)};}
  }
  d.angle=rad>=.45&&rad<=1.35?angle:undefined;
 }
 if(d.kind==='smoother'&&distance(p,drag.point)>1){const seen=new Set(r.smoothed);for(const point of samples(drag.point,p))if(within(point,{x:140,y:438,w:520,h:110})){const col=Math.min(7,Math.floor((point.x-140)/65)),row=point.y<493?0:1;seen.add(row*8+col);}next={...r,smoothed:[...seen]};}
 if(d.kind==='knife'){
  if(d.guide===undefined){const index=CUT_LINES.findIndex((line,i)=>!r.cuts.includes(i)&&(distance(p,line.a)<44||distance(p,line.b)<44));if(index>=0){d.guide=index;d.travel=0;d.coverage=[distance(p,CUT_LINES[index].a)<distance(p,CUT_LINES[index].b)?0:17];}}
  else{const line=CUT_LINES[d.guide],vertical=line.a.x===line.b.x,offset=vertical?Math.abs(p.x-line.a.x):Math.abs(p.y-line.a.y);d.invalid=offset>46;
   if(!d.invalid){const coverage=new Set(d.coverage);for(const point of drag.invalid?[p]:samples(drag.point,p)){const value=vertical?(point.y-line.a.y)/(line.b.y-line.a.y):(point.x-line.a.x)/(line.b.x-line.a.x);if(value>=-.04&&value<=1.04)coverage.add(Math.min(17,Math.max(0,Math.floor(value*18))));}d.coverage=[...coverage];}
  }
 }
 return {run:next,drag:d};
}
function failure(r:Simulation,feedback:Interaction['feedback']):Interaction{return {run:{...r,errors:r.errors.map((n,i)=>i===r.stage?n+1:n)},drag:null,feedback};}
export function releaseGesture(r:Simulation,d:Drag,now:number):Interaction{
 const p=d.point;
 if(d.kind==='ingredient'&&r.stage===0&&within(p,SCENE.basket)){
  if(!recipe(r).includes(d.item!))return failure(r,'wrongIngredient');
  return {run:{...r,collected:[...new Set([...r.collected,d.item!])]},drag:null,feedback:'correct',success:true};
 }
 if(d.kind==='ingredient'&&r.stage===1&&bowlContains(p))return {run:{...r,mixAdded:[...new Set([...r.mixAdded,d.item!])]},drag:null,feedback:'correct',success:true};
 if(d.kind==='spoon')return {run:r,drag:null,feedback:r.mixTurns>=MIX_TURNS?'correct':'circle'};
 if(d.kind==='bowl'){
  if(r.pourFill>=POUR_TARGET.min&&r.pourFill<=POUR_TARGET.max)return {run:{...r,pourReady:true},drag:null,feedback:'correct',success:true};
  if(r.pourFill>POUR_TARGET.max)return failure({...r,pourFill:0},'overflow');
  return {run:r,drag:null,feedback:'earlyPour'};
 }
 if(d.kind==='smoother')return {run:r,drag:null,feedback:r.smoothed.length===16?'correct':'return',success:r.smoothed.length===16};
 if(d.kind==='knife'&&d.guide!==undefined){const line=CUT_LINES[d.guide],endpoint=Math.min(distance(p,line.a),distance(p,line.b));if(!d.invalid&&d.coverage.length>=17&&d.travel>=distance(line.a,line.b)*.85&&endpoint<50)return {run:{...r,cuts:[...new Set([...r.cuts,d.guide])]},drag:null,feedback:'correct',success:true};return failure(r,'cutGuide');}
 if(d.kind==='stamp'&&r.stage===3&&r.cuts.length===CUT_LINES.length&&r.stamped.length<BAR_CENTERS.length&&BAR_CENTERS.some(c=>Math.abs(p.x-c.x)<75&&Math.abs(p.y-c.y)<62))return {run:{...r,stamped:BAR_CENTERS.map((_,i)=>i)},drag:null,feedback:'correct',success:true};
 if(d.kind==='bar'&&r.stage===4){if(r.stacked.length<TOWER_SLOTS.length&&d.travel<18&&distance(p,{x:105,y:565})<90)return {run:{...r,stacked:TOWER_SLOTS.map((_,i)=>i)},drag:null,feedback:'correct',success:true};const index=TOWER_SLOTS.findIndex(slot=>Math.abs(p.x-slot.x)<65&&Math.abs(p.y-slot.y)<48);if(index>=0&&!r.stacked.includes(index)){if(!TOWER_SLOTS[index].support.every(i=>r.stacked.includes(i)))return failure(r,'support');return {run:{...r,stacked:[...r.stacked,index]},drag:null,feedback:'correct',success:true};}}
 if(r.stage===5&&distance(p,SCENE.pack)<95){
  if(d.kind==='bar')return {run:{...r,inserted:true},drag:null,feedback:'correct',success:true};
  if(d.kind==='fold'&&d.travel>=140)return {run:{...r,folds:[...new Set([...r.folds,d.item!])]},drag:null,feedback:'correct',success:true};
  if(d.kind==='label')return {run:{...r,labelPlaced:true},drag:null,feedback:'correct',success:true};
  if(d.kind==='ribbon')return {run:{...r,ribbonPlaced:true},drag:null,feedback:'correct',success:true};
 }
 return {run:r,drag:null,feedback:d.kind==='knife'?'cutGuide':'return'};
}
export function tickSimulation(r:Simulation,drag:Drag|null,deltaMs:number):Interaction{
 const dt=Math.max(0,Math.min(100,deltaMs));let next={...r,stageTimesMs:r.stageTimesMs.map((n,i)=>i===r.stage?Math.min(7200000,n+dt):n)};
 if(r.stage===2&&drag?.kind==='bowl'&&!r.pourReady&&pourPosition(drag.point)){next.pourFill=Math.min(1,r.pourFill+dt/1000*POUR_TARGET.rate);if(next.pourFill>=.99)return failure({...next,pourFill:0},'overflow');}
 if(r.stage===4&&r.stacked.length===6)next.dryMs=Math.min(DRY_MS,r.dryMs+dt);
 return {run:next,drag};
}
