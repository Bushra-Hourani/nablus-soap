import {useLanguage,useTranslate} from './Localization';
import React,{useEffect,useRef,useState} from 'react';
import {View,Text,Pressable,Platform,Linking,StyleSheet,useWindowDimensions} from './localizedNative';
import {DISPLAY} from './displayFont';
import {Button,C,Icon} from './ui';

export const FACTORY_COORDINATES='32.181132,35.348698';
export const FACTORY_MAP_URL='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(FACTORY_COORDINATES);
export const FACTORY_DIRECTIONS_URL='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(FACTORY_COORDINATES)+'&travelmode=driving';
const osm='https://www.openstreetmap.org/export/embed.html?bbox=35.330698%2C32.169132%2C35.366698%2C32.193132&layer=mapnik&marker='+encodeURIComponent(FACTORY_COORDINATES);

export default function FactoryMap({ar}:{ar:boolean}){
 const language=useLanguage(),translate=useTranslate();
 const mobile=useWindowDimensions().width<760,t=(a:string,e:string)=>ar?a:e,row={flexDirection:ar?'row-reverse':'row'} as const,align={textAlign:ar?'right':'left'} as const;
 const [provider,setProvider]=useState<'google'|'osm'>('google'),[loaded,setLoaded]=useState(false),[slow,setSlow]=useState(false),[linkError,setLinkError]=useState(false);
 const loadedRef=useRef(false);
 useEffect(()=>{loadedRef.current=false;setLoaded(false);setSlow(false);const timer=setTimeout(()=>{if(!loadedRef.current)setSlow(true);},12000);return()=>clearTimeout(timer);},[provider,language]);
 const open=(url:string)=>{setLinkError(false);void Linking.openURL(url).catch(()=>setLinkError(true));};
 const src=provider==='google'?`https://maps.google.com/maps?q=${encodeURIComponent(FACTORY_COORDINATES)}&z=16&hl=${language==='zh'?'zh-CN':language}&t=m&output=embed`:osm;
 return <View testID="factory-section" style={[v.section,{marginHorizontal:mobile?18:36,padding:mobile?20:32}]}>
  <View style={[row,{gap:14,alignItems:'center'}]}><View style={v.pin}><Icon name="map-pin" size={24}/></View><View style={{flex:1}}><Text style={[v.kicker,align]}>{t('هنا تبدأ الحكاية','WHERE THE STORY BEGINS')}</Text><Text accessibilityRole="header" style={[v.title,align]}>{t('اعثر على مصنعنا','Find our factory')}</Text></View></View>
  <Text style={[v.address,align]}>{t('المنطقة الصناعية في بيت فوريك، نابلس، فلسطين','Beit Furik Industrial Area, Nablus, Palestine')}</Text>
  <View style={[row,{gap:10,flexWrap:'wrap',alignItems:'center',marginBottom:16}]}>
   {(['google','osm'] as const).map(id=><Pressable key={id} testID={`factory-provider-${id}`} accessibilityRole="button" accessibilityState={{selected:provider===id}} accessibilityLabel={id==='google'?'Google Maps':'OpenStreetMap'} onPress={()=>setProvider(id)} style={[v.provider,provider===id&&v.selected]}><Text style={{color:provider===id?'#fff':C.green,fontSize:12}}>{id==='google'?'Google Maps':'OpenStreetMap'}</Text></Pressable>)}
   <Text style={[v.hint,align,{flexGrow:1}]}>{t('كبّر الخريطة واستكشف الشوارع للوصول إلينا.','Zoom in and explore the streets to find us.')}</Text>
  </View>
  {Platform.OS==='web'?<View testID="factory-interactive-map" style={[v.frame,{height:mobile?340:440}]}>{React.createElement('iframe',{
   key:provider+language,src,title:translate(t('خريطة موقع مصنع صابون نابلس التفاعلية','Interactive Nablus Soap factory location map')),width:'100%',height:'100%',allowFullScreen:true,referrerPolicy:'no-referrer-when-downgrade',
   style:{border:0,display:'block',width:'100%',height:'100%'},
   onLoad:()=>{loadedRef.current=true;setLoaded(true);setSlow(false);},onError:()=>{if(provider==='google')setProvider('osm');else setSlow(true);},
  })}</View>:<View style={v.native}><Icon name="map-pin" size={36}/><Text style={v.address}>{t('افتح الخريطة التفاعلية للوصول إلى المصنع.','Open the interactive map to find the factory.')}</Text></View>}
  {Platform.OS==='web'&&!loaded&&!slow&&<Text accessibilityLiveRegion="polite" style={[v.hint,align]}>{t('جارٍ تحميل الخريطة التفاعلية…','Loading the interactive map…')}</Text>}
  {Platform.OS==='web'&&<Text style={[v.hint,align,{marginTop:12}]}>{slow?t('تأخر تحميل الخريطة. جرّب مزوّد الخريطة الآخر أو افتح خرائط Google.','The map is taking a while. Try the other map provider or open Google Maps.'):t('إذا لم تظهر الخريطة، اختر OpenStreetMap أعلاه.','If the map does not appear, choose OpenStreetMap above.')}</Text>}
  <View style={[row,{gap:12,flexWrap:'wrap',marginTop:22}]}><Button title={t('افتح في خرائط Google','Open in Google Maps')} icon="external-link" onPress={()=>open(FACTORY_MAP_URL)}/><Button title={t('احصل على اتجاهات القيادة','Get Driving Directions')} secondary icon="navigation" onPress={()=>open(FACTORY_DIRECTIONS_URL)}/></View>
  {linkError&&<Text accessibilityLiveRegion="polite" style={[v.hint,align]}>{t('تعذّر فتح الرابط. حاول مجدداً.','Unable to open the link. Please try again.')}</Text>}
 </View>;
}
const v=StyleSheet.create({section:{backgroundColor:'#fffdf6',borderRadius:20,borderWidth:1,borderColor:'#dedfcf',marginBottom:40},pin:{width:52,height:52,borderRadius:26,backgroundColor:'#e9eddf',alignItems:'center',justifyContent:'center'},kicker:{fontSize:9,letterSpacing:1.5,color:C.olive,lineHeight:20},title:{fontFamily:DISPLAY,fontSize:30,lineHeight:42,color:C.green},address:{fontSize:14,lineHeight:26,color:C.green,marginTop:16,marginBottom:20},provider:{borderWidth:1,borderColor:'#cdd4bf',borderRadius:22,paddingHorizontal:16,paddingVertical:10},selected:{backgroundColor:C.green,borderColor:C.green},hint:{fontSize:11,lineHeight:21,color:C.olive},frame:{borderRadius:14,overflow:'hidden',backgroundColor:'#e6eadc'},native:{padding:28,backgroundColor:'#e9eddf',borderRadius:14,alignItems:'center'}});
