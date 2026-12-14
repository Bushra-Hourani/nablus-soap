import {useEffect,useState,RefObject} from 'react';
import {AppState,Platform,View} from 'react-native';
export function useOnScreen(ref:RefObject<View|null>){
 const [inView,setInView]=useState(true),[active,setActive]=useState(true);
 useEffect(()=>{const app=AppState.addEventListener('change',state=>setActive(state==='active'));if(Platform.OS!=='web')return()=>app.remove();const visibility=()=>setActive(document.visibilityState!=='hidden');visibility();document.addEventListener('visibilitychange',visibility);const observer=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(entries=>setInView(entries[0]?.isIntersecting??true),{threshold:.02}):null;const node=ref.current as unknown as Element|null;if(node)observer?.observe(node);return()=>{app.remove();document.removeEventListener('visibilitychange',visibility);observer?.disconnect();};},[ref]);
 return inView&&active;
}
