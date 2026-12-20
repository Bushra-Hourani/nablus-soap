import React from 'react';
import {View,Text,Pressable,StyleSheet,useWindowDimensions} from './localizedNative';
import {DISPLAY} from './displayFont';
import Svg,{Path,Circle} from 'react-native-svg';
import land from '../shared/world-land.json';
import {C,Icon} from './ui';

export default function WorldBanner({ar,onExplore,onFactory}:{ar:boolean;onExplore:()=>void;onFactory:()=>void}){
 const mobile=useWindowDimensions().width<760,t=(a:string,e:string)=>ar?a:e;
 const row={flexDirection:ar?'row-reverse':'row'} as const;
 return <View testID="world-banner" style={[v.banner,!mobile&&row,{marginHorizontal:mobile?20:36,padding:mobile?22:28}]}>
  <View style={[row,{alignItems:'center',gap:20,flex:1,minWidth:0}]}>
   {!mobile&&<View style={v.art}><Svg viewBox="0 0 1000 470" width={160} height={80} accessible={false}><Path d={land.path} fill="#b9c391" opacity={0.42}/><Path d="M598 171 Q400 -25 230 159 M598 171 Q752 30 880 192 M598 171 Q595 70 532 107" stroke="#d9c17f" strokeWidth={4} fill="none"/><Circle cx={598} cy={171} r={10} fill="#eed89c"/></Svg></View>}
   <View style={{flex:1,gap:8}}><Text style={[v.eyebrow,{textAlign:ar?'right':'left'}]}>{t('جذور فلسطينية، آفاق عالمية','PALESTINIAN ROOTS. WORLDWIDE CONNECTIONS.')}</Text><Text accessibilityRole="header" style={[v.title,{textAlign:ar?'right':'left'}]}>{t('من نابلس إلى العالم','From Nablus to the World')}</Text><Text style={[v.body,{textAlign:ar?'right':'left'}]}>{t('اكتشف وجهاتنا، وتعرّف إلى المكان الذي تبدأ منه الحكاية.','Explore our connections and find where the story begins.')}</Text></View>
  </View>
  <View style={[row,{gap:10,flexWrap:'wrap',alignItems:'center'}]}>
   <Pressable testID="world-banner-explore" accessibilityRole="button" accessibilityLabel={t('اكتشف انتشارنا','Explore our reach')} onPress={onExplore} style={[v.button,row]}><Text style={v.buttonText}>{t('اكتشف انتشارنا','Explore our reach')}</Text><Icon name={ar?'arrow-left':'arrow-right'} size={16} color={C.green}/></Pressable>
   <Pressable testID="world-banner-factory" accessibilityRole="button" accessibilityLabel={t('اعثر على مصنعنا','Find our factory')} onPress={onFactory} style={[v.button,v.outline,row]}><Icon name="map-pin" size={16} color="#eee9cf"/><Text style={[v.buttonText,{color:'#eee9cf'}]}>{t('اعثر على مصنعنا','Find our factory')}</Text></Pressable>
  </View>
 </View>;
}
const v=StyleSheet.create({banner:{backgroundColor:C.green,borderRadius:16,gap:26,alignItems:'center',marginBottom:24},art:{width:160,overflow:'hidden'},eyebrow:{fontSize:8,letterSpacing:1.4,color:'#c9cfac',lineHeight:16},title:{fontFamily:DISPLAY,fontSize:27,lineHeight:37,color:'#faf5e4'},body:{fontSize:11,lineHeight:21,color:'#d1d8bc'},button:{minHeight:46,paddingHorizontal:16,paddingVertical:12,borderRadius:24,backgroundColor:'#eee9cf',alignItems:'center',justifyContent:'center',gap:12},outline:{backgroundColor:'transparent',borderWidth:1,borderColor:'#8d9d7b'},buttonText:{fontSize:11,fontWeight:'600',color:C.green}});
