import React,{useEffect,useRef} from 'react';
import {Animated,Easing,Image,Platform,Pressable,StyleSheet,Text,useWindowDimensions,View} from './localizedNative';
import Svg,{Ellipse,Path} from 'react-native-svg';
import {Product,photos} from './catalog';
import {getRefreshedProductImage} from './productImages';
import {useTranslate} from './Localization';
import {Icon} from './ui';
import HoverCard from './HoverCard';
import {useReducedMotion} from './useReducedMotion';

type Props={ar:boolean;products:Product[];name:(p:Product)=>string;onProduct:(p:Product)=>void;onExplore:()=>void;children:React.ReactNode};

// A decorative olive sprig; it carries no product or health claims.
function OliveSprig(){
 return <Svg width="172" height="250" viewBox="0 0 172 250" accessible={false}>
  <Path d="M27 238C54 192 69 145 98 98C112 75 125 52 141 18" fill="none" stroke="#AD9863" strokeWidth="1.2"/>
  <Path d="M60 169C27 173 14 146 16 123C43 126 61 142 60 169ZM76 140C99 143 121 130 129 106C102 104 83 117 76 140ZM94 103C64 103 52 80 54 58C79 61 96 78 94 103ZM112 73C135 74 153 58 157 36C133 38 116 50 112 73ZM133 35C117 24 119 8 125 0C139 9 142 22 133 35Z" fill="#7C8963" fillOpacity=".17" stroke="#7C8963" strokeOpacity=".48" strokeWidth=".7"/>
  <Ellipse cx="55" cy="190" rx="7" ry="11" rotation="28" origin="55,190" fill="#AC9965" fillOpacity=".5"/>
  <Ellipse cx="69" cy="182" rx="6" ry="9" rotation="28" origin="69,182" fill="#7C8963" fillOpacity=".32"/>
 </Svg>;
}

export default function CollectionHero({ar,products,name,onProduct,onExplore,children}:Props){
 const {width}=useWindowDimensions(),t=useTranslate(),reduced=useReducedMotion();
 const wide=width>=1180,mobile=width<760,sideWidth=(Math.min(width,1300)-64-640-48)/2;
 const featured=['lavender','fig'].map(id=>products.find(p=>p.id===id)).filter((p):p is Product=>!!p&&!!photos[p.id]);
 const drift=useRef(new Animated.Value(0)).current;
 useEffect(()=>{
  if(reduced){drift.setValue(0);return;}
  const motion=Animated.loop(Animated.sequence([
   Animated.timing(drift,{toValue:1,duration:3400,easing:Easing.inOut(Easing.sin),useNativeDriver:Platform.OS!=='web'}),
   Animated.timing(drift,{toValue:0,duration:3400,easing:Easing.inOut(Easing.sin),useNativeDriver:Platform.OS!=='web'}),
  ]));motion.start();return()=>motion.stop();
 },[drift,reduced]);
 const align={textAlign:ar?'right':'left'} as const,row={flexDirection:ar?'row-reverse':'row'} as const;
 const copy=<View testID="collection-hero-copy" style={[h.copy,wide?{width:sideWidth}:h.copyStack]}>
  <View style={[h.eyebrow,row]}><View style={h.goldRule}/><Text localize={false} style={[h.eyebrowText,ar&&{letterSpacing:0}]}>{t('The Nablus collection')}</Text></View>
  <Text testID="collection-hero-title" localize={false} accessibilityRole="header" style={[h.title,align,{fontSize:mobile?40:wide?42:48,lineHeight:ar?60:mobile?46:50,fontFamily:ar?'NablusDisplayAr':Platform.OS==='web'?'Georgia, "Times New Roman", serif':'Georgia',letterSpacing:ar?0:-1.4}]}>{t('A little heritage.\nAn everyday ritual.')}</Text>
  <Text testID="collection-hero-introduction" localize={false} style={[h.introduction,align]}>{t('Discover olive-oil soaps, botanical ingredients and thoughtful gifts. A collection rooted in Nablus, ready to become part of your day.')}</Text>
  <Pressable testID="collection-hero-explore" accessibilityRole="button" accessibilityLabel={t('Explore products')} onPress={onExplore} style={state=>[h.explore,row,(state.pressed||(state as {hovered?:boolean}).hovered)&&h.exploreHover]}>
   <Text localize={false} style={h.exploreText}>{t('Explore products')}</Text><Icon name={ar?'arrow-left':'arrow-right'} size={17} color="#FBF8EF"/>
  </Pressable>
 </View>;
 return <View nativeID="collection-editorial-hero" testID="collection-editorial-hero" style={h.hero}>
  {Platform.OS==='web'&&React.createElement('style',null,`
   #collection-editorial-hero{isolation:isolate;background:radial-gradient(ellipse at 48% 55%,rgba(199,185,139,.16),transparent 58%)}
   #collection-editorial-hero [role=button]{transition:background-color .25s ease,border-color .25s ease,box-shadow .25s ease}
   #collection-editorial-hero [role=button]:focus-visible{outline:2px solid #9B8045;outline-offset:4px}
   @media(prefers-reduced-motion:reduce){#collection-editorial-hero [role=button]{transition:none}}
  `)}
  <View style={[h.masthead,row]}>
   <Text localize={false} style={h.mastheadText}>{t('Objects with a story')}</Text>
   <View style={h.mastheadRule}/><Text localize={false} style={h.brand}>NABLUS</Text>
  </View>
  <View pointerEvents="none" accessible={false} style={[h.botanical,wide?{right:-20,top:8}:{right:0,top:25},!wide&&{opacity:.45}]}><OliveSprig/></View>
  <View testID="collection-hero-layout" style={[h.layout,{flexDirection:wide?'row-reverse':'column',gap:wide?24:30}]}>
   {copy}
   <View testID="collection-hero-media" style={[h.media,wide&&{width:640}]}>
    <View pointerEvents="none" accessible={false} style={h.mediaHalo}/>
    {children}
    <View style={[h.filmCaption,row]}><View style={h.captionDot}/><Text localize={false} style={h.captionText}>{t('A glimpse into our collection')}</Text><View style={h.captionRule}/></View>
   </View>
   <View testID="collection-hero-featured" style={[h.featured,wide?{width:sideWidth}:h.featuredStack]}>
    <Text localize={false} style={[h.featuredLabel,align]}>{t('Selected for you')}</Text>
    <View style={[{gap:wide?20:16},wide?{flexDirection:'column'}:{flexDirection:ar?'row-reverse':'row'}]}>
     {featured.map((p,i)=><Animated.View key={p.id} style={{width:wide?'100%':featured.length===1?'100%':'47.5%',transform:[{translateY:drift.interpolate({inputRange:[0,1],outputRange:i===0?[0,-5]:[-4,1]})},{rotate:wide?(i===0?'-2deg':'2deg'):'0deg'}]}}>
      <HoverCard testID={`collection-hero-product-${p.id}`} label={`${t('Explore this soap')}: ${name(p)}`} onPress={()=>onProduct(p)} rtl={ar} width="100%" index={i} compact preserveMedia={!!getRefreshedProductImage(p)} mediaHeight={wide?122:mobile?136:170} title={name(p)} titleLocalize={false} note={t('Explore this soap')}
       media={<Image source={getRefreshedProductImage(p)?.source||photos[p.id]} accessibilityLabel={name(p)} resizeMode="contain" style={h.productImage}/>}/>
     </Animated.View>)}
    </View>
   </View>
  </View>
  <View style={[h.closing,row]}><View style={h.closingRule}/><View style={h.diamond}/><View style={h.closingRule}/></View>
 </View>;
}

