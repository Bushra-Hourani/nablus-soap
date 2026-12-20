import React,{useEffect,useId,useRef,useState} from 'react';
import {Image,Platform,Pressable,StyleSheet,Text,View,useWindowDimensions} from './localizedNative';
import {DISPLAY} from './displayFont';
import Svg,{Circle,ClipPath,Defs,Ellipse,G,Image as SvgImage,LinearGradient,Path,RadialGradient,Rect,Stop} from 'react-native-svg';
import {Product,photos} from './catalog';
import {getRefreshedProductImage} from './productImages';
import {Language} from './i18n';
import {productDescription,productName} from './localizedContent';
import {useReducedMotion} from './useReducedMotion';
import {Icon} from './ui';

type Variety='mint'|'lavender'|'fig'|'lemon';
// Display crops trace only the soap in our existing, unmodified company photos.
// The original full photograph remains available on each product details page.
const varieties:Record<Variety,{background:string;accent:string;light:string;outline:string}>={
 mint:{background:'#193a2d',accent:'#bed09c',light:'#e0e9b9',outline:'M512 350L1005 350Q1085 350 1114 430Q1129 467 1124 575L1121 730Q1120 794 1042 807L527 811Q446 810 434 741L432 493Q431 410 477 373Q491 356 512 350Z'},
 lavender:{background:'#30362f',accent:'#c9b9db',light:'#eee1ed',outline:'M549 329L1017 327Q1094 327 1130 388Q1147 412 1146 477L1146 695Q1147 779 1069 786L529 788Q448 788 437 720L434 465Q433 383 493 350Q516 336 549 329Z'},
 fig:{background:'#3a302b',accent:'#d9ad98',light:'#efd9c0',outline:'M554 337L1024 337Q1102 340 1127 413Q1138 446 1134 503L1134 702Q1131 780 1062 788L530 791Q450 791 446 716L445 477Q443 402 485 367Q512 343 554 337Z'},
 lemon:{background:'#34402a',accent:'#e1cf80',light:'#f4e9b5',outline:'M561 337L1029 336Q1103 340 1137 411Q1154 443 1151 511L1151 702Q1149 781 1073 790L549 791Q467 790 460 722L457 474Q455 400 509 360Q530 344 561 337Z'},
};
const order=Object.keys(varieties) as Variety[];
type Props={products:Product[];language:Language;headline:string;intro:string;customHeadline:boolean;customIntro:boolean;onWorkshop:()=>void;onGift:()=>void;onProduct:(p:Product)=>void};

