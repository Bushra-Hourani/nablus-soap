import React,{useEffect,useRef,useState} from 'react';
import {ActivityIndicator,AccessibilityInfo,Animated,Modal,Platform,Pressable,ScrollView,StyleSheet,Text,useWindowDimensions,View} from './localizedNative';
import CinematicVideo from './CinematicVideo';
import type {CinematicVideoHandle} from './introMedia';
import {Icon} from './ui';
import {IntroCloseReason} from './introStorage';
import {useLanguage} from './Localization';
import {Language,languageOptions,languageNames} from './i18n';
import {getIntroCaption,getIntroSubtitleLanguage} from './introSubtitles';

type Props={ar:boolean;replay:boolean;onClose:(reason:IntroCloseReason)=>void;onLanguage:()=>void;onSelectLanguage?:(language:Language)=>void};
export default function CinematicIntro({ar,replay,onClose,onLanguage,onSelectLanguage}:Props){
 const language=useLanguage() as Language,[languagesOpen,setLanguagesOpen]=useState(false);
 const {width}=useWindowDimensions(),mobile=width<760,compact=width<1100,t=(a:string,e:string)=>ar?a:e;
 const [muted,setMuted]=useState(false),[captions,setCaptions]=useState(true);
 const film=useRef<CinematicVideoHandle>(null),[controlsWidth,setControlsWidth]=useState(320);
 const [playing,setPlaying]=useState(true),[ready,setReady]=useState(false),[error,setError]=useState(false);
 const [time,setTime]=useState(0),[duration,setDuration]=useState(0);
 const caption=getIntroCaption(language,time);
 const opacity=useRef(new Animated.Value(1)).current,closing=useRef(false),reduceMotion=useRef(false);
 const closeCallback=useRef(onClose);closeCallback.current=onClose;
 const finish=(reason:IntroCloseReason='skipped')=>{
  if(closing.current)return;closing.current=true;setPlaying(false);setMuted(true);
  Animated.timing(opacity,{toValue:0,duration:reduceMotion.current?0:420,useNativeDriver:Platform.OS!=='web'}).start(()=>closeCallback.current(reason));
 };
 const finishRef=useRef(finish);finishRef.current=finish;
 useEffect(()=>{
  let live=true;void AccessibilityInfo.isReduceMotionEnabled().then(value=>{if(live)reduceMotion.current=value;});
  if(Platform.OS!=='web')return()=>{live=false;};
  const previous=document.activeElement as HTMLElement|null;
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();finishRef.current();}};
  document.addEventListener('keydown',key);
  const focus=setTimeout(()=>document.querySelector<HTMLElement>('[data-testid="intro-skip"]')?.focus(),100);
  return()=>{live=false;clearTimeout(focus);document.removeEventListener('keydown',key);previous?.focus();};
 },[]);
 const togglePlayback=()=>{if(playing)setPlaying(false);else{setPlaying(true);film.current?.play();}};
 const toggleSound=()=>{const next=!muted;setMuted(next);film.current?.setMuted(next);};
 const control=(id:string,label:string,icon:React.ComponentProps<typeof Icon>['name'],action:()=>void,active?:boolean,iconOnly=false)=><Pressable testID={id} accessibilityRole="button" accessibilityLabel={label} accessibilityState={active===undefined?undefined:{selected:active}} aria-pressed={active} onPress={()=>action()} style={({pressed})=>[v.control,iconOnly?{width:42,paddingHorizontal:0}:undefined,{backgroundColor:pressed?'#f4eedc35':'#182d23dc',borderColor:'#c8d0ae80'}]}><Icon name={icon} size={16} color="#f9f5e6"/>{!iconOnly&&<Text style={v.controlText}>{label}</Text>}</Pressable>;
 return <Modal visible transparent animationType="none" onRequestClose={()=>finish()} statusBarTranslucent presentationStyle="overFullScreen">
  <Animated.View testID="cinematic-intro" accessibilityViewIsModal style={[v.screen,{opacity}]}>
   <CinematicVideo ref={film} muted={muted} playing={playing} captions={captions} onTime={setTime} onDuration={setDuration} onPlaying={setPlaying} onMutedChange={setMuted} onReady={()=>setReady(true)} onError={()=>{setError(true);setReady(true);setPlaying(false);}} onEnd={()=>finish('completed')}/>
   {Platform.OS==='web'?<>
    {React.createElement('div',{'aria-hidden':true,style:{position:'absolute',top:0,left:0,right:0,height:260,pointerEvents:'none',background:'linear-gradient(180deg, rgba(10,24,19,.7), rgba(10,24,19,0))'}})}
    {React.createElement('div',{'aria-hidden':true,style:{position:'absolute',bottom:0,left:0,right:0,height:170,pointerEvents:'none',background:'linear-gradient(0deg, rgba(10,24,19,.85), rgba(10,24,19,0))'}})}
   </>:<><View pointerEvents="none" style={v.topShade}/><View pointerEvents="none" style={v.bottomShade}/></>}
   <View style={[v.top,{paddingHorizontal:mobile?18:40,paddingTop:mobile?30:34,flexWrap:mobile?'wrap':'nowrap'}]}>
    <View><Text style={v.brand}>NABLUS</Text><Text style={v.brandNote}>SOAP & STORIES</Text></View>
    <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
     {control('intro-language',onSelectLanguage?languageNames[language]:ar?'English':'العربية','globe',()=>onSelectLanguage?setLanguagesOpen(value=>!value):onLanguage())}
     {control('intro-skip',replay?t('إغلاق الفيلم','Close film'):t('تخطَّ المقدّمة','Skip intro'),ar?'arrow-left':'arrow-right',finish)}
    </View>
   </View>
   <View pointerEvents="none" style={[v.titleBlock,{top:width<380?160:mobile?111:118,left:mobile?22:50,right:mobile?22:50,alignItems:ar?'flex-end':'flex-start'}]}>
    <Text style={v.eyebrow}>{t('من نابلس، تبدأ الحكاية','FROM NABLUS, THE STORY BEGINS')}</Text>
    <Text accessibilityRole="header" testID="intro-headline" style={[v.title,{fontSize:mobile?30:48,lineHeight:mobile?45:65,textAlign:ar?'right':'left'}]}>{t('لكل صابونة حكاية','Every bar has a story.')}</Text>
   </View>
   {languagesOpen&&onSelectLanguage&&<View testID="intro-language-options" style={{position:'absolute',top:90,right:18,zIndex:10,maxHeight:'55%',width:220,borderRadius:8,backgroundColor:'#182d23f5',borderWidth:1,borderColor:'#c8d0ae80'}}><ScrollView>{languageOptions.map(option=><Pressable key={option.code} testID={`intro-language-${option.code}`} accessibilityRole="button" accessibilityState={{selected:language===option.code}} onPress={()=>{onSelectLanguage(option.code);setLanguagesOpen(false);}} style={{padding:12,backgroundColor:language===option.code?'#ffffff18':'transparent'}}><Text localize={false} style={{color:'#f9f5e6',fontSize:13}}>{languageNames[option.code]}</Text></Pressable>)}</ScrollView></View>}
   {!ready&&<View pointerEvents="none" style={v.loading}><ActivityIndicator color="#e5dfc3"/><Text style={v.note}>{t('نُحضّر لك الحكاية…','Preparing your story…')}</Text></View>}
   {error&&<View pointerEvents="box-none" style={v.loading}><Text style={[v.note,{maxWidth:310,textAlign:'center',lineHeight:25}]}>{t('تعذّر تشغيل الفيلم. يمكنك المتابعة إلى الموقع.','The film could not load. You can continue to the website.')}</Text>{control('intro-continue',t('الدخول إلى الموقع','Enter the website'),'arrow-right',()=>finish('unavailable'))}</View>}
   <View testID="intro-footer" style={[v.bottom,{paddingHorizontal:mobile?18:40,paddingBottom:mobile?24:14}]}>
    <View style={{flexDirection:'row',alignItems:'flex-end',gap:compact?10:12}}>
     <View testID="intro-controls" onLayout={event=>setControlsWidth(event.nativeEvent.layout.width)} style={{flexDirection:'row',gap:compact?6:8,flexWrap:'wrap',maxWidth:compact?138:'34%',flexShrink:0}}>
      {!error&&control('intro-sound',muted?t('تشغيل الصوت','Enable sound'):t('كتم الصوت','Mute sound'),muted?'volume-x':'volume-2',toggleSound,!muted,compact)}
      {control('intro-captions',captions?t('إخفاء الترجمة','Hide subtitles'):t('إظهار الترجمة','Show subtitles'),'type',()=>setCaptions(c=>!c),captions,compact)}
      {!error&&control('intro-play',playing?t('إيقاف مؤقت','Pause'):t('تشغيل الفيلم','Play film'),playing?'pause':'play',togglePlayback,playing,compact)}
     </View>
     <View pointerEvents="none" style={{flex:1,minWidth:0,minHeight:42,justifyContent:'flex-end'}}>
      {captions&&ready&&!error&&!!caption&&<View testID="intro-subtitles" style={v.subtitles}><Text localize={false} style={[v.subtitleText,compact?{fontSize:14,lineHeight:22,paddingHorizontal:8}:undefined,{writingDirection:getIntroSubtitleLanguage(language)==='ar'?'rtl':'ltr'}]}>{caption}</Text></View>}
     </View>
     {!compact&&<View pointerEvents="none" style={{width:controlsWidth,maxWidth:'34%',alignItems:'flex-end'}}><Text style={[v.note,{textAlign:'right'}]}>{t('حرفة تُروى. وحكاية تعيش.','A craft remembered. A story carried forward.')}</Text></View>}
    </View>
    <View accessibilityRole="progressbar" accessibilityLabel={t('تقدّم الفيلم','Film progress')} accessibilityValue={{min:0,max:100,now:Math.round(duration?time/duration*100:0)}} style={v.progress}><View style={[v.progressFill,{width:`${Math.min(100,duration?time/duration*100:0)}%`}]}/></View>
   </View>
  </Animated.View>
 </Modal>;
}
const v=StyleSheet.create({
 screen:{flex:1,backgroundColor:'#101b15',overflow:'hidden'},topShade:{position:'absolute',top:0,left:0,right:0,height:220,backgroundColor:'#0c1c1b35'},bottomShade:{position:'absolute',bottom:0,left:0,right:0,height:100,backgroundColor:'#0c1c1b80'},top:{position:'absolute',top:0,left:0,right:0,flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:10},brand:{fontFamily:'Georgia',fontSize:20,letterSpacing:3,color:'#faf1dc'},brandNote:{fontSize:7,letterSpacing:2,color:'#e0dfc3',marginTop:5},titleBlock:{position:'absolute'},eyebrow:{fontSize:9,letterSpacing:1.5,lineHeight:20,color:'#e7e2c9'},title:{fontFamily:Platform.OS==='web'?'Georgia':undefined,color:'#fff9e9',marginTop:6,textShadowColor:'#000b',textShadowOffset:{width:0,height:2},textShadowRadius:10},bottom:{position:'absolute',bottom:0,left:0,right:0,gap:10},controls:{flexDirection:'row',gap:16,alignItems:'center',flexWrap:'wrap'},control:{minHeight:42,paddingVertical:11,paddingHorizontal:12,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7,borderWidth:1,borderRadius:5},controlText:{color:'#f9f5e6',fontSize:11,lineHeight:16},note:{fontSize:11,color:'#e5e3cf'},progress:{height:2,backgroundColor:'#eee5c840',width:'100%',overflow:'hidden'},progressFill:{height:2,backgroundColor:'#d3c69c'},loading:{...StyleSheet.absoluteFillObject,alignItems:'center',justifyContent:'center',gap:18},subtitles:{width:'100%',alignItems:'center'},subtitleText:{color:'#fff',backgroundColor:'#101b15eb',fontSize:16,lineHeight:25,textAlign:'center',paddingHorizontal:16,paddingVertical:8,borderRadius:5,maxWidth:800,writingDirection:'ltr'},
});
