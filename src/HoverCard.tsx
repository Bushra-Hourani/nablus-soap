import React,{useEffect,useRef,useState} from 'react';
import {View,Text,Pressable,Animated,Platform,StyleSheet,Easing} from './localizedNative';
import {Icon} from './ui';
import {DISPLAY} from './displayFont';
import {useReducedMotion} from './useReducedMotion';

// Collection card shared by the catalog and the ingredient varieties.
// Hover (or keyboard focus) lifts the card, deepens its shadow, slowly zooms the picture,
// draws a short rule under the title and fills the arrow. On touch, a press gently scales it down.
const P={ink:'#22382B',olive:'#8A9849',grey:'#646E5A',cream:'#F3EFE3',card:'#FBF9F2',sand:'#EFE9DA',line:'#DCD5C1',lineHot:'#C9C2AA'};
const native=Platform.OS!=='web';

type Props={
 testID:string;label:string;onPress:()=>void;rtl:boolean;width:`${number}%`;index:number;
 media:React.ReactNode;mediaHeight:number;
 badge?:string;tag?:string;title:string;note:string;dot?:string;
 titleLocalize?:boolean;
 /** Keep illustration text/logos unobstructed: no zoom; labels and favorites below the image. */
 preserveMedia?:boolean;
 /** Smaller caption for two-column phone layouts. */
 compact?:boolean;
 /** Extra control laid over the picture (bottom corner), kept outside the card button. */
 corner?:React.ReactNode;
};

export default function HoverCard({testID,label,onPress,rtl,width,index,media,mediaHeight,badge,tag,title,note,dot,titleLocalize=true,compact=false,corner,preserveMedia=false}:Props){
 const reduced=useReducedMotion(),ref=useRef<View>(null);
 const enter=useRef(new Animated.Value(0)).current,hover=useRef(new Animated.Value(0)).current,press=useRef(new Animated.Value(0)).current;
 const [hot,setHot]=useState(false);
 const run=(v:Animated.Value,to:number,duration:number,delay=0)=>Animated.timing(v,{toValue:to,duration,delay,easing:Easing.out(Easing.cubic),useNativeDriver:native});

 useEffect(()=>{
  if(reduced){enter.setValue(1);return;}
  let animation:Animated.CompositeAnimation|undefined,observer:IntersectionObserver|undefined;
  const reveal=()=>{animation=run(enter,1,560,(index%3)*90);animation.start();};
  if(Platform.OS==='web'&&typeof IntersectionObserver!=='undefined'){
   enter.setValue(0);
   observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){reveal();observer?.disconnect();}},{threshold:.08});
   const node=ref.current as unknown as Element|null;if(node)observer.observe(node);else reveal();
  }else reveal();
  return()=>{animation?.stop();observer?.disconnect();};
 },[reduced,index]);

 const highlight=(on:boolean)=>{setHot(on);if(reduced){hover.setValue(on?1:0);return;}run(hover,on?1:0,on?420:320).start();};
 const pressed=(on:boolean)=>{if(!reduced)run(press,on?1:0,on?110:220).start();};

 const lift=Animated.add(enter.interpolate({inputRange:[0,1],outputRange:[22,0]}),hover.interpolate({inputRange:[0,1],outputRange:[0,-7]}));
 const zoom=hover.interpolate({inputRange:[0,1],outputRange:[1,preserveMedia?1:1.07]});
 const squeeze=press.interpolate({inputRange:[0,1],outputRange:[1,.975]});
 const rule=hover.interpolate({inputRange:[0,1],outputRange:[rtl?40:-40,0]});
 const nudge=hover.interpolate({inputRange:[0,1],outputRange:[0,rtl?-3:3]}),rise=hover.interpolate({inputRange:[0,1],outputRange:[0,-3]});
 const row={flexDirection:rtl?'row-reverse':'row'} as const,align={textAlign:rtl?'right':'left'} as const;

 return <Animated.View ref={ref} testID={testID} style={{width,opacity:enter,transform:[{translateY:lift},{scale:squeeze}]}}>
  <Animated.View pointerEvents="none" style={[s.shadow,{opacity:hover}]}/>
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} onHoverIn={()=>highlight(true)} onHoverOut={()=>highlight(false)} onFocus={()=>highlight(true)} onBlur={()=>highlight(false)} onPressIn={()=>pressed(true)} onPressOut={()=>pressed(false)} style={[s.card,hot&&{borderColor:P.lineHot}]}>
   <View style={[s.media,{height:mediaHeight}]}>
    <Animated.View style={[StyleSheet.absoluteFill,{transform:[{scale:zoom}]}]}>{media}</Animated.View>
    {!!badge&&<View style={[s.badge,rtl?{right:14}:{left:14}]}><Text localize={false} style={s.badgeText}>{badge}</Text></View>}
    {!!tag&&!preserveMedia&&<View style={[s.tag,rtl?{left:14}:{right:14}]}><Text style={s.tagText}>{tag}</Text></View>}
   </View>
   {!!tag&&preserveMedia&&<View testID={`${testID}-image-label`} style={[s.imageLabel,rtl?{paddingLeft:64}:{paddingRight:64}]}><Text style={[s.imageLabelText,align]}>{tag}</Text></View>}
   <View style={[s.caption,row,compact&&s.captionCompact]}>
    <View style={{flex:1,minWidth:0,gap:8}}>
     <Text localize={titleLocalize} numberOfLines={2} style={[s.title,align,compact&&s.titleCompact]}>{title}</Text>
     <View style={[s.ruleTrack,rtl?{alignSelf:'flex-end'}:{alignSelf:'flex-start'}]}><Animated.View style={[s.rule,{transform:[{translateX:rule}]}]}/></View>
     <View style={[row,{alignItems:'center',gap:8}]}>{!!dot&&<View style={[s.dot,{backgroundColor:dot}]}/>}<Text style={[s.note,align,rtl&&{letterSpacing:0,fontSize:13}]}>{note}</Text></View>
    </View>
    <View style={[s.arrow,compact&&s.arrowCompact]}>
     <Animated.View style={[s.arrowFill,{opacity:hover,transform:[{scale:hover.interpolate({inputRange:[0,1],outputRange:[.4,1]})}]}]}/>
     <Animated.View style={{transform:[{translateX:nudge},{translateY:rise}]}}>
      <Animated.View style={{opacity:hover.interpolate({inputRange:[0,1],outputRange:[1,0]})}}><Icon name={rtl?'arrow-up-left':'arrow-up-right'} size={17} color={P.ink}/></Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill,{opacity:hover}]}><Icon name={rtl?'arrow-up-left':'arrow-up-right'} size={17} color={P.cream}/></Animated.View>
     </Animated.View>
    </View>
   </View>
  </Pressable>
  {!!corner&&<View style={[s.corner,{top:preserveMedia?mediaHeight+6:mediaHeight-54},rtl?{left:12}:{right:12}]}>{corner}</View>}
 </Animated.View>;
}