export default function SoapShowcase({products,language,headline,intro,customHeadline,customIntro,onWorkshop,onGift,onProduct}:Props){
 const {width}=useWindowDimensions(),mobile=width<760,ar=language==='ar',reduced=useReducedMotion();
 const available=order.map(id=>products.find(p=>p.id===id&&p.active)).filter((p):p is Product=>!!p);
 const [selection,setSelection]=useState('mint');
 const product=available.find(p=>p.id===selection)||available[0],variety=(product?.id||'mint') as Variety,theme=varieties[variety];
 const row={flexDirection:ar?'row-reverse':'row'} as const,align={textAlign:ar?'right':'left'} as const;
 const tabs=useRef<View>(null),t=(a:string,e:string)=>ar?a:e;
 useEffect(()=>{
  if(Platform.OS!=='web')return;
  const node=tabs.current as unknown as HTMLElement|null;if(!node)return;
  const keys=(event:KeyboardEvent)=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
   const buttons=Array.from(node.querySelectorAll<HTMLElement>('[role="tab"]')),index=buttons.indexOf(document.activeElement as HTMLElement);
   if(index<0)return;event.preventDefault();
   const step=(event.key==='ArrowRight'?1:-1)*(ar?-1:1),next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+step+buttons.length)%buttons.length;
   buttons[next]?.click();buttons[next]?.focus();
  };
  node.addEventListener('keydown',keys);return()=>node.removeEventListener('keydown',keys);
 },[ar]);
 const picker=<View style={[s.picker,!mobile&&row,mobile&&{padding:19}]}>
  <View style={{gap:5,minWidth:0,flexShrink:1}}><Text style={[s.pickerKicker,align]}>NABLUS / SOAP & STORIES</Text><Text style={[s.pickerTitle,align]}>Choose your ingredient</Text></View>
  <View ref={tabs} accessibilityRole="tablist" accessibilityLabel="Choose your ingredient" testID="showcase-ingredients" style={[row,s.tabs,mobile&&{width:'100%'}]}>
   {available.map((item,index)=>{const active=item.id===product?.id,palette=varieties[item.id as Variety];return <Pressable key={item.id} testID={`showcase-select-${item.id}`} nativeID={`showcase-tab-${item.id}`} accessibilityRole="tab" accessibilityLabel={productName(item,language)} accessibilityState={{selected:active}} aria-selected={active} aria-controls="showcase-product-panel" tabIndex={active?0:-1} onPress={()=>setSelection(item.id)} style={[row,s.tab,mobile&&{width:'47%',flexGrow:1},active&&{backgroundColor:palette.light,borderColor:palette.light}]}>
    <View style={[s.tabDot,{backgroundColor:palette.accent},active&&{borderColor:'#526446'}]}><Botanical kind={item.id as Variety} small/></View><Text localize={false} style={[s.tabName,active&&{color:'#283d2c'}]}>{productName(item,language)}</Text><Text style={[s.tabNumber,active&&{color:'#526446'}]}>{String(index+1).padStart(2,'0')}</Text>
   </Pressable>;})}
  </View>
 </View>;
 const info=product&&<View testID="showcase-product-info" nativeID="showcase-product-panel" aria-labelledby={`showcase-tab-${product.id}`} style={[s.info,row]}>
  <View style={{flex:1,minWidth:0}}><Text style={[s.infoKicker,align]}>{t('من مجموعة نابلس','From the Nablus collection')}</Text><Text localize={false} accessibilityLiveRegion="polite" testID="showcase-product-name" style={[s.productName,align,{color:theme.light}]}>{productName(product,language)}</Text><Text style={[s.family,align]}>{productDescription(product,language)||product.family}</Text></View>
  <Pressable testID="showcase-product-details" accessibilityRole="button" accessibilityLabel="Explore this soap" onPress={()=>onProduct(product)} style={[s.details,{borderColor:theme.accent}]}><Icon name={ar?'arrow-up-left':'arrow-up-right'} color={theme.light} size={22}/><Text style={[s.detailsText,{color:theme.light}]}>Explore this soap</Text></Pressable>
 </View>;
 const actions=<View style={{gap:12}}>
  <Pressable testID="hero-create-soap" accessibilityRole="button" accessibilityLabel={t('اصنع صابونتك','Create Your Own Soap')} onPress={onWorkshop} style={[row,s.primary,ar&&{alignSelf:'flex-end'}]}><Text style={s.primaryText}>{t('اصنع صابونتك','Create Your Own Soap')}</Text><Icon name={ar?'arrow-left':'arrow-right'} size={18} color="#2c3f2c"/></Pressable>
  <Pressable testID="discover-gift-designer" accessibilityRole="button" accessibilityLabel="Open gift designer" onPress={onGift} style={[row,s.gift,ar&&{alignSelf:'flex-end'}]}><Icon name="zap" color="#d2c99f" size={14}/><Text style={s.giftText}>{t('أو تخيّلها مع AI','Or imagine it with AI')}</Text></Pressable>
 </View>;
 return <View testID="discover-hero" style={[s.hero,{backgroundColor:theme.background},mobile&&{marginHorizontal:12,borderRadius:25}]}>
  {Platform.OS==='web'&&React.createElement('style',null,css)}
  <View testID="showcase-ambient" pointerEvents="none" aria-hidden style={[s.ambient,{backgroundColor:theme.accent}]}/>
  <View style={[s.main,!mobile&&row,mobile&&{padding:22,paddingBottom:10}]}>
   <View style={[s.copy,!mobile&&{width:'36%'},mobile&&{width:'100%'}]}>
    <View style={[row,s.eyebrow]}><View style={[s.goldRule,{backgroundColor:theme.accent}]}/><Text style={[s.kicker,{color:theme.accent}]}>{t('من الجذور، على ذوقك.','ROOTED IN CRAFT. SHAPED BY YOU.')}</Text></View>
    <Text localize={!customHeadline} testID="hero-title" accessibilityRole="header" style={[s.title,align,{fontSize:mobile?35:width<1100?43:57,lineHeight:mobile?47:width<1100?56:71},ar&&{letterSpacing:0}]}>{headline}</Text>
    {!mobile&&<><Text localize={!customIntro} style={[s.body,align]}>{intro}</Text>{actions}<View style={[row,s.signature]}><Icon name="feather" color={theme.accent} size={17}/><Text style={s.signatureText}>{t('زيت زيتون. حرفة. لمستك.','Olive oil. A craft. Your signature.')}</Text></View></>}
   </View>
   <View style={[s.stageColumn,!mobile&&{width:'62%'},mobile&&{width:'100%'}]}>
    <View testID="showcase-stage" style={[s.stage,{height:mobile?(width<360?255:285):width<1100?430:475}]}>
     <View testID="showcase-light" pointerEvents="none" aria-hidden style={[s.stageGlow,{backgroundColor:theme.accent}]}/>
     <Text localize={false} pointerEvents="none" aria-hidden style={[s.ghostName,{fontSize:mobile?67:105,color:theme.light}]}>{product?productName(product,language):'NABLUS'}</Text>
     <View testID="showcase-ground-shadow" pointerEvents="none" aria-hidden style={s.groundShadow}/>
     <View testID="showcase-oil-back" pointerEvents="none" aria-hidden style={StyleSheet.absoluteFill}><OilSculpture/></View>
     <StageLayers variety={variety} product={product} language={language} reduced={reduced}/>
     <View testID="showcase-oil-front" pointerEvents="none" aria-hidden style={StyleSheet.absoluteFill}><OilSculpture front/></View>
     <View style={[row,s.oilLabel,ar?{right:0}:{left:0}]}><Icon name="droplet" color="#dbc379" size={14}/><Text style={s.oilLabelText}>Olive oil</Text><View style={s.oilRule}/></View>
    </View>
    {!mobile&&info}
   </View>
  </View>
  {picker}
  {mobile&&<View style={{paddingHorizontal:22,paddingBottom:22}}>{info}</View>}
  {mobile&&<View style={s.mobileBody}><Text localize={!customIntro} style={[s.body,align,{marginTop:0}]}>{intro}</Text>{actions}<View style={[row,s.signature]}><Icon name="feather" color={theme.accent} size={17}/><Text style={s.signatureText}>{t('زيت زيتون. حرفة. لمستك.','Olive oil. A craft. Your signature.')}</Text></View></View>}
 </View>;
}

