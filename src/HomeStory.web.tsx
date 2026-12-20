import React,{useEffect,useMemo,useRef} from 'react';
import {Asset} from 'expo-asset';
import {photos,Product} from './catalog';
import {getRefreshedProductImage,productArtworkLabel} from './productImages';
import {productName} from './localizedContent';
import {translateText} from './translations';
import {SkinConcernId,skinConcerns,skinSelection,skincareGuideQuestion} from './skincare';
import type {HomeStoryProps} from './HomeStory';
import land from '../shared/world-land.json';

// Home page (web). Part one is the scroll story: four beats over one pinned scene.
// 1 Olive: the bar floats, the word "Nablus / soap" rises behind it.
// 2 First drop: an oil jug slides in and pours by itself once the section docks.
// 3 Cure: the scene dissolves into the drying towers.
// 4 Collection: the towers blur into a shop panel with four featured bars.
// Part two continues in the same visual language: the five making stages, the
// interactive soap factory with rewards, the skin-care finder and Nablus to the world.
// Only transforms, opacity and filters are animated; all imagery is bundled locally.

const art={
 bar:require('../assets/experience/olive-soap-base.png'),
 pour:require('../assets/experience/olive-atelier-hero.png'),
 collection:require('../assets/products/catalog/herbal-soap-web.jpg'),
 cure:require('../assets/story/heritage-hero.jpg'),
 latin:require('../assets/fonts/rammetto-one-latin.woff2'),
 arabic:require('../assets/fonts/lalezar-arabic.woff2'),
};
const uri=(m:unknown)=>{try{return Asset.fromModule(m as number).uri;}catch{return typeof m==='string'?m:'';}};
const BAR_RATIO=1402/1122;

export const homeStoryAvailable=true;

const clamp=(v:number,a=0,b=1)=>Math.min(b,Math.max(a,v));
const seg=(v:number,a:number,b:number)=>clamp((v-a)/(b-a));
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const inOut=(t:number)=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const out=(t:number)=>1-Math.pow(1-t,3);

const families:Record<string,[string,string]>={mineral:['معادن','MINERAL'],milk:['حليب','MILK'],spice:['توابل','SPICE'],fruit:['فاكهة','FRUIT'],herbal:['أعشاب','HERBAL'],floral:['زهور','FLORAL'],citrus:['حمضيات','CITRUS'],classic:['كلاسيكي','CLASSIC']};

const Draw=({d}:{d:string[]})=><svg viewBox="0 0 400 400" aria-hidden="true">{d.map((p,j)=><path key={j} d={p} pathLength={1} style={{'--j':j} as React.CSSProperties}/>)}</svg>;

const two=(n:number)=>String(n).padStart(2,'0');

// ---- Line art for the five stages (400 x 400) ----
type P=[number,number];
const r1=(n:number)=>Math.round(n*10)/10;
const line=(a:P,b:P)=>`M${r1(a[0])} ${r1(a[1])}L${r1(b[0])} ${r1(b[1])}`;
const mix=(a:P,b:P,t:number):P=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const oval=(cx:number,cy:number,rx:number,ry:number)=>`M${cx-rx} ${cy}a${rx} ${ry} 0 1 0 ${2*rx} 0a${rx} ${ry} 0 1 0 ${-2*rx} 0`;
const leaf=(x:number,y:number,len:number,deg:number,w=.3)=>{
 const a=deg*Math.PI/180,tx=x+len*Math.cos(a),ty=y+len*Math.sin(a),nx=-Math.sin(a)*len*w,ny=Math.cos(a)*len*w,mx=(x+tx)/2,my=(y+ty)/2;
 return [`M${r1(x)} ${r1(y)}Q${r1(mx+nx)} ${r1(my+ny)} ${r1(tx)} ${r1(ty)}Q${r1(mx-nx)} ${r1(my-ny)} ${r1(x)} ${r1(y)}Z`,line([x,y],[x+(tx-x)*.82,y+(ty-y)*.82])];
};
const slab=():string[]=>{
 const A:P=[60,236],B:P=[200,186],C:P=[340,236],D:P=[200,286],grid:string[]=[];
 for(let k=1;k<4;k++){grid.push(line(mix(A,B,k/4),mix(D,C,k/4)),line(mix(A,D,k/4),mix(B,C,k/4)));}
 return ['M60 236L200 186L340 236L200 286Z','M60 236V258L200 308L340 258V236','M200 286V308',...grid,
  'M166 104L200 92L234 104L200 116Z','M166 104V120L200 132L234 120V104','M200 116V132',...leaf(190,106,20,-18,.34),
  'M200 146V172','M186 152V166','M214 152V166','M270 132L326 188','M326 188L344 206'];
};
const tower=():string[]=>{
 const out:string[]=['M44 352V190A156 156 0 0 1 356 190V352','M30 352H370'];
 for(let r=0;r<8;r++){const n=8-r,w=26,h=13,g=8,total=n*w+(n-1)*g,x0=200-total/2,y=339-h-r*17;
  for(let i=0;i<n;i++){const x=x0+i*(w+g);out.push(`M${r1(x)} ${y}h${w}v${h}h${-w}Z`);}}
 return out;
};
const ART:string[][]=[
 ['M52 112C132 128 214 166 336 262',...leaf(92,120,62,-62),...leaf(120,127,58,58),...leaf(160,139,66,-50),...leaf(292,226,54,-20),...leaf(318,246,50,64),
  'M190 152L188 176',oval(188,192,12,16),'M224 170L224 196',oval(224,212,12,16),'M254 188L258 214',oval(259,230,11,15),
  'M300 286C300 286 280 312 280 328a20 20 0 0 0 40 0C320 312 300 286 300 286Z','M262 372C285 364 315 364 338 372'],
 ['M70 200C74 290 138 326 200 326C262 326 326 290 330 200',oval(200,200,130,24),'M92 206C120 220 280 220 308 206','M150 205C172 195 226 213 252 203',
  'M268 60L220 212','M278 64L230 216','M220 212C210 232 220 250 232 247C244 244 242 228 230 216',
  'M138 168C124 148 152 134 138 110','M182 162C168 140 196 126 182 98','M246 166C234 148 258 136 248 116',
  'M112 300L98 346','M288 300L302 346','M76 346H324',
  'M172 346C164 332 180 324 178 310C190 322 198 332 188 346','M214 346C206 334 222 326 220 314C232 324 238 336 230 346'],
 slab(),
 tower(),
 ['M96 200H276V286H96Z','M96 200L140 168H320L276 200','M276 286L320 254V168','M162 200V286','M210 200V286','M162 200L206 168','M210 200L254 168',
  ...leaf(172,262,30,-58,.34),'M96 238C150 250 230 232 276 242','M276 242C300 238 314 230 320 216',
  'M296 258L312 300','M300 300l30 -6l6 30l-30 6Z',oval(318,306,3,3),'M60 320H360'],
];

const STAGES:{ar:[string,string];en:[string,string]}[]=[
 {ar:['الزيت','كل شيء يبدأ من شجرة الزيتون. زيت الزيتون هو أساس الصابون النابلسي ومكوّنه الأول.'],en:['Olive oil','It begins with the olive tree. Olive oil is the heart of Nabulsi soap and its first ingredient.']},
 {ar:['الطبخ','يُطبخ الزيت مع الماء والقلوي في قدور واسعة، ويُحرَّك على مهل حتى يتماسك المزيج.'],en:['Cooking','The oil is cooked with water and an alkali in wide vats, stirred slowly until the mixture comes together.']},
 {ar:['الفرد والتقطيع','يُفرد الصابون على الأرض ليبرد ويتماسك، ثم يُقطّع إلى قطع متساوية وتُختم كل قطعة.'],en:['Spreading & cutting','The soap is spread across the floor to set, then cut into even bars, and each bar is stamped.']},
 {ar:['التنشير','تُرصّ القطع في أبراج مخروطية مفتوحة، لتجفّ ببطء في الهواء وتزداد صلابة.'],en:['Curing','The bars are stacked into open, conical towers to dry slowly in the air and harden.']},
 {ar:['التغليف','بعد التجفيف تُغلّف كل قطعة، لتحمل حكاية نابلس إلى بيتك.'],en:['Wrapping','Once cured, each bar is wrapped, ready to carry the story of Nablus home.']},
];
const GAME=[['المكونات','Ingredients'],['الخلط','Mixing'],['الصب والتسوية','Pouring & leveling'],['التقطيع والختم','Cutting & stamping'],['التجفيف','Drying'],['التغليف','Wrapping'],['النتيجة','Your creation']];

const ICO={plus:'M12 5v14M5 12h14',check:'M20 6L9 17l-5-5',x:'M18 6L6 18M6 6l12 12',ext:'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3',
 info:'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M12 16v-4M12 8h.01',sliders:'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6'};
const SKIN_ICONS:Record<string,string>={
 acne:'M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42',
 aging:'M9.59 4.59A2 2 0 1 1 11 8H2M12.59 19.41A2 2 0 1 0 14 16H2M17.73 7.73A2.5 2.5 0 1 1 19.5 12H2',
 blackheads:'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M14.31 8l5.74 9.94M9.69 8h11.48M7.38 12l5.74-9.94M9.69 16L3.95 6.06M14.31 16H2.83M16.62 12l-5.74 9.94',
 'dry-skin':'M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z'};
