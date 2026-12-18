import React from 'react';
import {View,Text,StyleSheet} from './localizedNative';
import {Design} from './catalog';
import {C,Soap} from './ui';

export default function GiftVisual({design,compact=false,ar=false}:{design:Design;compact?:boolean;ar?:boolean}){
 const palette=design.gift?.palette||[design.color,'#f5edda','#284d3d'];
 return <View testID="gift-design-visual" style={[a.scene,{height:compact?210:300,backgroundColor:palette[1]}]}>
  <View style={[a.halo,{width:compact?170:255,height:compact?170:255,borderRadius:150,backgroundColor:palette[0]+'30'}]}/>
  <View style={[a.box,{width:compact?125:180,height:compact?160:220,backgroundColor:palette[1],right:compact?'9%':'11%'}]}>
   <View style={[a.ribbonVertical,{backgroundColor:palette[2]}]}/><View style={[a.ribbonHorizontal,{backgroundColor:palette[2]}]}/>
   <Text style={[a.brand,{fontSize:compact?10:15,color:C.green}]}>NABLUS</Text>
   <Text localize={false} numberOfLines={1} style={[a.signature,{fontSize:compact?9:12,color:C.green}]}>{design.stamp}</Text>
   <Text style={[a.boxCaption,{fontSize:compact?6:8,color:C.green}]}>{ar?'صُمّمت لك':'MADE PERSONAL'}</Text>
  </View>
  <View style={[a.soap,{left:compact?'8%':'10%',top:compact?70:100}]}><Soap color={design.color} shape={design.shape} stamp={design.stamp} size={compact?125:185}/></View>
 </View>;
}
const a=StyleSheet.create({scene:{position:'relative',width:'100%',overflow:'hidden',borderRadius:12,alignItems:'center',justifyContent:'center'},halo:{position:'absolute',left:'9%'},box:{position:'absolute',top:25,borderWidth:1,borderColor:'#b9ac8e55',borderRadius:8,transform:[{rotate:'9deg'}],alignItems:'center',boxShadow:'6px 14px 24px #243e321a'},ribbonVertical:{width:20,height:'100%',position:'absolute',left:'58%',opacity:.85},ribbonHorizontal:{height:24,width:'100%',position:'absolute',top:'57%',opacity:.85},brand:{fontFamily:'Georgia',letterSpacing:3,marginTop:26},signature:{position:'absolute',bottom:27,fontFamily:'Georgia'},boxCaption:{position:'absolute',bottom:12,letterSpacing:1},soap:{position:'absolute',zIndex:2}});
