import React from 'react';
import Svg,{Path,Ellipse} from 'react-native-svg';

// Decorative vector mark: scales cleanly in the launcher, header and small links.
export default function OliveBranchIcon({size=26}:{size?:number}){
  return <Svg width={size} height={size} viewBox="0 0 32 32" accessible={false} aria-hidden={true}>
    <Path d="M7 27C13 22 20 13 26 5" stroke="#e2e7b5" strokeWidth="1.7" strokeLinecap="round" fill="none"/>
    <Ellipse cx="12" cy="12" rx="3.1" ry="7.2" rotation="-38" origin="12, 12" fill="#b6c986"/>
    <Ellipse cx="22" cy="16" rx="3.1" ry="7.3" rotation="44" origin="22, 16" fill="#c6d59b"/>
    <Ellipse cx="14" cy="24" rx="3.8" ry="5" rotation="-24" origin="14, 24" fill="#bca75d"/>
    <Path d="M12 21L10 18" stroke="#d9deb0" strokeWidth="1.2" strokeLinecap="round"/>
  </Svg>;
}