const Ico=({d,className}:{d:string;className?:string})=><svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg>;

const Arrow=({d='M5 12h14M13 6l6 6-6 6'})=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg>;

export default function HomeStory({state,language,preview,skin,onSkinConcern,onAskGuide,onWorkshop,onStory,onCollection,onProduct,onGiftDesign,onRewards,onGlobalReach,onFactory}:HomeStoryProps){
 const products=state.products;
 const ar=language==='ar',rtl=ar;
 const tr=(a:string,e:string)=>ar?a:language==='en'?e:translateText(e,language);
 const root=useRef<HTMLDivElement>(null);
 const jump=useRef<(to:'pour'|'shop')=>void>(()=>{});
 const featured=useMemo(()=>{
  const active=products.filter(p=>p.active);
  return [...active.filter(p=>p.featured),...active.filter(p=>!p.featured)].slice(0,4);
 },[products]);
 const {concern,products:recommended,unavailable}=skinSelection(skin,products);
 // Arrow keys move between the four concern tabs, as in SoapFinder.
 const skinKeys=(e:React.KeyboardEvent<HTMLDivElement>)=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  const tabs=Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')),i=tabs.indexOf(document.activeElement as HTMLButtonElement);
  if(i<0)return;e.preventDefault();
  const step=(e.key==='ArrowRight'?1:-1)*(rtl?-1:1),next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+step+tabs.length)%tabs.length;
  onSkinConcern(skinConcerns[next].id as SkinConcernId);tabs[next].focus();
 };
 const css=useMemo(()=>styles(uri(art.latin),uri(art.arabic)),[]);
 const src=useMemo(()=>({bar:uri(art.bar),pour:uri(art.pour),cure:uri(art.cure),collection:uri(art.collection)}),[]);
 const image=(p:Product)=>{const shared=getRefreshedProductImage(p);return shared?(p.imageUrl||uri(shared.source)):p.imageUrl||(photos[p.id]?uri(photos[p.id]):'');};
 const stage=(i:number)=>ar?STAGES[i].ar:STAGES[i].en.map(t=>tr('',t)) as [string,string];
 const arrow=rtl?'M19 12H5M11 6l-6 6 6 6':'M5 12h14M13 6l6 6-6 6';

 // Factory copy follows the visitor's latest saved design, with the same strings the previous Discover section used.
 const latest=state.designs[0],craft=latest?.craft,hasGift=!!latest?.gift;
 const wkTitle=craft?tr('صنعتها بإيديك. وخلّيت فيها حكايتك.','Made by you. A story worth keeping.'):hasGift?tr('هديتك تحمل لمستك. والحكاية بعدها بتكمل.','Your gift, your signature. There is more to make.'):tr('من اختيارك، إلى صابونة بتحكي عنك.','From your first choice to your own signature bar.');
 const wkBody=craft?tr('هذه صابونتك المحفوظة بختمها وتغليفها الذي اخترته. شاهدها في مجموعتك، شاركها، أو اصنع توليفة جديدة.','Your saved soap, with the stamp and packaging you chose. Open your collection to revisit or share it, or make a fresh combination.'):hasGift?tr('هديتك محفوظة في مجموعتك. جرّب الآن المصبنة التفاعلية واصنع صابونتك من أول مكوّن إلى آخر لمسة.','Your gift is saved in your collection. Try the interactive soap factory and make a bar from its first ingredient to its finishing touch.'):tr('اختَر نوعاً واحداً، أو امزج نوعين أو ثلاثة. عِش مراحل الصنع السبع، اختم القطع بضغطة واحدة، ثم اختر تغليفك واحفظ صابونتك.','Choose one variety, or combine two or three. Explore seven making stages, stamp the bars with one press, then choose your packaging and save your soap.');
 const cost=state.settings.rewardCost,target=cost>0?cost:0,progress=target?clamp(state.points/target):0,remaining=Math.max(0,target-state.points);
 const rewardNote=!state.settings.rewardsEnabled?tr('المكافآت متوقفة حالياً. رصيدك المحفوظ ظاهر هنا.','Rewards are currently paused. Your saved balance is shown here.'):state.redeemed?tr('تم استبدال مكافأتك. تفاصيلها محفوظة في مجموعتك.','Your reward has been redeemed. Its details are saved in your collection.'):remaining===0?tr('رصيدك يكفي لمكافأة العرض التجريبي.','You have enough points for the prototype reward.'):ar?`باقي ${remaining} نقطة للمكافأة.`:tr('',`${remaining} more points to your reward.`);

 useEffect(()=>{
  const el=root.current;if(!el)return;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let sc:HTMLElement|null=el.parentElement;
  while(sc&&sc!==document.body){const o=getComputedStyle(sc).overflowY;if(o==='auto'||o==='scroll')break;sc=sc.parentElement;}
  const isDoc=!sc||sc===document.body;
  const scroller=(isDoc?document.scrollingElement:sc) as HTMLElement;
  const $=<T extends HTMLElement>(s:string)=>el.querySelector(s) as T;
  const story=$('.nsx-story');
  const scene=$('.nsx-scene'),word=$('.nsx-word'),w1=$('.nsx-word .w1'),w2=$('.nsx-word .w2'),pour=$('.nsx-pour'),cure=$('.nsx-cure'),cureImg=$('.nsx-cure img');
  const f3=$('.nsx-f3'),sipwrap=$('.nsx-sipwrap'),shop=$('.nsx-shop'),shopBar=$('.nsx-shopbar');
  const fading=Array.from(el.querySelectorAll<HTMLElement>('.nsx-f1>*,.nsx-f2>*,.nsx-f3>*')),heroText=new Set<Element>(Array.from(el.querySelectorAll('.nsx-f1>*')));
  if(reduced)el.classList.add('nsx-reduced');
  let W=0,H=0,E=0,S=0,mob=false,bw=0,bh=0,y=0,tPour=0,shopIn=false,idle=true,entered=false,enteredAt=0,last=performance.now(),raf=0,visible=true;

  const layout=()=>{
   W=isDoc?window.innerWidth:scroller.clientWidth;H=isDoc?window.innerHeight:scroller.clientHeight;
   if(!W||!H)return;
   mob=W<=820||W/H<1;E=H*.45;S=H*.55;
   el.style.width=W+'px';el.style.left='0px';
   const sx=isDoc?0:scroller.getBoundingClientRect().left;
   el.style.left=(sx-el.getBoundingClientRect().left)+'px';
   const set=(k:string,v:number)=>el.style.setProperty(k,v+'px');
   set('--W',W);set('--H',H);set('--u',Math.max(W/1440,H/900));set('--n',Math.min(W/1440,H/900));set('--m',Math.min(W/390,H/844));
   set('--k',W<=600?W*.4/118:Math.min((W-64)/4,190)/118);
   if(!mob){bh=Math.min(H*.84,W*.46*BAR_RATIO);bw=bh/BAR_RATIO;Object.assign(scene.style,{left:(W-bw)/2+'px',top:(H-bh)/2+H*.035+'px'});}
   else{bh=Math.min(H*.6,W*1.12*BAR_RATIO);bw=bh/BAR_RATIO;Object.assign(scene.style,{left:(W-bw)/2+'px',top:H-bh-H*.07+'px'});}
   scene.style.width=bw+'px';scene.style.height=bh+'px';
   const font=Math.min(Math.max(W*.155,bw*.4),H*.32);
   w1.style.fontSize=font+'px';w2.style.fontSize=font*.8+'px';
  };

  const enter=(now:number)=>{
   entered=true;enteredAt=now;
   el.querySelectorAll<HTMLElement>('.nsx-f1 .rv').forEach((n,i)=>{n.style.transitionDelay=(.15+i*.08)+'s';});
   requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('nsx-go')));
  };

  const tick=(now:number)=>{
   raf=0;if(!visible||document.hidden)return;
   raf=requestAnimationFrame(tick);
   const dt=Math.min(.1,(now-last)/1000);last=now;
   if(!H)layout();
   const er=story.getBoundingClientRect(),top=isDoc?0:scroller.getBoundingClientRect().top;
   y=top-er.top;
   if(!entered&&!document.querySelector('[data-testid="cinematic-intro"]')&&er.top<top+H&&er.bottom>top)enter(now);

   const p1=clamp(y/E);
   const arrive=clamp(1-(H+E-y)/H);
   const s3Top=2*H+E-y,q=clamp(1-s3Top/H),p3=clamp(-s3Top/S);
   tPour=reduced?(arrive>.5?1:0):arrive>.985?Math.min(1,tPour+dt/2.4):Math.max(0,tPour-dt/.9);

   const nowIdle=p1<.004;
   if(nowIdle!==idle){idle=nowIdle;el.classList.toggle('nsx-idle',idle);}

   // Beat 1-3: the pinned scene.
   const ep=inOut(p1),ea=inOut(arrive),eq=inOut(q);
   const shift=mob?0:ea*W*.085*(rtl?-1:1);
   const scale=(1-ep*.05)*(1+ea*.04)*(1+eq*.45);
   scene.style.transform=`translate3d(${shift}px,${-ep*H*.03-eq*H*.22}px,0) scale(${scale})`;
   scene.style.opacity=String(1-seg(q,.35,.85));
   scene.style.filter=q>.2?`blur(${seg(q,.2,.85)*8}px)`:'';
   const ew=out(seg(p1,.3,1));
   word.style.transform=`translate(-50%,${(1-ew)*H*.55-Math.max(0,y-E)/scale}px)`;
   word.style.opacity=String(seg(p1,.3,.62));
   const reach=lerp(21,41,tPour);
   const mask=`linear-gradient(to bottom,#000 ${reach-4}%,transparent ${reach}%)`;
   pour.style.opacity=String(seg(arrive,.15,.7));
   pour.style.transform=`translateX(${(1-ea)*bw*.3}px)`;
   pour.style.maskImage=mask;pour.style.setProperty('-webkit-mask-image',mask);

   // Beat 3 to 4: cure photograph, then the dissolve into the shop.
   const dz=inOut(seg(p3,.12,.78));
   cure.style.opacity=String(seg(q,.15,.75)*(1-dz*.999));
   cure.style.filter=dz>0?`blur(${dz*9}px)`:'';
   cureImg.style.transform=`scale(${1.14-.14*out(q)})`;
   f3.style.marginTop=-seg(p3,0,.6)*H*.3+'px';
   sipwrap.style.opacity=String(1-dz*.999);
   sipwrap.style.filter=dz>0?`blur(${dz*9}px)`:'';
   shop.style.opacity=String(dz);
   shopBar.style.filter=dz<1?`blur(${(1-dz)*10}px)`:'';
   shopBar.style.transform=`translateX(-50%) scale(${1+(1-dz)*.04})`;
   if(p3>.55&&!shopIn){shopIn=true;shop.classList.add('in','live');shop.inert=false;}
   else if(p3<.35&&shopIn){shopIn=false;shop.classList.remove('in','live');shop.inert=true;}

   // Headlines blur away as they reach the top edge instead of sliding off it.
   if(entered&&now-enteredAt>2300){
    const a=mob?-24:-H*.02,b=mob?10:H*.12;
    for(const n of fading){
     const o=Math.min(seg(n.getBoundingClientRect().top-top,a,b),heroText.has(n)?1-seg(p1,.12,.45):1);
     if(o>=1){if(n.style.opacity){n.style.opacity='';n.style.filter='';n.style.visibility='';}}
     else{n.style.opacity=String(o);n.style.filter=`blur(${(1-o)*9}px)`;n.style.visibility=o<.02?'hidden':'';}
    }
   }
  };
  const start=()=>{if(!raf&&visible&&!document.hidden){last=performance.now();raf=requestAnimationFrame(tick);}};

  jump.current=to=>{
   layout();
   const er=story.getBoundingClientRect(),top=isDoc?0:scroller.getBoundingClientRect().top;
   const offset=to==='pour'?H+E:2*H+E+S*.8;
   scroller.scrollTo({top:scroller.scrollTop+er.top-top+offset,behavior:reduced?'auto':'smooth'});
  };

  shop.inert=true;layout();start();
  const failsafe=window.setTimeout(()=>{if(!entered&&!document.querySelector('[data-testid="cinematic-intro"]'))enter(performance.now());},2500);
  const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;start();},{root:isDoc?null:scroller});io.observe(story);
  const reveal=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');reveal.unobserve(e.target);}}),{root:isDoc?null:scroller,threshold:.15});
  el.querySelectorAll('[data-reveal]').forEach(n=>reveal.observe(n));
  const ro=new ResizeObserver(()=>{layout();start();});ro.observe(scroller);
  const onScroll=()=>start();
  (isDoc?window:scroller).addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',layout);document.addEventListener('visibilitychange',start);
  return()=>{
   cancelAnimationFrame(raf);window.clearTimeout(failsafe);io.disconnect();reveal.disconnect();ro.disconnect();
   (isDoc?window:scroller).removeEventListener('scroll',onScroll);
   window.removeEventListener('resize',layout);document.removeEventListener('visibilitychange',start);
  };
 },[rtl]);

 const kick=(text:string)=><p className="kick"><i/>{text}</p>;
 const crumb=(page:string)=><div className="crumb">{tr('الرئيسية','Home')}<i/><span>{page}</span></div>;
 const big=(text:string)=><span className="big">{text}</span>;
 const circle=(label:string,to:'pour'|'shop')=><button type="button" className="circ" aria-label={label} onClick={()=>jump.current(to)}><span className="flip"><Arrow/></span></button>;

 return <div ref={root} className="nsx nsx-idle" dir={rtl?'rtl':'ltr'} lang={language} data-testid="home-story">
  <style>{css}</style>

  <div className="nsx-story">
  <div className="nsx-film" aria-hidden="true">
   <div className="nsx-wall"/>
   <div className="nsx-scene">
    <div className="nsx-word">
     <div className="w1">{ar?<><em>نا</em><span>بلس</span></>:<><em>N</em><span>ablus</span></>}</div>
     <div className="w2">{ar?'صابون':'soap'}</div>
    </div>
    <div className="nsx-float"><img className="nsx-bar" src={src.bar} alt=""/><img className="nsx-pour" src={src.pour} alt=""/></div>
   </div>
   <div className="nsx-cure"><img src={src.cure} alt=""/><i/></div>
  </div>

  <section className="nsx-sec nsx-s1" id="nsx-olive">
   <div className="nsx-box"><div className="nsx-frame nsx-f1">
    <div className="rv">{crumb(tr('الزيت','Olive'))}</div>
    <h1 className="rv k1" aria-label={tr('صابون نابلس بزيت الزيتون','Nablus olive oil soap')}>{big(ar?'زيت':'PURE')}</h1>
    <div className="rv k2" aria-hidden="true">{big(ar?'زيتون':'OLIVE')}</div>
    <p className="rv copy">{ar?<>زيت الزيتون وحرفة عريقة.<br/>صابون نابلس يُصنع على مهل،<br/>وبنَفَسٍ طويل.</>:language==='en'?<>Olive oil and an old craft.<br/>The soap of Nablus,<br/>made with patience and<br/>a slower kind of time.</>:tr('','Olive oil and an old craft. The soap of Nablus, made with patience and a slower kind of time.')}</p>
    <div className="rv cta"><button type="button" className="pill" onClick={onWorkshop}>{tr('اصنع صابونتك','Create your own soap')}</button>{circle(tr('تابع الحكاية','Continue the story'),'pour')}</div>
    <div className="rv slide" aria-hidden="true"><span className="flip"><Arrow d="M4 12h16M14 6l6 6-6 6"/></span><b/></div>
   </div></div>
  </section>

  <section className="nsx-sec nsx-s2" id="nsx-pour">
   <div className="nsx-box"><div className="nsx-frame nsx-f2">
    {crumb(tr('أوّل قطرة','First drop'))}
    <div className="k2" aria-hidden="true">{big(ar?'قطرة':'Drop')}</div>
    <h2 className="k1" aria-label={tr('أوّل قطرة','The first drop')}>{big(ar?'أوّل':'FIRST')}</h2>
    <svg className="arrow flip" viewBox="0 0 150 40" aria-hidden="true"><path d="M2 28 C40 25 90 22 135 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><path d="M118 6 L138 18 L121 31 Z" fill="currentColor"/></svg>
    <p className="copy">{ar?<>كل شيء يبدأ بزيت الزيتون.<br/>قطرة واحدة، ثم حكاية<br/>نابلس كلها.</>:language==='en'?<>It all starts with olive oil.<br/>One drop, then the whole<br/>story of Nablus.</>:tr('','It all starts with olive oil. One drop, then the whole story of Nablus.')}</p>
    <div className="cta"><button type="button" className="pill" onClick={onStory}>{tr('اقرأ حكايتنا','Read our story')}</button>{circle(tr('إلى المجموعة','To the collection'),'shop')}</div>
   </div></div>
  </section>

  <section className="nsx-sec nsx-s3" id="nsx-cure">
   <div className="nsx-stage">
    <div className="nsx-sipwrap"><div className="nsx-frame nsx-f3">
     {crumb(tr('التنشير','Curing'))}
     <h2 className="k1">{big(ar?'تنشير':'CURE')}</h2>
     <div className="k2" aria-hidden="true">{big(ar?'تنشير':'CURE')}</div>
     <p className="note">{tr('صورة فنية توضيحية، مولّدة بالذكاء الاصطناعي','Illustrative artwork, AI-generated')}</p>
    </div></div>

    <div className="nsx-shop" data-testid="home-story-shop">
     <div className="nsx-shopwall"/>
     <div className="nsx-frame nsx-f4">
      <div className="bz" style={{'--d':'0s'} as React.CSSProperties}>{crumb(tr('المجموعة','Collection'))}</div>
      <h2 className="head">
       <span className="wd bz" style={{'--d':'0s'} as React.CSSProperties}>{big(ar?'اختر':'FIND')}</span><br/>
       {ar?<span className="wd bz" style={{'--d':'.08s'} as React.CSSProperties}>{big('صابونتك')}</span>:<><span className="wd bz" style={{'--d':'.08s'} as React.CSSProperties}>{big('YOUR')}</span> <span className="wd bz" style={{'--d':'.16s'} as React.CSSProperties}>{big('BAR')}</span></>}
      </h2>
      <svg className="swoosh" viewBox="0 0 560 230" aria-hidden="true">
       <path className="ln" pathLength={1} d="M330 36 C400 0 470 20 440 58 C400 104 300 92 250 128 C200 164 120 170 70 192" fill="none" stroke="currentColor" strokeWidth="1.3"/>
       <path className="st" style={{'--d':'.55s'} as React.CSSProperties} d="M378 30 l3 -9 l3 9 l9 3 l-9 3 l-3 9 l-3 -9 l-9 -3z" fill="currentColor"/>
       <path className="st" style={{'--d':'.75s'} as React.CSSProperties} d="M72 182 l3 -10 l3 10 l10 3 l-10 3 l-3 10 l-3 -10 l-10 -3z" fill="currentColor"/>
       <path className="st" style={{'--d':'.6s'} as React.CSSProperties} d="M532 88 l5 -22 l5 22 l20 5 l-20 5 l-5 22 l-5 -22 l-20 -5z" fill="currentColor"/>
      </svg>
      <button type="button" className="pill shopnow bz" style={{'--d':'.12s'} as React.CSSProperties} onClick={onCollection}>{tr('شاهد المجموعة','View the collection')}</button>
      <div className="nsx-shopbar"><img src={src.bar} alt=""/></div>
      <div className="cards">{featured.map((p,i)=>{const photo=image(p),fam=families[p.family];return <article key={p.id} data-testid={`discover-soap-card-${p.id}`} className={`card bz c${i+1}`} style={{'--d':i===0||i===3?'.08s':'.16s'} as React.CSSProperties} onClick={()=>onProduct(p)}>
       <h4>{fam?tr(fam[0],fam[1]):p.family.toUpperCase()}</h4>
       <div className="tin">{photo?<img src={photo} alt={productName(p,language)} loading="lazy" style={getRefreshedProductImage(p)?{objectFit:'contain'}:undefined}/>:<i style={{background:p.color}}/>}</div>
       <h5>{productName(p,language)}</h5>
       <p>{tr('من مجموعة نابلس','From the Nablus collection')}</p>
       <button type="button" className="btn" onClick={e=>{e.stopPropagation();onProduct(p);}}>{tr('التفاصيل','View details')}</button>
      </article>;})}</div>
     </div>
    </div>
   </div>
  </section>
  </div>

  {/* 5 How it is made: the five traditional stages */}
  <section className="nsh hm" aria-labelledby="nsh-craft">
   <div className="nsh-in">
    <header className="hm-head">
     <div data-reveal>
      {kick(tr('الحرفة · خمس مراحل','The craft · Five stages'))}
      <h2 id="nsh-craft" className="disp">{big(ar?'على':'MADE')}<br/><span className="y">{big(ar?'مهل':'SLOWLY')}</span></h2>
     </div>
     <div className="side" data-reveal style={{'--i':1} as React.CSSProperties}>
      <p className="lede">{tr('خمس مراحل تقليدية تمرّ بها كل صابونة نابلسية، من زيت الزيتون حتى تصل إلى يدك.','Five traditional stages every Nabulsi bar passes through, from the olive oil to your hands.')}</p>
      <div className="acts"><button type="button" className="pill" onClick={onStory}>{tr('اقرأ حكايتنا','Read our story')}<Arrow d={arrow}/></button></div>
     </div>
    </header>
    <ol className="hm-steps">{STAGES.map((_,i)=>{const [title,body]=stage(i);return <li key={i} data-reveal style={{'--i':i} as React.CSSProperties}>
     <div className="hm-tile"><Draw d={ART[i]}/></div>
     <div className="hm-meta"><b>{two(i+1)}</b><h3>{title}</h3></div>
     <p>{body}</p>
    </li>;})}</ol>
   </div>
  </section>

  {/* 6 The interactive soap factory and rewards */}
  <section className="nsh wk" aria-labelledby="nsh-factory">
   <div className="nsh-in wk-panel" data-reveal>
    <div className="wk-copy">
     {kick(tr('المصبنة التفاعلية','The soap factory'))}
     <h2 id="nsh-factory" className="disp">{big(ar?'اصنع':'MAKE')}<br/><span className="y">{big(ar?'صابونتك':'YOUR BAR')}</span></h2>
     <h3>{wkTitle}</h3>
     <p className="lede">{wkBody}</p>
     <div className="acts">
      <button type="button" className="pill" onClick={onWorkshop}>{craft?tr('اصنع صابونة جديدة','Make another soap'):tr('جرّب المصبنة','Try the soap factory')}<Arrow d={arrow}/></button>
      {state.settings.assistantEnabled&&<button type="button" className="ghost" onClick={onGiftDesign}>{tr('صمّم هدية بالوصف','Design a gift from words')}</button>}
     </div>
     <ol className="wk-steps" aria-label={tr('مراحل المصبنة','Factory stages')}>{GAME.map(([a,e],i)=><li key={e}><b>{two(i+1)}</b>{tr(a,e)}</li>)}</ol>
    </div>
    <aside className="wk-card">
     <p className="wk-label">{craft?tr('آخر صابونة صنعتها','Your latest soap'):hasGift?tr('آخر هدية صمّمتها','Your latest gift'):tr('لمحة من المصبنة الجديدة','A glimpse of the new factory')}</p>
     <div className="wk-preview">{preview}</div>
     <div className="wk-stats">
      <div><b>{two(state.designs.length)}</b><span>{tr('تصاميمك','Your designs')}</span></div>
      <div><b>{state.points}</b><span>{tr('نقاطك','Your points')}</span></div>
     </div>
     {target>0&&<div className="wk-progress" role="progressbar" aria-valuemin={0} aria-valuemax={target} aria-valuenow={Math.min(state.points,target)} aria-label={tr('التقدم نحو المكافأة','Reward progress')}><i style={{transform:`scaleX(${progress})`}}/></div>}
     <p className="wk-note">{rewardNote}</p>
     <button type="button" className="ghost" onClick={onRewards}>{tr('شاهد مكافآتي ومجموعتي','View my rewards & collection')}<Arrow d={arrow}/></button>
    </aside>
   </div>
  </section>

  {/* 7 Skin-care finder: company suggestions by concern (same data and wording as SoapFinder) */}
  <section className="nsh sk" aria-labelledby="nsh-skin" data-testid="soap-finder">
   <div className="nsh-in">
    <header className="hm-head">
     <div data-reveal>
      {kick(tr('اختيارك يبدأ من هنا','A little guidance. Your own choice.'))}
      <h2 id="nsh-skin" className="disp" data-testid="soap-finder-title" aria-label={tr('اكتشف ما يناسب بشرتك','Find your perfect soap')}><span aria-hidden="true">{big(ar?'ما يناسب':'FIND YOUR')}<br/><span className="y">{big(ar?'بشرتك':'MATCH')}</span></span></h2>
     </div>
     <div className="side" data-reveal style={{'--i':1} as React.CSSProperties}>
      <p className="lede">{tr('اختر ما يهمّك، واكتشف الأصناف التي تضعها شركة نابلس ضمن هذا القسم في موقعها الرسمي.','Choose a concern to explore the varieties listed in that category on the official Nablus Soap website.')}</p>
     </div>
    </header>

    <div className="sk-tabs" role="tablist" aria-label={tr('اختر ما يهم بشرتك','Choose a skin concern')} data-testid="skin-concerns" onKeyDown={skinKeys}>
     {skinConcerns.map((c,i)=>{const on=skin===c.id;return <button key={c.id} type="button" role="tab" data-reveal style={{'--i':i} as React.CSSProperties} className={'sk-tab'+(on?' on':'')} data-testid={`skin-concern-${c.id}`} aria-selected={on} aria-controls={`skin-results-${c.id}`} tabIndex={on||!skin&&i===0?0:-1} onClick={()=>onSkinConcern(c.id as SkinConcernId)}>
      <span className="sk-top"><Ico d={SKIN_ICONS[c.id]||SKIN_ICONS['dry-skin']} className="sk-ico"/><span className="sk-mark"><Ico d={on?ICO.check:ICO.plus}/></span></span>
      <span className="sk-name"><b>{two(i+1)}</b>{tr(c.ar,c.en)}</span>
     </button>;})}
    </div>

    {concern?<div key={concern.id} className="sk-res" id={`skin-results-${concern.id}`} role="tabpanel" aria-label={tr(concern.ar,concern.en)} data-testid="skin-results">
     <div className="sk-res-head" aria-live="polite">
      <div><h3>{tr('اقتراحات الشركة','Company suggestions')} · {tr(concern.ar,concern.en)}</h3><p data-testid="skin-result-count">{recommended.length} {tr('أصناف معروضة من مجموعتنا','varieties shown from our catalog')}</p></div>
      <button type="button" className="ghost" data-testid="skin-clear" onClick={()=>onSkinConcern(null)}>{tr('مسح الاختيار','Clear selection')}<Ico d={ICO.x}/></button>
     </div>
     {recommended.length>0&&<div className="sk-cards">{recommended.map((p,i)=>{const own=!!photos[p.id];return <button key={p.id} type="button" className="sk-card" style={{'--i':i} as React.CSSProperties} data-testid={`skin-product-${p.id}`} aria-label={`${tr('عرض تفاصيل','View details')}: ${productName(p,language)}`} onClick={()=>onProduct(p)}>
      <span className="tin"><img src={getRefreshedProductImage(p)?image(p):own?uri(photos[p.id]):src.collection} alt={own?productName(p,language):tr('صورة مجموعة أصناف نابلس','Nablus variety collection photograph')} loading="lazy"/><em>{getRefreshedProductImage(p)?.kind==='concept'?translateText(productArtworkLabel,language):own?tr('صورة المنتج','Product photo'):tr('صورة المجموعة','Collection photo')}</em></span>
      <span className="meta"><span><b>{productName(p,language)}</b><small>{tr('مدرج ضمن اقتراحات الشركة','Listed in the company’s suggestions')}</small></span><i className="go"><Arrow d={rtl?'M17 17L7 7M7 15V7h8':'M7 17L17 7M9 7h8v8'}/></i></span>
     </button>;})}</div>}
     {!recommended.length&&<p className="sk-text" data-testid="skin-empty">{tr('الأصناف المقترحة لهذا القسم غير معروضة حالياً في مجموعتنا. يمكنك مراجعة قائمة الشركة الأصلية أدناه.','The suggested varieties for this category are not currently listed in our catalog. You can review the original company list below.')}</p>}
     {unavailable.length>0&&<p className="sk-text small" data-testid="skin-unavailable">{tr('تتضمن قائمة الشركة أيضاً أصنافاً غير معروضة هنا: ','The company’s list also includes varieties not listed here: ')}{unavailable.map(p=>tr(p.ar,p.en)).join(ar?'، ':', ')}.</p>}
     <div className="acts sk-acts">
      {state.settings.assistantEnabled&&<button type="button" className="pill" data-testid="skin-ask-guide" onClick={()=>onAskGuide(skincareGuideQuestion(concern.id as SkinConcernId,ar))}>{tr('اسأل زيتونة AI عن هذه الاقتراحات','Ask Zaytouna AI about these suggestions')}<Arrow d={arrow}/></button>}
      <a className="ghost" data-testid="skin-company-source" href={ar?concern.sourceAr:concern.sourceEn} target="_blank" rel="noopener noreferrer"><Ico d={ICO.ext}/>{tr('تصنيف الشركة الأصلي','Original company category')}</a>
     </div>
    </div>:<p className="sk-prompt" data-testid="skin-select-prompt"><Ico d={ICO.sliders}/>{tr('اختر أحد الخيارات الأربعة لعرض اقتراحات الشركة.','Select one of the four concerns to see the company’s suggestions.')}</p>}

    <p className="sk-note" data-testid="skin-company-note"><Ico d={ICO.info}/><span>{tr('هذه اقتراحات الشركة حسب تصنيف موقعها، وليست علاجات طبية أو ضماناً لملاءمة المنتج لبشرتك. راجع مكونات المنتج قبل اختياره.','These are company suggestions based on its website categories, not medical treatments or a guarantee of suitability. Check the product’s ingredients before choosing.')}</span></p>
   </div>
  </section>

  {/* 8 Nablus to the world */}
  <section className="nsh wb" aria-labelledby="nsh-world">
   <div className="nsh-in wb-in">
    <div className="wb-copy" data-reveal>
     {kick(tr('جذور فلسطينية، آفاق عالمية','Palestinian roots, worldwide reach'))}
     <h2 id="nsh-world" className="disp">{big(ar?'من نابلس':'NABLUS')}<br/><span className="y">{big(ar?'إلى العالم':'TO THE WORLD')}</span></h2>
     <p className="lede">{tr('اكتشف وجهاتنا، وتعرّف إلى المكان الذي تبدأ منه الحكاية.','Explore our connections and find where the story begins.')}</p>
     <div className="acts">
      <button type="button" className="pill" onClick={onGlobalReach}>{tr('اكتشف انتشارنا','Explore our reach')}<Arrow d={arrow}/></button>
      <button type="button" className="ghost" onClick={onFactory}>{tr('اعثر على مصنعنا','Find our factory')}</button>
     </div>
    </div>
    <svg className="wb-map" data-reveal style={{'--i':1} as React.CSSProperties} viewBox="0 0 1000 470" aria-hidden="true"><path className="land" d={(land as {path:string}).path}/><path className="arc" d="M598 171 Q400 -25 230 159 M598 171 Q752 30 880 192 M598 171 Q595 70 532 107"/><circle className="dot" cx="598" cy="171" r="9"/><circle className="ring" cx="598" cy="171" r="9"/></svg>
   </div>
   <p className="nsh-in nsh-note">{tr('الصور في الحكاية أعلاه والرسومات الخطية أعمال فنية توضيحية، وبعضها مولّد بالذكاء الاصطناعي.','The images in the story above and the line drawings are illustrative artwork, some of it AI-generated.')}</p>
  </section>
 </div>;
}

