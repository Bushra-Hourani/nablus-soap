import React,{useEffect,useRef} from 'react';
import {View,Pressable,Text,Platform,useWindowDimensions} from './localizedNative';
import WorldMap from './WorldMap';
import FactoryMap from './FactoryMap';
import {C,Icon} from './ui';

export type WorldDestination={section:'reach'|'factory';request:number};
export default function GlobalReachPage({ar,destination,onHome,onInterest}:{ar:boolean;destination:WorldDestination;onHome:()=>void;onInterest?:(country:string)=>void}){
 const factory=useRef<View>(null),mobile=useWindowDimensions().width<760;
 useEffect(()=>{if(destination.section!=='factory'||Platform.OS!=='web')return;const timer=setTimeout(()=>{(factory.current as unknown as HTMLElement)?.scrollIntoView?.({block:'start',behavior:'smooth'});},150);return()=>clearTimeout(timer);},[destination]);
 return <View testID="global-reach-page" style={{paddingTop:24,backgroundColor:C.paper}}>
  <Pressable testID="world-back-home" accessibilityRole="button" accessibilityLabel={ar?'العودة إلى الرئيسية':'Back to home'} onPress={onHome} style={{flexDirection:ar?'row-reverse':'row',gap:10,alignSelf:ar?'flex-end':'flex-start',alignItems:'center',padding:12,marginHorizontal:mobile?18:36,marginBottom:12}}><Icon name={ar?'arrow-right':'arrow-left'} size={16}/><Text style={{color:C.green,fontSize:12}}>{ar?'العودة إلى الرئيسية':'Back to home'}</Text></Pressable>
  <WorldMap ar={ar} onInterest={onInterest}/>
  <View ref={factory} testID="factory-anchor"><FactoryMap ar={ar}/></View>
 </View>;
}