function StageLayers({variety,product,language,reduced}:{variety:Variety;product?:Product;language:Language;reduced:boolean}){
 const [layers,setLayers]=useState([{variety,product,leaving:false}]);
 useEffect(()=>{
  setLayers(current=>reduced?[{variety,product,leaving:false}]:current.at(-1)?.variety===variety?[{variety,product,leaving:false}]:[{...current[current.length-1],leaving:true},{variety,product,leaving:false}]);
  const timer=setTimeout(()=>setLayers([{variety,product,leaving:false}]),720);return()=>clearTimeout(timer);
 },[variety,product,reduced]);
 return <>{layers.map(layer=><View key={layer.variety} testID={layer.leaving?'showcase-layer-exit':'showcase-layer-current'} pointerEvents="none" aria-hidden={layer.leaving} style={StyleSheet.absoluteFill}>
  <View testID="showcase-botanical-back" aria-hidden style={s.botanicalBack}><Botanical kind={layer.variety}/></View>
  <View testID="showcase-bar-motion" style={s.barMotion}><View testID="showcase-bar-photo" style={s.barPhoto}>{layer.product&&<SoapPhoto product={layer.product} variety={layer.variety} language={language}/>}</View></View>
  <View testID="showcase-botanical-front" aria-hidden style={s.botanicalFront}><Botanical kind={layer.variety}/></View>
 </View>)}</>;
}

