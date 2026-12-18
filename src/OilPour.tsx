import React,{useEffect,useId,useRef,useState} from 'react';
import {View,StyleSheet} from './localizedNative';
import Svg,{Defs,Image as SvgImage,Mask,LinearGradient,Stop,Path,Rect,G,ClipPath} from 'react-native-svg';
import {pourFrame} from './pourTimeline';
import {useOnScreen} from './useOnScreen';
const source=require('../assets/experience/olive-atelier-hero.png');
const emptyInterior=require('../assets/experience/olive-empty-interior.png');
// This traces the existing photographic oil pixels. No vessel or stream is redrawn.
const stream='M610 302L607 310L604 318L602 326L600 334L598 342L597 350L596 358L595 366L594 374L594 382L592 390L591 398L590 406L587 414L584 422L580 430L575 438L570 446L562 454L555 462L544 470L533 478L520 486L509 494L500 502L494 510L488 518L485 526L483 534L484 542L488 550L521 550L523 542L524 534L525 526L527 518L530 510L534 502L542 494L551 486L562 478L571 470L580 462L587 454L593 446L598 438L603 430L608 422L610 414L613 406L615 398L618 390L620 382L622 374L624 366L627 358L630 350L634 342L638 334L643 326L650 318L657 310L680 302Z';
const oilInterior='M624 288C641 273 681 260 744 238C841 216 971 207 1081 216C1085 306 1060 368 1006 389C921 418 812 376 774 321L702 291C674 300 646 306 624 309Z';
export default function OilPour({paused=false,reduced=false}:{paused?:boolean;reduced?:boolean}){
 const id='originalOil'+useId().replace(/[^a-zA-Z0-9]/g,''),ref=useRef<View>(null),visible=useOnScreen(ref),elapsed=useRef(0),[frame,setFrame]=useState(()=>pourFrame(0));
 useEffect(()=>{if(reduced){elapsed.current=0;setFrame(pourFrame(0));return;}if(paused||!visible)return;let raf=0,last=0,rendered=0;const tick=(now:number)=>{if(last)elapsed.current+=Math.min(now-last,100);last=now;if(now-rendered>=40){setFrame(pourFrame(elapsed.current));rendered=now;}raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf);},[paused,reduced,visible]);
 const photo=<SvgImage href={source} x="0" y="0" width="1122" height="1402" preserveAspectRatio="none"/>;
 const level=205+210*(1-frame.fill),start=302+248*frame.streamStart,end=302+248*frame.streamEnd,shine=285+(elapsed.current%1050)/1050*285;
 return <View ref={ref} testID="oil-pour-layer" accessibilityLabel={`Olive oil pour: ${reduced?'still':frame.phase}`} style={StyleSheet.absoluteFill} pointerEvents="none"><Svg testID="oil-pour-svg" width="100%" height="100%" viewBox="0 0 1122 1402" preserveAspectRatio="xMidYMid meet" accessibilityElementsHidden>
 {reduced?photo:<>
 <Defs>
 <Mask id={id+'fixed'} maskType="luminance" maskUnits="userSpaceOnUse" x="0" y="0" width="1122" height="1402"><Rect width="1122" height="1402" fill="white"/><Path d={stream} fill="black"/><Path d={oilInterior} fill="black"/></Mask>
 <ClipPath id={id+'interior'}><Path d={oilInterior}/></ClipPath>
 <ClipPath id={id+'levelBounds'}><Rect testID="oil-fill" x="600" y={level} width="510" height={Math.max(0,415-level)}/></ClipPath>
 <LinearGradient id={id+'surface'} gradientUnits="userSpaceOnUse" x1="0" y1={level-36} x2="0" y2={level+36}><Stop offset="0" stopColor="black"/><Stop offset="1" stopColor="white"/></LinearGradient>
 <Mask id={id+'level'} maskType="luminance" maskUnits="userSpaceOnUse" x="600" y="200" width="510" height="220"><Rect x="600" y="200" width="510" height="220" fill={frame.fill>=.999?'white':'url(#'+id+'surface)'} opacity={Math.min(1,frame.fill/.15)}/></Mask>
 <ClipPath id={id+'stream'}><Path d={stream}/></ClipPath>
 <ClipPath id={id+'flow'}><Rect x="470" y={start} width="230" height={Math.max(0,end-start)}/></ClipPath>
 <Mask id={id+'alpha'} maskType="alpha" maskUnits="userSpaceOnUse" x="470" y="300" width="240" height="255">{photo}</Mask>


 <LinearGradient id={id+'shine'} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#fff9d1" stopOpacity="0"/><Stop offset=".5" stopColor="#fff9d1" stopOpacity=".22"/><Stop offset="1" stopColor="#fff9d1" stopOpacity="0"/></LinearGradient>
 </Defs>
 <G testID="original-bottle-and-soap" mask={'url(#'+id+'fixed)'}>{photo}</G>
 <G clipPath={'url(#'+id+'interior)'}><SvgImage href={emptyInterior} opacity="0.42" x="0" y="0" width="1122" height="1402" preserveAspectRatio="none"/><G mask={'url(#'+id+'level)'} opacity={frame.phase==='reset'?frame.opacity:1}>{photo}</G></G>
 {end>start&&<G testID="original-oil-stream" clipPath={'url(#'+id+'stream)'}><G clipPath={'url(#'+id+'flow)'}>{photo}<G mask={'url(#'+id+'alpha)'}><Rect x="470" y={shine} width="230" height="40" fill={'url(#'+id+'shine)'}/></G></G></G>}
 </>}
 </Svg></View>;
}