const U=(v:number)=>`calc(${v}*var(--u))`,M=(v:number)=>`calc(${v}*var(--m))`,K=(v:number)=>`calc(${v}*var(--k))`;
const at=(x:number,y:number)=>`inset-inline-start:${U(x)};top:${U(y)}`;
const ease='cubic-bezier(.22,.61,.36,1)';

function styles(latin:string,arabic:string){return `
@font-face{font-family:'NSX Display';src:url(${latin}) format('woff2');font-display:block}
@font-face{font-family:'NSX Display Ar';src:url(${arabic}) format('woff2');font-display:block;unicode-range:U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFF,U+200C-200F}
.nsx{--pad:clamp(20px,6vw,96px);--max:1320px;--line:#DCD5C1;--gold:#A98A4E;--sand:#EFE9DA;--ink:#22382B;--grey:#646E5A;--subject:#8A9849;--deep:#2E4A37;--H:100vh;--u:1px;--n:1px;--m:1px;--k:1px;position:relative;overflow:clip;isolation:isolate;background:#F7F4E9;color:var(--ink);font-family:system-ui,-apple-system,'Segoe UI',Tahoma,sans-serif;-webkit-font-smoothing:antialiased;text-align:start}
:where(.nsx) *{box-sizing:border-box;margin:0;padding:0}
:where(.nsx) button{border:0;background:none;font:inherit;color:inherit;cursor:pointer;text-align:inherit}
:where(.nsx) ol{list-style:none}
.nsx button:focus-visible{outline:2px solid #9b7e39;outline-offset:3px}
.nsx .big{display:inline-block;font-family:'NSX Display','NSX Display Ar',Georgia,serif;font-weight:400;line-height:.86;letter-spacing:-.01em;white-space:nowrap;transform-origin:left top}
.nsx[dir=rtl] .big{transform-origin:right top;line-height:1.12;letter-spacing:0}
.nsx[dir=rtl] .flip{transform:scaleX(-1)}
.nsx .flip{display:inline-flex}

.nsx-film{position:sticky;top:0;height:var(--H);margin-bottom:calc(-1*var(--H));z-index:0;pointer-events:none;overflow:hidden}
.nsx-wall,.nsx-shopwall{position:absolute;inset:0;background:radial-gradient(115% 85% at 50% 64%,#FCFAF3 0%,#F4EFE2 58%,#EAE3CF 100%)}
.nsx-scene{position:absolute;transform-origin:50% 62%;will-change:transform}
.nsx-word{position:absolute;left:50%;top:33%;z-index:0;white-space:nowrap;text-align:center;font-family:'NSX Display','NSX Display Ar',Georgia,serif;line-height:.92;opacity:0;will-change:transform,opacity}
.nsx-word div{display:block}
.nsx-word em{font-style:normal;color:var(--subject)}.nsx-word .w1 span{color:var(--deep)}.nsx-word .w2{color:#D5DBB2;margin-top:.04em}
.nsx[dir=rtl] .nsx-word{line-height:1.15}
.nsx-float{position:absolute;inset:0;z-index:1}
.nsx-float img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.nsx-bar{filter:drop-shadow(0 28px 38px rgba(46,60,30,.16))}
.nsx-pour{opacity:0}
.nsx-go.nsx-idle .nsx-float{animation:nsxFloat 6s ease-in-out infinite}
@keyframes nsxFloat{50%{transform:translateY(-1.3%) rotate(-.5deg)}}
.nsx-cure{position:absolute;inset:0;opacity:0}
.nsx-cure img{width:100%;height:100%;object-fit:cover;object-position:58% 50%;transform-origin:50% 62%}
.nsx-cure i{position:absolute;inset:0;background:linear-gradient(90deg,rgba(26,20,12,.58),rgba(26,20,12,.18) 42%,transparent 62%)}
.nsx[dir=rtl] .nsx-cure{transform:scaleX(-1)}

.nsx-sec{position:relative;z-index:1;pointer-events:none}
.nsx-sec button{pointer-events:auto}
.nsx-s1{height:calc(var(--H)*1.45)}.nsx-s2{height:var(--H)}.nsx-s3{height:calc(var(--H)*1.55)}
.nsx-box{position:relative;height:var(--H);overflow:hidden}
.nsx-stage{position:sticky;top:0;height:var(--H);overflow:hidden}
.nsx-sipwrap{position:absolute;inset:0;z-index:1}
.nsx-frame{position:absolute;left:50%;top:50%;width:${U(1440)};height:${U(900)};transform:translate(-50%,-50%)}
.nsx-frame>*{position:absolute}

.nsx .crumb{display:flex;align-items:center;gap:${U(13)};font-size:${U(15)};font-weight:500}
.nsx .crumb i{width:${U(7)};height:${U(7)};border-top:1.4px solid;border-right:1.4px solid;transform:rotate(45deg);opacity:.8}
.nsx[dir=rtl] .crumb i{transform:rotate(-135deg)}
.nsx .crumb span{color:var(--grey);font-weight:400}
.nsx .copy{font-size:${U(15)};line-height:1.6;color:var(--grey);width:${U(250)}}
.nsx[dir=rtl] .copy{font-size:${U(16)};line-height:1.75;width:${U(320)}}
.nsx .cta{display:flex;align-items:center;gap:${U(20)}}
.nsx .pill{display:inline-flex;align-items:center;justify-content:center;height:${U(50)};padding:0 ${U(35)};border-radius:99px;background:var(--ink);color:#F3F1EA;font-size:${U(15)};font-weight:500;white-space:nowrap;transition:background-color .25s}
.nsx .pill:hover{background:#365541}
.nsx .circ{width:${U(49)};height:${U(49)};border-radius:50%;border:1.4px solid var(--ink);display:grid;place-items:center;transition:background-color .25s}
.nsx .circ:hover{background:rgba(34,56,43,.07)}
.nsx .circ svg{width:${U(20)};height:${U(20)}}
.nsx .slide{display:flex;align-items:center;gap:${U(38)}}
.nsx .slide svg{width:${U(24)};height:${U(24)}}
.nsx .slide b{position:relative;width:${U(92)};height:1px;background:linear-gradient(90deg,var(--ink) 0 48%,rgba(34,56,43,.35) 48%)}
.nsx[dir=rtl] .slide b{background:linear-gradient(270deg,var(--ink) 0 48%,rgba(34,56,43,.35) 48%)}
.nsx .slide b:after{content:'';position:absolute;inset-inline-start:0;top:-.5px;width:48%;height:2px;background:var(--ink)}

.nsx .rv{opacity:0;transform:translateY(${U(26)})}
.nsx-go .rv{opacity:1;transform:none;transition:opacity .9s ${ease},transform .9s ${ease}}

.nsx-f1>.rv:first-child{${at(93,296)}}
.nsx-f1 .k1{${at(90,334)};font-size:${U(140)};color:var(--subject)}.nsx-f1 .k1 .big{transform:scaleX(.86)}
.nsx-f1 .k2{${at(985,334)};font-size:${U(140)}}.nsx-f1 .k2 .big{transform:scaleX(.8)}
.nsx-f1 .copy{${at(93,512)}}.nsx-f1 .cta{${at(93,640)}}.nsx-f1 .slide{${at(1168,552)}}
.nsx-f2 .crumb{${at(97,150)}}
.nsx-f2 .k2{${at(94,288)};font-size:${U(205)};color:#B7C08E;mix-blend-mode:multiply}.nsx-f2 .k2 .big{transform:scaleX(.82)}
.nsx-f2 .k1{${at(96,186)};font-size:${U(130)}}.nsx-f2 .k1 .big{transform:scaleX(.86)}
.nsx-f2 .arrow{${at(560,232)};width:${U(150)};height:${U(40)}}
.nsx-f2 .copy{${at(97,522)};width:${U(270)}}.nsx-f2 .cta{${at(97,624)}}
.nsx-f3{color:#F6F1E4}.nsx-f3 .crumb span{color:#E6DCC4}
.nsx-f3 .crumb{${at(97,228)}}
.nsx-f3 .k1{${at(98,262)};font-size:${U(158)}}.nsx-f3 .k2{${at(98,500)};font-size:${U(158)};color:#E4CC8E}
.nsx-f3 .big{transform:scaleX(.9)}
.nsx-f3 .note{${at(98,842)};font-size:${U(12)};color:#E6DCC4;opacity:.8}


.nsx-shop{position:absolute;inset:0;z-index:3;opacity:0;pointer-events:none}
.nsx-shop.live{pointer-events:auto}
.nsx-f4{--u:var(--n)}
.nsx-f4>div:first-child{${at(67,112)}}
.nsx-f4 .head{left:50%;top:${U(78)};transform:translateX(-50%);text-align:center;font-size:${U(80)};font-weight:400;line-height:.9;white-space:nowrap}
.nsx-f4 .head .big{transform:scaleX(.84);transform-origin:center top}
.nsx-f4 .head .wd{display:inline-block}
.nsx-f4 .swoosh{${at(500,80)};width:${U(560)};height:${U(230)};overflow:visible}
.nsx[dir=rtl] .nsx-f4 .swoosh{transform:scaleX(-1)}
.nsx-f4 .shopnow{left:50%;top:${U(282)};width:${U(220)};margin-left:${U(-110)}}
.nsx-shopbar{left:50%;top:${U(372)};height:${U(450)};aspect-ratio:1122/1402;transform:translateX(-50%);transform-origin:50% 70%}
.nsx-shopbar img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 24px 34px rgba(46,60,30,.16))}
.nsx-f4 .cards{position:absolute;inset:0;pointer-events:none}
.nsx .card{position:absolute;width:${U(244)};padding:${U(20)} ${U(21)};border-radius:${U(12)};background:rgba(251,248,240,.88);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);box-shadow:0 10px 30px rgba(46,74,55,.09);pointer-events:auto;cursor:pointer}
.nsx .card.c1{${at(46,392)}}.nsx .card.c2{${at(300,462)}}.nsx .card.c3{${at(898,446)}}.nsx .card.c4{${at(1150,384)}}
.nsx .card h4{font-size:${U(12)};font-weight:600;letter-spacing:.14em;color:var(--grey)}
.nsx[dir=rtl] .card h4{letter-spacing:0;font-size:${U(13)}}
.nsx .card .tin{height:${U(140)};margin-top:${U(12)};border-radius:${U(8)};overflow:hidden;background:#F1ECE1}
.nsx .card .tin img,.nsx .card .tin i{display:block;width:100%;height:100%;object-fit:cover}
.nsx .card h5{margin-top:${U(14)};font-size:${U(17)};font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nsx .card p{margin-top:${U(4)};font-size:${U(12)};color:var(--grey)}
.nsx .card .btn{display:inline-flex;align-items:center;margin-top:${U(16)};height:${U(34)};padding:0 ${U(20)};border-radius:99px;background:var(--ink);color:#F3F1EA;font-size:${U(12)};font-weight:500}

.nsx .bz{opacity:0;filter:blur(12px);transform:translateY(${U(10)}) scale(.985);transition:opacity .3s ease-in,filter .3s ease-in,transform .3s ease-in}
.nsx .head .bz{transform:translateY(${U(10)}) scale(.985)}
.nsx .shopnow.bz{transform:translateY(${U(10)}) scale(.985)}
.nsx-shop.in .bz{opacity:1;filter:blur(0);transform:none;transition:opacity .45s ${ease} var(--d),filter .45s ${ease} var(--d),transform .55s ${ease} var(--d)}
.nsx .ln{stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset .25s ease-in}
.nsx-shop.in .ln{stroke-dashoffset:0;transition:stroke-dashoffset .6s cubic-bezier(.3,.6,.3,1) .4s}
.nsx .st{transform-box:fill-box;transform-origin:center;transform:scale(0);transition:transform .2s ease-in}
.nsx-shop.in .st{transform:scale(1);transition:transform .45s cubic-bezier(.34,1.56,.64,1) var(--d)}

.nsx-reduced .rv,.nsx-reduced .bz,.nsx-reduced .ln,.nsx-reduced .st{transition:none!important}
.nsx-reduced .nsx-float{animation:none!important}

/* ---- Part two: the rest of the home page, same palette and display type ---- */
.nsx-story{position:relative}
.nsh{position:relative;z-index:2;background:#F7F4E9;padding:0 var(--pad)}
.nsh-in{max-width:var(--max);margin:0 auto}
.nsh .kick{display:flex;align-items:center;gap:12px;font-size:12px;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:var(--subject)}
.nsh .kick i{width:28px;height:1px;background:currentColor;flex:none}
.nsx[dir=rtl] .nsh .kick{letter-spacing:0;font-size:14px}
.wk .kick{color:#C6CE8E}
.nsh .disp{margin-top:20px;font-size:clamp(58px,7.2vw,116px);font-weight:400;color:var(--ink);line-height:.9}
.nsh .disp .big{transform:scaleX(.86)}
.nsh .disp .y{color:var(--subject)}
.nsx[dir=rtl] .nsh .disp{font-size:clamp(54px,6.4vw,102px);line-height:1.08}
.nsh .lede{margin-top:24px;font-size:16px;line-height:1.75;color:var(--grey);max-width:460px}
.nsx[dir=rtl] .nsh .lede{font-size:17px;line-height:1.9}
.nsh .acts{display:flex;flex-wrap:wrap;align-items:center;gap:14px 28px;margin-top:30px}
.nsh .pill{gap:12px;height:52px;padding:0 28px 0 32px;font-size:15px}
.nsx[dir=rtl] .nsh .pill{padding:0 32px 0 28px}
.nsh .pill svg,.nsh .ghost svg{width:18px;height:18px;flex:none}
.nsh .ghost{display:inline-flex;align-items:center;gap:10px;height:52px;padding:0 2px;font-size:15px;font-weight:500;white-space:nowrap;background:linear-gradient(currentColor,currentColor) no-repeat 0 calc(100% - 12px)/0 1px;transition:background-size .35s ${ease}}
.nsx[dir=rtl] .nsh .ghost{background-position:100% calc(100% - 12px)}
.nsh .ghost:hover{background-size:100% 1px}
.nsh [data-reveal]{opacity:0;transform:translateY(28px);transition:opacity .9s ${ease} calc(var(--i,0)*.09s),transform 1s ${ease} calc(var(--i,0)*.09s)}
.nsh [data-reveal].in{opacity:1;transform:none}

.hm{padding-top:clamp(96px,15vh,170px);padding-bottom:clamp(80px,12vh,140px)}
.hm-head{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:28px clamp(32px,6vw,110px);align-items:end}
.hm-head .side{padding-bottom:10px}.hm-head .side .lede{margin-top:0}
.hm-steps{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:clamp(14px,1.6vw,26px);margin-top:clamp(52px,8vh,90px)}
.hm-tile{aspect-ratio:1;border-radius:14px;background:var(--sand);padding:9%;transition:background-color .4s}
.hm-steps li:hover .hm-tile{background:#E9E1CD}
.hm-tile svg{display:block;width:100%;height:100%;overflow:visible}
.hm-tile path{fill:none;stroke:var(--ink);stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1}
.hm-steps li.in path{stroke-dashoffset:0;transition:stroke-dashoffset 1.7s cubic-bezier(.45,0,.2,1) calc(.3s + var(--i)*.12s + var(--j)*.035s)}
.hm-meta{display:flex;align-items:baseline;gap:12px;margin-top:20px;padding-top:16px;border-top:1px solid var(--line)}
.hm-meta b{font-family:'NSX Display',Georgia,serif;font-weight:400;font-size:14px;color:var(--subject)}
.hm-meta h3{font-size:18px;font-weight:600;line-height:1.3}
.nsx[dir=rtl] .hm-meta h3{font-size:19px}
.hm-steps p{margin-top:10px;font-size:14px;line-height:1.7;color:var(--grey)}
.nsx[dir=rtl] .hm-steps p{font-size:15px;line-height:1.85}

.wk{padding-bottom:clamp(70px,11vh,130px)}
.wk-panel{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(0,.88fr);gap:clamp(32px,5vw,90px);align-items:center;padding:clamp(30px,5.4vw,88px);border-radius:28px;background:radial-gradient(120% 90% at 85% 0%,#2C4636 0%,var(--ink) 60%);color:#F3EFE3}
.wk .disp{color:#F3EFE3}.wk .disp .y{color:#C6CE8E}
.wk h3{margin-top:28px;font-size:clamp(19px,1.5vw,23px);font-weight:600;line-height:1.45}
.wk .lede{margin-top:12px;color:#C3C9B2;max-width:480px}
.wk .pill{background:#F3EFE3;color:var(--ink)}.wk .pill:hover{background:#fff}
.wk .ghost{color:#F3EFE3}
.wk-steps{display:flex;flex-wrap:wrap;gap:8px;margin-top:36px;padding-top:24px;border-top:1px solid rgba(243,239,227,.16)}
.wk-steps li{display:inline-flex;align-items:center;gap:8px;height:34px;padding:0 14px;border-radius:99px;border:1px solid rgba(243,239,227,.2);font-size:13px;color:#DAD9C8}
.wk-steps b{font-size:11px;font-weight:600;color:#C6CE8E}
.wk-card{border-radius:20px;background:#F7F4E9;color:var(--ink);padding:clamp(20px,2.2vw,30px);box-shadow:0 30px 60px -30px rgba(0,0,0,.45)}
.wk-label{font-size:12px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--grey)}
.nsx[dir=rtl] .wk-label{letter-spacing:0;font-size:14px}
.wk-preview{margin-top:14px;min-height:220px;border-radius:14px;background:var(--sand);display:flex;align-items:center;justify-content:center;overflow:hidden;padding:10px}
.wk-stats{display:grid;grid-template-columns:1fr 1fr;margin-top:20px;border-top:1px solid var(--line)}
.wk-stats div{display:flex;flex-direction:column;gap:6px;padding-top:16px}
.wk-stats div+div{border-inline-start:1px solid var(--line);padding-inline-start:20px}
.wk-stats b{font-family:'NSX Display',Georgia,serif;font-weight:400;font-size:30px;line-height:1}
.wk-stats span{font-size:13px;color:var(--grey)}
.wk-progress{position:relative;height:3px;margin-top:20px;border-radius:3px;background:var(--line);overflow:hidden}
.wk-progress i{position:absolute;inset:0;background:var(--subject);transform-origin:left center}
.nsx[dir=rtl] .wk-progress i{transform-origin:right center}
.wk-note{margin-top:12px;font-size:13px;line-height:1.6;color:var(--grey)}
.wk-card .ghost{color:var(--ink);height:44px;margin-top:4px;background-position-y:calc(100% - 8px)}


.sk{padding-bottom:clamp(70px,11vh,130px)}
.sk-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(12px,1.4vw,22px);margin-top:clamp(44px,7vh,76px)}
.nsx .sk-tab{display:flex;flex-direction:column;justify-content:space-between;gap:40px;min-height:170px;padding:22px;border-radius:14px;background:var(--sand);color:var(--ink);text-align:start;transition:background-color .35s,color .35s,box-shadow .35s,opacity .9s ${ease} calc(var(--i,0)*.09s),transform 1s ${ease} calc(var(--i,0)*.09s)}
.nsx .sk-tab:hover{background:#E7DFCA}
.nsx .sk-tab.on{background:var(--ink);color:#F3EFE3;box-shadow:0 22px 40px -26px rgba(20,35,26,.7)}
.sk-top{display:flex;align-items:flex-start;justify-content:space-between}
.sk-ico{width:34px;height:34px;color:var(--subject)}
.sk-tab.on .sk-ico{color:#C6CE8E}
.sk-mark{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;border:1px solid rgba(34,56,43,.25)}
.sk-mark svg{width:14px;height:14px}
.sk-tab.on .sk-mark{border-color:rgba(243,239,227,.35);background:rgba(243,239,227,.1)}
.sk-name{display:flex;flex-direction:column;gap:6px;font-size:19px;font-weight:600;line-height:1.3}
.nsx[dir=rtl] .sk-name{font-size:20px}
.sk-name b{font-family:'NSX Display',Georgia,serif;font-weight:400;font-size:14px;color:var(--subject)}
.sk-tab.on .sk-name b{color:#C6CE8E}
.sk-res{margin-top:clamp(36px,6vh,60px);padding-top:30px;border-top:1px solid var(--line);animation:skIn .6s ${ease} both}
@keyframes skIn{from{opacity:0;transform:translateY(16px)}}
.sk-res-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px 24px}
.sk-res-head h3{font-family:'NSX Display','NSX Display Ar',Georgia,serif;font-weight:400;font-size:clamp(24px,2.3vw,34px);line-height:1.15}
.nsx[dir=rtl] .sk-res-head h3{line-height:1.4}
.sk-res-head p{margin-top:6px;font-size:14px;color:var(--grey)}
.sk-res-head .ghost{height:44px;color:var(--ink)}
.sk-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:clamp(12px,1.4vw,20px);margin-top:26px}
.nsx .sk-card{display:flex;flex-direction:column;border-radius:14px;background:#FBF9F2;box-shadow:0 0 0 1px var(--line),0 12px 30px -22px rgba(46,74,55,.35);overflow:hidden;text-align:start;animation:skIn .6s ${ease} both;animation-delay:calc(var(--i)*.06s);transition:box-shadow .3s,transform .3s ${ease}}
.nsx .sk-card:hover{transform:translateY(-4px);box-shadow:0 0 0 1px #C9C2AA,0 20px 40px -24px rgba(46,74,55,.45)}
.sk-card .tin{position:relative;display:block;height:190px;background:#F1ECE1;padding:18px}
.sk-card .tin img{display:block;width:100%;height:100%;object-fit:contain}
.sk-card .tin em{position:absolute;bottom:10px;inset-inline-start:10px;padding:4px 10px;border-radius:99px;background:rgba(251,249,242,.92);font-style:normal;font-size:11px;color:var(--grey)}
.sk-card .meta{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 18px 18px}
.sk-card .meta>span{display:flex;flex-direction:column;gap:4px;min-width:0}
.sk-card b{font-size:18px;font-weight:600;color:var(--ink)}
.sk-card small{font-size:12px;color:var(--grey)}
.sk-card .go{display:grid;place-items:center;flex:none;width:38px;height:38px;border-radius:50%;border:1.4px solid var(--ink);color:var(--ink);transition:background-color .3s,color .3s}
.sk-card .go svg{width:16px;height:16px}
.sk-card:hover .go{background:var(--ink);color:#F3EFE3}
.sk-text{margin-top:22px;max-width:760px;font-size:15px;line-height:1.75;color:var(--grey)}
.sk-text.small{font-size:13px}
.sk-acts{margin-top:26px}
.nsh a.ghost{color:var(--ink);text-decoration:none}
.sk-prompt{display:flex;align-items:center;gap:12px;margin-top:28px;font-size:15px;color:var(--grey)}
.sk-prompt svg{width:18px;height:18px;flex:none;color:var(--subject)}
.sk-note{display:flex;align-items:flex-start;gap:10px;margin-top:clamp(36px,6vh,56px);padding-top:18px;border-top:1px solid var(--line);font-size:12.5px;line-height:1.7;color:#7C8371;max-width:none}
.sk-note svg{width:16px;height:16px;flex:none;margin-top:3px}
.nsx-reduced .sk-res,.nsx-reduced .sk-card{animation:none}


.wb .disp{font-size:clamp(46px,5.3vw,84px)}
.nsx[dir=rtl] .wb .disp{font-size:clamp(46px,5.6vw,90px)}
.wb-in{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);gap:clamp(32px,5vw,90px);align-items:center;padding-top:clamp(64px,10vh,110px);border-top:1px solid var(--line)}
.wb-map{width:100%;height:auto;overflow:visible}
.wb-map .land{fill:#BFC79A;opacity:.5}
.wb-map .arc{fill:none;stroke:var(--gold);stroke-width:2.6;stroke-dasharray:6 8;stroke-linecap:round}
.wb-map .dot{fill:var(--ink)}
.wb-map .ring{fill:none;stroke:var(--ink);stroke-width:2;transform-box:fill-box;transform-origin:center;animation:nshRing 2.8s ease-out infinite}
@keyframes nshRing{from{transform:scale(1);opacity:.7}to{transform:scale(3.4);opacity:0}}
.nsh-note{padding:clamp(50px,8vh,90px) 0 34px;font-size:12px;line-height:1.6;color:#8B917F}

.nsx-reduced .nsh [data-reveal]{opacity:1;transform:none;transition:none}
.nsx-reduced .hm-tile path{stroke-dashoffset:0;transition:none!important}
.nsx-reduced .wb-map .ring{animation:none;opacity:0}

@media (max-width:900px){
 .hm-head,.wk-panel,.wb-in{grid-template-columns:minmax(0,1fr)}
 .sk-tabs{grid-template-columns:1fr 1fr;gap:10px}
 .nsx .sk-tab{min-height:138px;gap:24px;padding:16px}
 .sk-ico{width:28px;height:28px}
 .sk-name,.nsx[dir=rtl] .sk-name{font-size:16px}
 .sk-cards{grid-template-columns:minmax(0,1fr);gap:10px}
 .nsx .sk-card{flex-direction:row;align-items:stretch}
 .sk-card .tin{flex:none;width:118px;height:auto;min-height:112px;padding:10px}
 .sk-card .tin em{display:none}
 .sk-card .meta{flex:1;min-width:0;padding:14px 16px}
 .sk-card b{font-size:16px}
 .sk-res-head h3{font-size:22px}
 .nsh .kick{font-size:11px;letter-spacing:.14em}
 .hm-head .side{padding-bottom:0}
 .nsh .disp{font-size:clamp(50px,15vw,80px)}
 .nsx[dir=rtl] .nsh .disp{font-size:clamp(46px,13.5vw,72px)}
 .wb .disp{font-size:clamp(38px,11vw,64px)}
 .nsx[dir=rtl] .wb .disp{font-size:clamp(42px,12.5vw,68px)}
 .hm-steps{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;margin-inline:calc(-1*var(--pad));padding-inline:var(--pad);scroll-padding-inline:var(--pad);gap:12px;margin-top:40px}
 .hm-steps::-webkit-scrollbar{display:none}
 .hm-steps li{flex:0 0 min(66%,260px);scroll-snap-align:start}
 .hm-tile{aspect-ratio:5/4;padding:6% 14%}
 .wk-panel{margin-inline:calc(-.5*var(--pad));border-radius:22px}
 .wb-map{max-width:460px}
}

/* Arabic desktop tuning: Lalezar is taller than Rammetto One. */
@media (min-width:821px) and (min-aspect-ratio:1001/1000){
 .nsx[dir=rtl] .nsx-f1 .k1,.nsx[dir=rtl] .nsx-f1 .k2{top:${U(318)}}
 .nsx[dir=rtl] .nsx-f2 .k2{top:${U(276)};font-size:${U(180)}}
 .nsx[dir=rtl] .nsx-f2 .arrow{inset-inline-start:${U(410)}}
 .nsx[dir=rtl] .nsx-f2 .copy{top:${U(548)}}.nsx[dir=rtl] .nsx-f2 .cta{top:${U(650)}}
 .nsx[dir=rtl] .nsx-f3 .k2{top:${U(470)}}
 .nsx[dir=rtl] .nsx-f4 .swoosh{inset-inline-start:${U(800)}}
}

@media (max-width:820px),(max-aspect-ratio:1/1){
 .nsx-frame{left:0;top:0;width:100%;height:100%;transform:none}
 .nsx .crumb{font-size:${M(12)};gap:${M(9)}}.nsx .crumb i{width:${M(5)};height:${M(5)}}
 .nsx .copy,.nsx[dir=rtl] .copy{font-size:${M(13)};line-height:1.55;width:${M(300)}}
 .nsx[dir=rtl] .copy{font-size:${M(14)}}
 .nsx .cta{gap:${M(12)}}
 .nsx .pill{height:${M(44)};padding:0 ${M(26)};font-size:${M(13.5)}}
 .nsx .circ{width:${M(44)};height:${M(44)}}.nsx .circ svg{width:${M(18)};height:${M(18)}}
 .nsx .slide,.nsx-f2 .arrow{display:none}
 .nsx .rv{transform:translateY(${M(20)})}
 .nsx-f1 .crumb,.nsx-f1>.rv:first-child{inset-inline-start:${M(20)};top:22px}
 .nsx-f1 .k1{inset-inline-start:${M(18)};top:46px;font-size:${M(72)}}
 .nsx-f1 .k2{inset-inline-start:${M(18)};top:calc(46px + ${M(66)});font-size:${M(72)}}
 .nsx-f1 .copy{inset-inline-start:${M(20)};top:calc(46px + ${M(150)})}
 .nsx-f1 .cta{inset-inline-start:${M(20)};top:calc(46px + ${M(240)})}
 .nsx-f2 .crumb{inset-inline-start:${M(20)};top:22px}
 .nsx-f2 .k1{inset-inline-start:${M(18)};top:46px;font-size:${M(64)}}
 .nsx-f2 .k2{inset-inline-start:${M(16)};top:calc(46px + ${M(52)});font-size:${M(94)}}
 .nsx-f2 .copy{inset-inline-start:${M(20)};top:calc(46px + ${M(160)});width:${M(240)}}
 .nsx-f2 .cta{inset-inline-start:${M(20)};top:calc(46px + ${M(234)})}
 .nsx-f3 .crumb{inset-inline-start:${M(20)};top:22px}
 .nsx-f3 .k1{inset-inline-start:${M(18)};top:46px;font-size:${M(96)}}
 .nsx-f3 .k2{inset-inline-start:${M(18)};top:calc(100% - ${M(240)});font-size:${M(96)}}
 .nsx-f3 .note{inset-inline-start:${M(20)};top:calc(46px + ${M(124)});font-size:11px}
 .nsx[dir=rtl] .nsx-f1 .k1,.nsx[dir=rtl] .nsx-f1 .k2{font-size:${M(62)}}
 .nsx[dir=rtl] .nsx-f1 .k2{top:calc(46px + ${M(72)})}
 .nsx[dir=rtl] .nsx-f1 .copy{top:calc(46px + ${M(168)})}
 .nsx[dir=rtl] .nsx-f1 .cta{top:calc(46px + ${M(262)})}
 .nsx[dir=rtl] .nsx-f2 .k2{font-size:${M(84)}}
 .nsx-cure i{background:linear-gradient(180deg,rgba(26,20,12,.55),rgba(26,20,12,.12) 40%,rgba(26,20,12,.12) 70%,rgba(26,20,12,.5))}
 .nsx-f4>div:first-child{inset-inline-start:${M(20)};top:22px}
 .nsx-f4 .head{top:48px;font-size:${M(46)}}.nsx-f4 .head .big{transform:scaleX(.9)}
 .nsx-f4 .swoosh{inset-inline-start:calc(50% - ${M(130)});top:28px;width:${M(300)};height:${M(124)}}
 .nsx-f4 .shopnow{top:calc(48px + ${M(100)});width:${M(180)};margin-left:${M(-90)}}
 .nsx-shopbar{top:auto;bottom:calc(var(--H)*.08);height:calc(var(--H)*.34)}
 .nsx-f4 .cards{inset:auto 0 auto 0;top:calc(48px + ${M(160)});display:flex;gap:8px;padding:0 20px 16px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;pointer-events:auto}
 .nsx-f4 .cards::-webkit-scrollbar{display:none}
 .nsx .card,.nsx .card.c1,.nsx .card.c2,.nsx .card.c3,.nsx .card.c4{position:relative;inset:auto;flex:0 0 ${K(118)};width:auto;padding:${K(10)};border-radius:${K(8)};scroll-snap-align:start}
 .nsx .card:first-child{margin-inline-start:auto}.nsx .card:last-child{margin-inline-end:auto}
 .nsx .card h4,.nsx[dir=rtl] .card h4{font-size:${K(9)}}
 .nsx .card .tin{height:${K(70)};margin-top:${K(6)};border-radius:${K(5)}}
 .nsx .card h5{margin-top:${K(7)};font-size:${K(10.6)}}
 .nsx .card p{font-size:${K(8.6)};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .nsx .card .btn{width:100%;justify-content:center;height:${K(26)};margin-top:${K(8)};padding:0;font-size:${K(10)}}
}
`;}