const s=StyleSheet.create({
 shadow:{position:'absolute',top:10,left:8,right:8,bottom:0,borderRadius:18,backgroundColor:'#ffffff',
  ...(Platform.OS==='web'?{boxShadow:'0 30px 50px -18px rgba(34,56,43,.42)'}:{shadowColor:'#22382B',shadowOpacity:.28,shadowRadius:24,shadowOffset:{width:0,height:18},elevation:10})},
 card:{borderRadius:18,overflow:'hidden',backgroundColor:P.card,borderWidth:1,borderColor:P.line},
 media:{backgroundColor:P.sand,overflow:'hidden',position:'relative'},
 badge:{position:'absolute',top:14,paddingHorizontal:11,paddingVertical:5,borderRadius:99,backgroundColor:'rgba(251,249,242,.94)'},
 badgeText:{fontFamily:DISPLAY,fontSize:16,lineHeight:20,color:P.olive},
 tag:{position:'absolute',top:14,maxWidth:'60%',paddingHorizontal:11,paddingVertical:6,borderRadius:99,backgroundColor:'rgba(34,56,43,.82)'},
 tagText:{fontSize:11,lineHeight:15,color:P.cream,fontWeight:'500'},
 imageLabel:{minHeight:54,paddingVertical:10,paddingHorizontal:14,justifyContent:'center'},imageLabelText:{fontSize:11,lineHeight:17,color:P.grey},
 caption:{paddingHorizontal:20,paddingTop:18,paddingBottom:20,alignItems:'center',gap:14},captionCompact:{paddingHorizontal:13,paddingTop:13,paddingBottom:14,gap:8,alignItems:'flex-end'},titleCompact:{fontSize:15,lineHeight:20},arrowCompact:{width:34,height:34,borderRadius:17},
 title:{fontSize:18,lineHeight:25,color:P.ink,fontWeight:'600'},
 ruleTrack:{width:40,height:2,overflow:'hidden',borderRadius:2},
 rule:{width:40,height:2,backgroundColor:P.olive},
 note:{fontSize:11,lineHeight:16,letterSpacing:1.2,color:P.grey,fontWeight:'500',flexShrink:1},
 dot:{width:8,height:8,borderRadius:4},
 arrow:{width:44,height:44,borderRadius:22,borderWidth:1.4,borderColor:P.ink,alignItems:'center',justifyContent:'center',overflow:'hidden'},
 corner:{position:'absolute',zIndex:2},
 arrowFill:{position:'absolute',top:-1,left:-1,right:-1,bottom:-1,borderRadius:22,backgroundColor:P.ink},
});