function SoapPhoto({product,variety,language}:{product:Product;variety:Variety;language:Language}){
 const id='soap-crop-'+useId().replace(/\W/g,'');
 const shared=getRefreshedProductImage(product);
 if(shared)return <Image testID={`showcase-photo-${product.id}`} source={shared.source} resizeMode="contain" accessibilityLabel={productName(product,language)} style={{height:'100%',width:'100%',borderRadius:22}}/>;
 if(product.imageUrl)return <Image testID="showcase-custom-photo" source={{uri:product.imageUrl}} resizeMode="contain" accessibilityLabel={productName(product,language)} style={{height:'100%',width:'100%',borderRadius:22}}/>;
 return <Svg testID={`showcase-photo-${product.id}`} width="100%" height="100%" viewBox="415 315 755 540" accessible accessibilityLabel={productName(product,language)}>
  <Defs><ClipPath id={id}><Path d={varieties[variety].outline}/></ClipPath></Defs>
  <SvgImage href={photos[product.id]} x={0} y={0} width={1600} height={1600} clipPath={`url(#${id})`}/>
 </Svg>;
}

function OilSculpture({front=false}:{front?:boolean}){
 const id='liquid-gold-'+useId().replace(/\W/g,'');
 return <Svg width="100%" height="100%" viewBox="0 0 720 500" accessible={false}>
  <Defs>
   <LinearGradient id={id} x1="0" y1="0" x2="1" y2=".7"><Stop offset="0" stopColor="#725012"/><Stop offset=".18" stopColor="#f5dd83"/><Stop offset=".35" stopColor="#a67b21"/><Stop offset=".58" stopColor="#fff0a3"/><Stop offset=".72" stopColor="#c99730"/><Stop offset="1" stopColor="#705018"/></LinearGradient>
   <LinearGradient id={id+'glass'} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#fff4b6" stopOpacity=".85"/><Stop offset="1" stopColor="#c79728" stopOpacity=".05"/></LinearGradient>
   <RadialGradient id={id+'drop'} cx="35%" cy="25%" r="75%"><Stop offset="0" stopColor="#fff6c3"/><Stop offset=".25" stopColor="#e2b952"/><Stop offset=".8" stopColor="#a57213"/><Stop offset="1" stopColor="#f0d575"/></RadialGradient>
  </Defs>
  {front?<G>
   <Path d="M88 327C160 408 345 421 510 354C536 343 551 332 568 317C529 370 410 427 264 422C178 420 111 387 88 327Z" fill={`url(#${id})`} opacity=".95"/>
   <Path d="M112 361C210 428 412 404 528 348" stroke={`url(#${id}glass)`} strokeWidth={3} fill="none"/>
   <Path testID="showcase-oil-current" d="M113 362C211 429 412 404 528 348" stroke="#fff1ab" strokeOpacity=".65" strokeWidth={2} strokeDasharray="22 155" strokeLinecap="round" fill="none"/>
  </G>:<G>
   <Path d="M601 -12C571 38 646 70 623 132C604 179 578 210 600 271L607 275C591 214 623 183 634 138C655 72 588 38 609 -12Z" fill={`url(#${id})`} opacity=".83"/>
   <Path testID="showcase-oil-fall" d="M605 -10C582 39 652 75 628 135C610 180 586 215 603 268" stroke="#fff2ae" strokeWidth={2} strokeOpacity=".65" strokeDasharray="14 65" fill="none"/>
   <Path d="M145 285C76 168 162 59 319 48C459 35 624 96 630 221C639 317 559 370 519 385C602 325 623 252 597 185C564 100 449 78 343 81C213 84 122 154 145 285Z" fill={`url(#${id})`} opacity=".91"/>
   <Path d="M139 219C139 120 230 65 349 65C488 64 591 119 610 212" stroke={`url(#${id}glass)`} strokeWidth={5} strokeLinecap="round" fill="none"/>
   <Path d="M146 242C113 162 194 80 302 68" stroke="#fff2b0" strokeOpacity=".5" strokeWidth={1.6} fill="none"/>
   <G testID="showcase-oil-drop"><Path d="M588 76C591 92 608 103 605 119C601 138 574 136 572 119C570 104 585 91 588 76Z" fill={`url(#${id}drop)`}/><Ellipse cx={581} cy={113} rx={3} ry={7} fill="#fff8c5" opacity=".7"/></G>
   <Circle cx={158} cy={314} r={7} fill={`url(#${id}drop)`}/><Circle cx={542} cy={57} r={4} fill="#e6c76f"/>
  </G>}
 </Svg>;
}

