import React from 'react';
import Svg,{Rect,Path,Circle,Ellipse} from 'react-native-svg';

export const gameColors:Record<string,string>={'olive-oil':'#92b978',lavender:'#b8a0d5',lemon:'#e9cc72',mint:'#80c8b1',honey:'#dca76a',pomegranate:'#d68d9e'};
export default function SoapGameToken({kind,color,size=56,power}:{kind:string;color:string;size?:number;power?:string}){
 const fill=gameColors[kind]||color;
 return <Svg width={size} height={size} viewBox="0 0 80 80" accessible={false}>
  <Ellipse cx="40" cy="70" rx="26" ry="5" fill="#263f32" opacity=".10"/>
  <Rect x="9" y="13" width="62" height="58" rx="17" fill={fill}/>
  <Rect x="9" y="7" width="62" height="58" rx="17" fill={fill} stroke="#ffffff" strokeOpacity=".6" strokeWidth="1.5"/>
  <Path d="M20 16 Q40 8 59 16" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" opacity=".4"/>
  {kind==='lemon'?<><Path d="M28 34 Q39 19 53 32 Q55 48 38 48 Q27 47 28 34Z" fill="#fff8db" opacity=".8"/><Path d="M44 26 Q45 19 54 22" fill="none" stroke="#5f8359" strokeWidth="3"/></>:kind==='lavender'?<><Path d="M40 49L40 25M40 40L31 31M40 43L49 33" stroke="#6d5a94" strokeWidth="3" strokeLinecap="round"/>{[[-6,0],[4,-7],[-5,-14],[5,5]].map(([x,y],i)=><Ellipse key={i} cx={40+x} cy={32+y} rx="4" ry="6" fill="#efe4ff"/>)}</>:kind==='honey'?<Path d="M40 22L53 29V43L40 50L27 43V29Z" stroke="#fff4d7" strokeWidth="4" fill="none"/>:kind==='pomegranate'?<><Path d="M33 27L31 20L40 23L49 20L47 27" fill="#894a64"/><Circle cx="40" cy="36" r="12" fill="#fff0ed" opacity=".8"/><Circle cx="36" cy="33" r="2" fill="#ad6378"/><Circle cx="44" cy="36" r="2" fill="#ad6378"/></>:<><Path d="M29 45Q27 24 51 23Q54 44 29 45Z" fill="#f1f7d9" opacity=".8"/><Path d="M29 47L47 28" stroke="#5b8050" strokeWidth="2.5" strokeLinecap="round"/></>}
  <Circle cx="30" cy="53" r="2" fill="#405344"/><Circle cx="50" cy="53" r="2" fill="#405344"/><Path d="M36 55Q40 59 44 55" stroke="#405344" strokeWidth="1.8" fill="none" strokeLinecap="round"/>
  {power&&<><Circle cx="64" cy="14" r="11" fill="#fff9e8" stroke="#bd9652" strokeWidth="1.5"/>{power==='row'?<Path d="M58 14H70M61 10L57 14L61 18M67 10L71 14L67 18" stroke="#bd9652" strokeWidth="2" fill="none"/>:<Path d="M64 6L66 12L72 14L66 16L64 22L62 16L56 14L62 12Z" fill="#bd9652"/>}</>}
 </Svg>;
}
