import React,{useEffect,useId,useRef} from 'react';
import {Platform,StyleSheet,View} from './localizedNative';
import Svg,{Defs,LinearGradient,Path,Stop} from 'react-native-svg';
import {useReducedMotion} from './useReducedMotion';

// All motion is scoped to Discover. Scroll/pointer updates write compositor variables,
// rather than rerendering the application, and the underlying content stays readable.
export function useDiscoverMotion(ref:React.RefObject<View|null>,compact:boolean){
 const reduced=useReducedMotion();
 useEffect(()=>{
  if(Platform.OS!=='web')return;
  const root=ref.current as unknown as HTMLElement|null;if(!root)return;
  if(reduced)return;
  const media=window.matchMedia('(hover: hover) and (pointer: fine)');
  let frame=0,active:HTMLElement|null=null,point:{x:number;y:number}|null=null;
  const hero=root.querySelector<HTMLElement>('[data-testid="discover-hero"]');
  const reveals=Array.from(root.querySelectorAll<HTMLElement>('[data-testid^="discover-reveal-"]'));
  const scenes=Array.from(root.querySelectorAll<HTMLElement>('[data-testid="showcase-stage"], [data-testid="discover-oil-thread"]'));
  const observer=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(entries=>{
   entries.forEach(entry=>{
    if(entry.target.hasAttribute('data-discover-reveal')){
     if(entry.isIntersecting){entry.target.classList.add('is-revealed');observer?.unobserve(entry.target);}
    }else entry.target.classList.toggle('is-in-view',entry.isIntersecting);
   });
  },{threshold:.06,rootMargin:'0px 0px -24px 0px'}):null;
  if(observer){
   reveals.forEach(node=>{node.setAttribute('data-discover-reveal','');observer.observe(node);});
   scenes.forEach(node=>observer.observe(node));
   root.classList.add('discover-motion');
  }
  const draw=()=>{
   frame=0;
   if(active&&point){const r=active.getBoundingClientRect();active.style.setProperty('--px',String(Math.max(-1,Math.min(1,(point.x-r.left)/r.width*2-1))));active.style.setProperty('--py',String(Math.max(-1,Math.min(1,(point.y-r.top)/r.height*2-1))));}
   if(hero){const r=hero.getBoundingClientRect();hero.style.setProperty('--scroll',String(Math.max(-1,Math.min(1,-r.top/Math.max(1,r.height)))));}
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(draw);};
  const reset=()=>{if(active){active.style.setProperty('--px','0');active.style.setProperty('--py','0');}active=null;point=null;};
  const move=(event:PointerEvent)=>{
   if(!media.matches||event.pointerType==='touch')return;
   const node=(event.target as Element).closest<HTMLElement>('[data-testid="showcase-stage"], [data-testid^="discover-soap-card-"]');
   if(node!==active){reset();active=node;}
   if(node){point={x:event.clientX,y:event.clientY};schedule();}
  };
  const focus=(event:FocusEvent)=>{(event.target as Element).closest('[data-discover-reveal]')?.classList.add('is-revealed');};
  const visibility=()=>root.classList.toggle('discover-background',document.hidden);
  root.addEventListener('pointermove',move,{passive:true});root.addEventListener('pointerleave',reset);root.addEventListener('focusin',focus);
  window.addEventListener('scroll',schedule,{passive:true,capture:true});document.addEventListener('visibilitychange',visibility);visibility();schedule();
  return()=>{
   cancelAnimationFrame(frame);reset();observer?.disconnect();root.classList.remove('discover-motion','discover-background');
   reveals.forEach(node=>{node.removeAttribute('data-discover-reveal');node.classList.remove('is-revealed');});
   scenes.forEach(node=>node.classList.remove('is-in-view'));hero?.style.removeProperty('--scroll');
   root.removeEventListener('pointermove',move);root.removeEventListener('pointerleave',reset);root.removeEventListener('focusin',focus);
   window.removeEventListener('scroll',schedule,true);document.removeEventListener('visibilitychange',visibility);
  };
 },[ref,reduced,compact]);
}

