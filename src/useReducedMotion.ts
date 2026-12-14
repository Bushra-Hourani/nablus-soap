import {useEffect,useState} from 'react';
import {AccessibilityInfo,Platform} from 'react-native';
export function useReducedMotion(){
 const [reduced,setReduced]=useState(true);
 useEffect(()=>{let live=true;const media=Platform.OS==='web'?window.matchMedia('(prefers-reduced-motion: reduce)'):null;void AccessibilityInfo.isReduceMotionEnabled().then(v=>{if(live)setReduced(media?media.matches:v);});const listener=AccessibilityInfo.addEventListener('reduceMotionChanged',setReduced);const update=()=>setReduced(!!media?.matches);if(media){update();media.addEventListener('change',update);}return()=>{live=false;listener.remove();media?.removeEventListener('change',update);};},[]);
 return reduced;
}
