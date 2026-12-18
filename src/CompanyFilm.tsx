import React,{useEffect,useState} from 'react';
import {ActivityIndicator,Image,Pressable,StyleSheet,Text,View} from './localizedNative';
import {useVideoPlayer,VideoView} from 'expo-video';
import {C,Icon} from './ui';
import {photos} from './catalog';
import {bundledCompanyFilm} from './companyFilmMedia';
type Props={url?:string;ar:boolean;height:number};
export default function CompanyFilm({url,ar,height}:Props){
 const source=url?.trim()||bundledCompanyFilm;
 const [active,setActive]=useState(false),[error,setError]=useState(''),[loading,setLoading]=useState(false);
 const player=useVideoPlayer(source||null,instance=>{instance.loop=false;});
 const t=(a:string,e:string)=>ar?a:e;
 useEffect(()=>{
  player.pause();setActive(false);setError('');
  const status=player.addListener('statusChange',event=>{setLoading(event.status==='loading');if(event.status==='error'){setError(t('تعذّر تشغيل الفيديو. جرّب مرة أخرى.','The film could not be played. Please try again.'));setActive(false);}});
  const ended=player.addListener('playToEnd',()=>setActive(false));
  return()=>{status.remove();ended.remove();};
 },[player,ar]);
 const play=()=>{setError('');setActive(true);player.currentTime=0;player.play();};
 return <View testID="company-film" style={[f.frame,{height,backgroundColor:active?'#193b2d':'#e6e8db'}]}>
  {source&&<VideoView testID="company-film-player" player={player} nativeControls playsInline contentFit="contain" fullscreenOptions={{enable:true}} style={StyleSheet.absoluteFill}/>}
  {!active&&<Image source={photos['olive-oil']} resizeMode="contain" accessibilityLabel={t('صورة أصلية لمنتج زيت الزيتون من المصنع','Original factory olive-oil product photograph')} style={StyleSheet.absoluteFill}/>}
  {!active&&<View pointerEvents="none" style={f.shade}/>}
  {!active&&<View style={f.badge}><Icon name={source?'film':'camera'} size={12} color="#f3f5eb"/><Text style={f.badgeText}>{source?t('تعرّف على شركة صابون نابلس','MEET NABLUS SOAP COMPANY'):t('من مجموعة المصنع الأصلية','FROM THE FACTORY COLLECTION')}</Text></View>}
  {source&&!active&&<Pressable accessibilityRole="button" accessibilityLabel={t('شاهد فيديو الشركة','Play company introduction')} onPress={play} style={f.play}><Icon name="play" size={26} color="#f7f8ef"/></Pressable>}
  {source&&!active&&<View pointerEvents="none" style={f.caption}><Text style={f.title}>{t('من نابلس، تبدأ الحكاية.','The story begins in Nablus.')}</Text><Text style={f.sub}>{t('فيلم تعريفي قصير · اضغط للمشاهدة','A short company introduction · press play')}</Text></View>}
  {active&&loading&&<View pointerEvents="none" style={f.loader}><ActivityIndicator color="#fff"/></View>}
  {!!error&&<View accessibilityRole="alert" style={f.error}><Text style={f.errorText}>{error}</Text></View>}
 </View>;
}
const f=StyleSheet.create({frame:{width:'100%',borderRadius:12,overflow:'hidden',backgroundColor:'#193b2d'},shade:{...StyleSheet.absoluteFillObject,backgroundColor:'#173a2510'},badge:{position:'absolute',top:16,left:16,flexDirection:'row',gap:7,alignItems:'center',paddingHorizontal:10,paddingVertical:8,backgroundColor:'#264c3cde',borderRadius:5},badgeText:{fontSize:8,color:'#f2f5e8',letterSpacing:.5},play:{position:'absolute',top:'40%',left:'42%',width:66,height:66,borderRadius:34,backgroundColor:'#264c3ce6',borderWidth:1,borderColor:'#f1f3e780',justifyContent:'center',alignItems:'center',paddingLeft:4},caption:{position:'absolute',bottom:24,left:20,right:20,padding:14,borderRadius:7,backgroundColor:'#244b3bdf'},title:{color:'#f5f6ec',fontFamily:'Georgia',fontSize:21,lineHeight:29},sub:{color:'#dce4cc',fontSize:10,lineHeight:18,marginTop:6},loader:{...StyleSheet.absoluteFillObject,alignItems:'center',justifyContent:'center',backgroundColor:'#183c2e55'},error:{position:'absolute',bottom:8,left:10,right:10,padding:12,backgroundColor:'#fff7e9',borderRadius:7},errorText:{fontSize:11,lineHeight:20,color:'#815632'},});