export function DiscoverOilThread(){
 const id='discover-flow-'+useId().replace(/\W/g,'');
 return <View testID="discover-oil-thread" pointerEvents="none" aria-hidden style={s.thread}>
  <Svg viewBox="0 0 1300 1500" width="100%" height="100%" preserveAspectRatio="none" accessible={false}>
   <Defs><LinearGradient id={id} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#e8d69a" stopOpacity=".08"/><Stop offset=".45" stopColor="#b38c39" stopOpacity=".38"/><Stop offset="1" stopColor="#d9b764" stopOpacity=".06"/></LinearGradient></Defs>
   <Path d="M950 -90C1460 150 1180 440 910 400S550 550 800 690S1220 920 940 1160S510 1270 590 1510" stroke={'url(#'+id+')'} strokeWidth="32" fill="none"/>
   <Path d="M950 -90C1460 150 1180 440 910 400S550 550 800 690S1220 920 940 1160S510 1270 590 1510" stroke="#bb984c" strokeOpacity=".3" strokeWidth="1" fill="none"/>
   <Path testID="discover-flow-highlight" d="M950 -90C1460 150 1180 440 910 400S550 550 800 690S1220 920 940 1160S510 1270 590 1510" stroke="#e7cc83" strokeWidth="3" strokeLinecap="round" strokeDasharray="45 420" fill="none"/>
  </Svg>
 </View>;
}

export function DiscoverMotionStyles(){return Platform.OS==='web'?React.createElement('style',null,css):null;}
const s=StyleSheet.create({thread:{position:'absolute',top:320,left:0,right:0,height:1500,opacity:.65}});
const css=`
[data-testid="customer-dashboard"]{isolation:isolate;--px:0;--py:0;--scroll:0}
[data-testid="customer-dashboard"]:lang(ar) [data-testid="discover-oil-thread"]{transform:scaleX(-1)}
[data-testid="discover-reveal-create"]{background:linear-gradient(115deg,#efeedf,#e1e6ce)}
[data-testid="showcase-stage"]{perspective:1100px}
[data-testid^="discover-soap-card-"]{--px:0;--py:0;perspective:900px;transition:transform .45s ease,box-shadow .45s ease,background-color .45s ease;outline-offset:6px}
[data-testid^="discover-soap-card-"]:focus-visible{outline:2px solid #9b7e39}
[data-testid="discover-product-image"]{transition:transform .65s cubic-bezier(.2,.65,.25,1)}
[data-testid="discover-product-arrow"]{transition:background-color .3s ease,transform .3s ease}
[data-testid="customer-dashboard"] [role="button"]{touch-action:manipulation}
[data-testid="customer-dashboard"] [role="button"]:focus-visible{outline:2px solid #ab8c42;outline-offset:4px}
[data-testid="hero-create-soap"]{transition:transform .3s ease,box-shadow .3s ease,background-color .3s ease}
[data-testid="hero-create-soap"]:hover{background-color:#3c5c3f;box-shadow:0 12px 28px #284d3d22;transform:translateY(-3px)}
[data-testid="discover-craft-photo"]{animation:discover-photo-in .6s ease both}
.discover-motion [data-discover-reveal]{opacity:0;transform:translate3d(0,32px,0);transition:opacity .8s ease,transform .9s cubic-bezier(.2,.65,.25,1)}
.discover-motion [data-discover-reveal].is-revealed{opacity:1;transform:translateZ(0)}
.discover-motion [data-testid="discover-oil-thread"].is-in-view [data-testid="discover-flow-highlight"]{animation:discover-thread 14s linear infinite}
.discover-background [data-testid="discover-flow-highlight"]{animation-play-state:paused!important}
@media(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference){
 .discover-motion [data-testid^="discover-soap-card-"]:hover{transform:perspective(900px) rotateX(calc(var(--py)*-3deg)) rotateY(calc(var(--px)*4deg)) translateY(-7px);box-shadow:0 20px 40px #263f3014}
 [data-testid^="discover-soap-card-"]:hover [data-testid="discover-product-image"],[data-testid^="discover-soap-card-"]:focus-visible [data-testid="discover-product-image"]{transform:translateY(-8px) scale(1.035)}
 [data-testid^="discover-soap-card-"]:hover [data-testid="discover-product-arrow"]{background:#e7ddbc;transform:rotate(7deg)}
}
@keyframes discover-thread{to{stroke-dashoffset:-930}}
@keyframes discover-photo-in{from{opacity:.45;transform:scale(1.025)}to{opacity:1;transform:scale(1)}}
@media(max-width:759px){
 [data-testid="discover-oil-thread"]{opacity:.3}
 [data-testid="hero-title"]{letter-spacing:-1.4px!important}
 [data-testid="hero-title"]:lang(ar),[data-testid="hero-title"]:lang(ja),[data-testid="hero-title"]:lang(zh),[data-testid="hero-title"]:lang(ko){letter-spacing:0!important}
 [data-testid="discover-product-image"]{max-height:300px}
}
@media(prefers-reduced-motion:reduce){
 [data-testid="customer-dashboard"] *,[data-testid="customer-dashboard"] *::before{animation:none!important;transition:none!important;scroll-behavior:auto!important}
 [data-testid="customer-dashboard"] [data-discover-reveal]{opacity:1!important;transform:none!important}
}
`;