// Botanical scene illustrations are decorative. Product identity always comes
// from the actual catalog record/photo; no benefits or medical claims are added.
function Botanical({kind,small=false}:{kind:Variety;small?:boolean}){
 const id='botanical-'+useId().replace(/\W/g,'');
 const leaf='M0 0C-25 -12 -54 -47 -33 -81L-25 -71L-23 -90L-13 -80L-7 -101L2 -90L14 -109L18 -93L32 -98L31 -80L47 -82L40 -62L50 -57C49 -24 24 -6 0 0Z';
 return <Svg width="100%" height="100%" viewBox={small?'0 0 180 180':'0 0 220 250'} accessible={false}>
  <Defs>
   <LinearGradient id={id+'leaf'} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#a8bd71"/><Stop offset=".43" stopColor="#65854e"/><Stop offset="1" stopColor="#264d33"/></LinearGradient>
   <LinearGradient id={id+'bloom'} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#e0c9eb"/><Stop offset=".5" stopColor="#a18ab5"/><Stop offset="1" stopColor="#61517c"/></LinearGradient>
   <RadialGradient id={id+'fig'} cx="30%" cy="25%" r="80%"><Stop offset="0" stopColor="#bea180"/><Stop offset=".35" stopColor="#7c525e"/><Stop offset="1" stopColor="#342631"/></RadialGradient>
   <RadialGradient id={id+'fruit'} cx="40%" cy="30%" r="75%"><Stop offset="0" stopColor={kind==='fig'?'#f0bc9d':'#f9eaaa'}/><Stop offset="1" stopColor={kind==='fig'?'#b96876':'#e7bb3c'}/></RadialGradient>
  </Defs>
  {kind==='mint'?<G transform={small?'translate(82 143) scale(.95)':'translate(108 211)'}>
   <Path d="M0 15Q-3 -66 12 -148" stroke="#6e8550" strokeWidth={5} fill="none"/>
   {[[-7,-34,-55,.9],[2,-69,24,.94],[6,-105,-30,.65]].map(([x,y,angle,scale],i)=><G key={i} transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}><Path d={leaf} fill={`url(#${id}leaf)`}/><Path d="M0 0L8 -90M1 -23L-22 -50M3 -39L-17 -71M5 -53L29 -78M2 -23L34 -52" stroke="#bed19a" strokeOpacity=".55" strokeWidth={1.5} fill="none"/></G>)}
  </G>:kind==='lavender'?<G transform={small?'translate(-16 -14) scale(.9)':'translate(0 0)'}>
   {[[-20,12,-16],[7,-9,10],[32,30,27]].map(([x,y,angle],i)=><G key={i} transform={`translate(${x} ${y}) rotate(${angle} 105 210)`}><Path d="M105 230Q118 135 112 53" stroke="#839365" strokeWidth={3} fill="none"/><Path d="M109 187Q70 157 79 142Q104 152 109 187M111 166Q144 132 147 118Q118 131 111 166" fill={`url(#${id}leaf)`}/>{Array.from({length:9},(_,j)=><G key={j} transform={`translate(${111+Math.sin(j)*3} ${48+j*11})`}><Ellipse cx={j%2?5:-5} cy={0} rx={8-j*.25} ry={11} transform={`rotate(${j%2?29:-29})`} fill={`url(#${id}bloom)`}/><Path d="M-3 -4L1 -7" stroke="#eee2ec" strokeOpacity=".65" strokeWidth={1.2}/></G>)}</G>)}
  </G>:kind==='fig'?<G transform={small?'translate(-10 -11) scale(.85)':'translate(0 0)'}>
   <Path d="M83 42C89 68 46 83 37 135C24 199 115 224 142 169C159 126 122 90 105 64L104 39Z" fill={`url(#${id}fig)`}/><Path d="M89 45L91 29L107 31L103 47" fill="#8b8b57"/>
   <G transform="rotate(21 139 149)"><Path d="M139 66C129 91 96 111 94 158C91 209 185 217 190 165C195 119 155 93 151 68Z" fill="#66404b"/><Path d="M141 79C126 105 105 123 104 159C104 197 178 204 180 163C183 129 154 106 147 81Z" fill={`url(#${id}fruit)`}/><Path d="M143 98Q142 151 143 185" stroke="#f0d9a3" strokeWidth={5} fill="none"/>{Array.from({length:32},(_,i)=><Ellipse key={i} cx={115+(i%6)*10+Math.sin(i)*2} cy={126+Math.floor(i/6)*12} rx={1.4} ry={2.5} transform={`rotate(${i*27} ${115+(i%6)*10} ${126+Math.floor(i/6)*12})`} fill="#f9ddae"/>)}</G>
   <Path d="M93 49Q135 8 174 35Q140 68 93 49Z" fill={`url(#${id}leaf)`}/>
  </G>:<G transform={small?'translate(-4 -15) scale(.9)':'translate(0 0)'}>
   <Ellipse cx={94} cy={120} rx={63} ry={76} transform="rotate(28 94 120)" fill="#c9aa37"/><Ellipse cx={90} cy={117} rx={61} ry={73} transform="rotate(28 90 117)" fill={`url(#${id}fruit)`}/>
   <Circle cx={139} cy={158} r={62} fill="#e1b833"/><Circle cx={139} cy={158} r={56} fill="#f6f0ca"/><Circle cx={139} cy={158} r={49} fill={`url(#${id}fruit)`}/>
   {Array.from({length:9},(_,i)=><Path key={i} d="M139 158L139 110Q158 112 169 124Z" transform={`rotate(${i*40} 139 158)`} fill="#f4d76a" stroke="#fff6d5" strokeWidth={2}/>)}</G>}
 </Svg>;
}