const h=StyleSheet.create({
 hero:{position:'relative',paddingTop:6,paddingBottom:8,backgroundColor:'#F8F6EE'},
 masthead:{alignItems:'center',gap:18,marginBottom:38},mastheadText:{fontSize:11,lineHeight:18,letterSpacing:1.1,color:'#68735B'},mastheadRule:{flex:1,height:1,backgroundColor:'#DDD7C5'},brand:{fontFamily:'Georgia',fontSize:11,letterSpacing:3,color:'#8E7B51'},
 botanical:{position:'absolute',opacity:.65,zIndex:-1},layout:{alignItems:'center',justifyContent:'center'},
 copy:{gap:21,minWidth:0},copyStack:{width:'100%',maxWidth:640},eyebrow:{alignItems:'center',gap:9},goldRule:{width:20,height:1,backgroundColor:'#AC925A'},eyebrowText:{flexShrink:1,fontSize:10,lineHeight:17,letterSpacing:1,color:'#7A6B49'},
 title:{color:'#293F30',fontWeight:'400'},introduction:{fontSize:14,lineHeight:25,color:'#68715F'},
 explore:{minHeight:50,borderRadius:99,paddingHorizontal:20,paddingVertical:13,gap:13,alignItems:'center',justifyContent:'space-between',backgroundColor:'#2D4735',alignSelf:'stretch'},exploreHover:{backgroundColor:'#435E41'},exploreText:{fontSize:13,lineHeight:20,color:'#FBF8EF',fontWeight:'600',flexShrink:1},
 media:{width:'100%',maxWidth:640,position:'relative'},mediaHalo:{position:'absolute',top:-16,bottom:36,left:-10,right:-10,borderWidth:1,borderColor:'#D8CDB0',borderRadius:22,transform:[{rotate:'-1.4deg'}]},
 filmCaption:{alignItems:'center',gap:9,paddingTop:18,paddingHorizontal:3},captionDot:{width:5,height:5,borderRadius:3,backgroundColor:'#9E894D'},captionText:{flexShrink:1,fontSize:11,lineHeight:19,color:'#74745F'},captionRule:{flex:1,height:1,backgroundColor:'#DCD6C5'},
 featured:{gap:16,minWidth:0},featuredStack:{width:'100%',maxWidth:640},featuredLabel:{fontSize:10,lineHeight:17,letterSpacing:1,color:'#74745F'},productImage:{width:'100%',height:'100%'},
 closing:{alignItems:'center',gap:14,marginTop:42},closingRule:{height:1,flex:1,backgroundColor:'#DCD6C5'},diamond:{width:5,height:5,backgroundColor:'#AC925A',transform:[{rotate:'45deg'}]},
});