const s=StyleSheet.create({
 hero:{marginHorizontal:22,marginTop:18,marginBottom:28,borderRadius:30,position:'relative',overflow:'hidden'},ambient:{position:'absolute',width:600,height:600,borderRadius:310,top:-250,right:-250,opacity:.09},main:{paddingHorizontal:35,paddingTop:31,paddingBottom:25,gap:20,alignItems:'center'},copy:{minWidth:0,zIndex:2},eyebrow:{alignItems:'center',gap:10},goldRule:{width:22,height:1},kicker:{fontSize:9,lineHeight:18,letterSpacing:1.3,flexShrink:1},title:{fontFamily:DISPLAY,letterSpacing:-1.5,color:'#faf4e2',marginTop:20},body:{fontSize:13,lineHeight:26,color:'#d0d5bd',marginTop:22,marginBottom:23,maxWidth:430},primary:{alignSelf:'flex-start',alignItems:'center',justifyContent:'space-between',gap:20,paddingHorizontal:20,paddingVertical:16,borderRadius:30,backgroundColor:'#eee4bf',maxWidth:'100%'},primaryText:{fontSize:12,lineHeight:21,fontWeight:'600',color:'#2c3f2c',flexShrink:1},gift:{gap:8,alignItems:'center',paddingVertical:5,alignSelf:'flex-start'},giftText:{fontSize:11,lineHeight:21,color:'#d2c99f',flexShrink:1},signature:{gap:9,alignItems:'center',marginTop:28,paddingTop:17,borderTopWidth:1,borderTopColor:'#ffffff24'},signatureText:{fontSize:10,lineHeight:20,color:'#d0d5bd',flexShrink:1},
 stageColumn:{minWidth:0},stage:{position:'relative',width:'100%',justifyContent:'center',alignItems:'center'},stageGlow:{position:'absolute',width:'85%',height:'70%',borderRadius:230,opacity:.08},ghostName:{position:'absolute',top:'12%',fontFamily:'Georgia',opacity:.08,letterSpacing:-3,textAlign:'center',maxWidth:'100%'},groundShadow:{position:'absolute',bottom:'9%',left:'18%',width:'66%',height:30,borderRadius:100,backgroundColor:'#030f08',opacity:.65},barMotion:{position:'absolute',left:'5%',top:'12%',width:'88%',height:'71%',zIndex:2},barPhoto:{height:'100%',width:'100%',transform:[{rotate:'-13deg'}]},botanicalBack:{position:'absolute',right:'1%',top:'-4%',width:'29%',height:'51%',transform:[{rotate:'17deg'}]},botanicalFront:{position:'absolute',left:'-2%',bottom:'5%',width:'29%',height:'53%',zIndex:3,transform:[{rotate:'-26deg'}]},oilLabel:{position:'absolute',bottom:0,alignItems:'center',gap:8},oilLabelText:{fontSize:10,lineHeight:18,color:'#e4d6a3'},oilRule:{width:38,height:1,backgroundColor:'#b69d58'},
 info:{alignItems:'center',gap:20,paddingTop:18},infoKicker:{fontSize:9,lineHeight:18,color:'#d2c99f',letterSpacing:1.2},productName:{fontSize:34,lineHeight:44,fontFamily:'Georgia',marginTop:3},family:{fontSize:11,lineHeight:21,color:'#d0d5bd',marginTop:3},details:{paddingHorizontal:14,paddingVertical:11,borderWidth:1,borderRadius:20,gap:7,alignItems:'center',maxWidth:120},detailsText:{fontSize:10,lineHeight:18,textAlign:'center'},picker:{paddingHorizontal:35,paddingVertical:22,borderTopWidth:1,borderTopColor:'#ffffff25',backgroundColor:'#ffffff09',gap:22,alignItems:'center',justifyContent:'space-between'},pickerKicker:{fontSize:8,lineHeight:16,letterSpacing:1.5,color:'#c7cba9'},pickerTitle:{fontSize:18,lineHeight:28,fontFamily:'Georgia',color:'#f1e9ce'},tabs:{gap:10,flexWrap:'wrap',flexShrink:1},tab:{alignItems:'center',gap:10,paddingVertical:9,paddingHorizontal:13,minHeight:55,borderWidth:1,borderColor:'#ffffff38',borderRadius:16},tabDot:{height:33,width:33,borderRadius:18,borderWidth:1,borderColor:'#ffffff22',overflow:'hidden'},tabName:{fontSize:12,lineHeight:22,color:'#eee8d4',flexShrink:1},tabNumber:{fontSize:8,lineHeight:16,color:'#c7cba9'},mobileBody:{padding:22,borderTopWidth:1,borderTopColor:'#ffffff20'},
});
const css=`
[data-testid="discover-hero"]{transition:background-color .85s ease;background-image:radial-gradient(ellipse at 70% 30%,#ffffff08,transparent 70%)!important}
[data-testid="showcase-stage"]{perspective:1100px;--px:0;--py:0;isolation:isolate}
[data-testid="showcase-ambient"]{filter:blur(60px)}
[data-testid="showcase-light"]{filter:blur(36px)}
[data-testid="showcase-ground-shadow"]{filter:blur(13px);transform:rotate(-7deg);transition:opacity .6s ease}
[data-testid="showcase-bar-motion"]{filter:drop-shadow(10px 30px 12px #030f0866);transform-origin:50% 60%}
[data-testid="showcase-oil-back"]{filter:drop-shadow(0 12px 9px #090f0655);z-index:1}
[data-testid="showcase-oil-front"]{filter:drop-shadow(0 6px 4px #0c190f55);z-index:4}
[data-testid="showcase-botanical-back"],[data-testid="showcase-botanical-front"]{filter:drop-shadow(8px 15px 8px #05130955)}
[data-testid="showcase-layer-current"]{animation:showcase-enter .72s cubic-bezier(.2,.7,.25,1) both;z-index:2}
[data-testid="showcase-layer-exit"]{animation:showcase-exit .65s cubic-bezier(.2,.7,.25,1) both;z-index:1}
[data-testid="showcase-ingredients"] [role="tab"]{transition:background-color .4s ease,border-color .4s ease,transform .25s ease}
[data-testid="showcase-ingredients"] [role="tab"]:hover{transform:translateY(-3px);border-color:#e9dfba}
[data-testid="showcase-ingredients"] [role="tab"]:focus-visible{outline:2px solid #f3d783;outline-offset:4px}
[data-testid="showcase-product-details"]{transition:background-color .3s ease,transform .3s ease}
[data-testid="showcase-product-details"]:hover{background:#ffffff14;transform:translateY(-2px)}
[data-testid="discover-hero"] [data-testid="hero-create-soap"]:hover{background-color:#f8efce;color:#284d3d}
.discover-motion [data-testid="showcase-bar-motion"]{animation:showcase-levitate 6.4s ease-in-out infinite;animation-play-state:paused}
.discover-motion [data-testid="showcase-oil-back"]{animation:showcase-oil-sweep 8s ease-in-out infinite;animation-play-state:paused;transform-origin:50% 50%}
.discover-motion [data-testid="showcase-oil-front"]{animation:showcase-oil-front 8s ease-in-out infinite;animation-play-state:paused;transform-origin:50% 50%}
.discover-motion [data-testid="showcase-oil-drop"]{animation:showcase-drop 4.2s ease-in infinite;animation-play-state:paused}
.discover-motion [data-testid="showcase-oil-current"],.discover-motion [data-testid="showcase-oil-fall"]{animation:showcase-current 3.5s linear infinite;animation-play-state:paused}
.discover-motion [data-testid="showcase-botanical-back"]{animation:showcase-botanical-back 7.4s ease-in-out infinite;animation-play-state:paused}
.discover-motion [data-testid="showcase-botanical-front"]{animation:showcase-botanical-front 9.2s ease-in-out infinite;animation-play-state:paused}
.discover-motion [data-testid="showcase-ground-shadow"]{animation:showcase-shadow 6.4s ease-in-out infinite;animation-play-state:paused}
.discover-motion [data-testid="showcase-stage"].is-in-view [data-testid="showcase-bar-motion"],.discover-motion [data-testid="showcase-stage"].is-in-view [data-testid^="showcase-oil-"],.discover-motion [data-testid="showcase-stage"].is-in-view [data-testid^="showcase-botanical-"],.discover-motion [data-testid="showcase-stage"].is-in-view [data-testid="showcase-ground-shadow"]{animation-play-state:running}
.discover-background [data-testid="showcase-stage"] *,body:has([data-testid="cinematic-intro"]) [data-testid="showcase-stage"] *{animation-play-state:paused!important}
@keyframes showcase-levitate{0%,100%{transform:translate3d(calc(var(--px)*15px),calc(var(--py)*8px),30px) rotateX(calc(var(--py)*-4deg)) rotateY(calc(var(--px)*7deg)) rotate(-1deg)}50%{transform:translate3d(calc(var(--px)*15px),calc(var(--py)*8px - 20px),30px) rotateX(calc(var(--py)*-4deg)) rotateY(calc(var(--px)*7deg)) rotate(1.5deg)}}
@keyframes showcase-oil-sweep{0%,100%{transform:translate3d(calc(var(--px)*-10px),6px,0) rotate(-9deg) scale(.98)}50%{transform:translate3d(calc(var(--px)*-10px),-10px,0) rotate(7deg) scale(1.02)}}
@keyframes showcase-oil-front{0%,100%{transform:translate3d(0,3px,0) rotate(-6deg)}50%{transform:translate3d(0,-9px,0) rotate(6deg)}}
@keyframes showcase-botanical-back{0%,100%{transform:translate3d(calc(var(--px)*-12px),0,0) rotate(17deg)}50%{transform:translate3d(calc(var(--px)*-12px),-17px,0) rotate(29deg)}}
@keyframes showcase-botanical-front{0%,100%{transform:translate3d(calc(var(--px)*22px),0,0) rotate(-26deg)}50%{transform:translate3d(calc(var(--px)*22px),12px,0) rotate(-16deg)}}
@keyframes showcase-shadow{0%,100%{transform:rotate(-7deg) scale(1);opacity:.65}50%{transform:rotate(-7deg) scale(.8);opacity:.4}}
@keyframes showcase-drop{0%,20%{transform:translateY(-12px);opacity:0}35%{opacity:1}80%,100%{transform:translateY(92px);opacity:0}}
@keyframes showcase-current{to{stroke-dashoffset:-354}}
@keyframes showcase-enter{from{opacity:0;transform:translate3d(35px,15px,0) scale(.93) rotate(5deg)}to{opacity:1;transform:translateZ(0) scale(1) rotate(0)}}
@keyframes showcase-exit{to{opacity:0;transform:translate3d(-35px,-8px,0) scale(.97) rotate(-4deg)}}
@media(max-width:759px){[data-testid="showcase-stage"]{margin-top:5px}[data-testid="discover-hero"] [data-testid="hero-title"]{letter-spacing:-.7px!important}}
[data-testid="discover-hero"] [data-testid="hero-title"]:lang(ar),[data-testid="discover-hero"] [data-testid="hero-title"]:lang(ja),[data-testid="discover-hero"] [data-testid="hero-title"]:lang(zh),[data-testid="discover-hero"] [data-testid="hero-title"]:lang(ko){letter-spacing:0!important}
@media(prefers-reduced-motion:reduce){[data-testid="discover-hero"] *,[data-testid="discover-hero"]{animation:none!important;transition:none!important}[data-testid="showcase-layer-exit"]{display:none}}
`;
