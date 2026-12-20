import React,{useEffect,useRef,useState} from 'react';
import {ActivityIndicator,Image,Pressable,StyleSheet,Text,View} from './localizedNative';
import {useVideoPlayer,VideoView} from 'expo-video';
import {Icon} from './ui';
import {useReducedMotion} from './useReducedMotion';

// Clearer cut of collection-film-landscape.mp4: only the picture area (x 612-1232, y 96-624),
// deblocked, denoised, upscaled 2x with Lanczos and lightly sharpened. The source stays in the repo.
const source=require('../assets/products/catalog/collection-film-hd.mp4');
const poster=require('../assets/products/catalog/collection-film-hd-poster.jpg');

// The original film carries a title panel and a slide counter around the picture; the HD cut
// already contains the picture only, so the clip is the whole 1240x1056 frame.
const FILM={w:1240,h:1056},CLIP={x:0,y:0,w:1240,h:1056};
const crop={position:'absolute' as const,width:`${FILM.w/CLIP.w*100}%` as const,height:`${FILM.h/CLIP.h*100}%` as const,left:`${-CLIP.x/CLIP.w*100}%` as const,top:`${-CLIP.y/CLIP.h*100}%` as const};
export const filmAspect=CLIP.w/CLIP.h;
type Crop=typeof crop|{position:'absolute';width:number;height:number;left:number;top:number};
/** Fit the complete picture inside the compact preview without cropping or magnifying it to cover. */
const fit=(W:number,H:number):Crop=>{const k=Math.min(W/CLIP.w,H/CLIP.h);return {position:'absolute',width:FILM.w*k,height:FILM.h*k,left:(W-CLIP.w*k)/2-CLIP.x*k,top:(H-CLIP.h*k)/2-CLIP.y*k};};

function Player({ar,autoPlay,onRetry,frame,fill}:{ar:boolean;autoPlay:boolean;onRetry:()=>void;frame:Crop;fill:boolean}){
 const [status,setStatus]=useState('loading'),[playing,setPlaying]=useState(autoPlay),[muted,setMuted]=useState(true);
 const started=useRef(false),player=useVideoPlayer(source,p=>{p.loop=true;p.muted=true;});
 useEffect(()=>{
  const update=(value:string)=>{setStatus(value);if(value==='readyToPlay'&&!started.current){started.current=true;player.play();setPlaying(true);}};
  update(player.status);
  const subscription=player.addListener('statusChange',e=>update(e.status));
  return()=>subscription.remove();
 },[player]);
 const toggle=()=>{if(playing){player.pause();setPlaying(false);}else{player.play();setPlaying(true);}};
 const sound=()=>{player.muted=!muted;setMuted(!muted);};
 return <>
  <VideoView testID="collection-film-player" player={player} nativeControls={false} playsInline contentFit="contain" fullscreenOptions={{enable:false}} style={frame}/>
  {status==='loading'&&<View pointerEvents="none" style={f.loading}><ActivityIndicator color="#fff"/></View>}
  {status==='error'&&<View style={f.loading}><Text style={f.error}>{ar?'تعذّر تشغيل الفيديو.':'The video could not be played.'}</Text><Pressable accessibilityRole="button" onPress={onRetry} style={f.retry}><Text style={f.error}>{ar?'حاول مجدداً':'Try again'}</Text></Pressable></View>}
  {status!=='error'&&<View style={[f.controls,fill&&{bottom:undefined,top:24},ar?{left:fill?28:16}:{right:fill?28:16}]}>
   <Pressable testID="collection-film-toggle" accessibilityRole="button" accessibilityLabel={playing?(ar?'إيقاف الفيديو مؤقتاً':'Pause video'):(ar?'تشغيل الفيديو':'Play video')} onPress={toggle} style={f.control}><Icon name={playing?'pause':'play'} size={17} color="#F3EFE3"/></Pressable>
   <Pressable testID="collection-film-sound" accessibilityRole="button" accessibilityLabel={muted?(ar?'تشغيل الصوت':'Unmute'):(ar?'كتم الصوت':'Mute')} onPress={sound} style={f.control}><Icon name={muted?'volume-x':'volume-2'} size={17} color="#F3EFE3"/></Pressable>
  </View>}
 </>;
}

export default function ProductFilm({ar,fill=false,height}:{ar:boolean;fill?:boolean;height?:number}){
 const reduced=useReducedMotion();
 const [active,setActive]=useState(false),[asked,setAsked]=useState(false),[size,setSize]=useState<{w:number;h:number}|null>(null);
 const frame:Crop=fill?(size?fit(size.w,size.h):{...crop,opacity:0} as Crop):crop;
 // Plays by itself, muted and looping; with reduced motion it waits for a tap.
 useEffect(()=>{if(!reduced)setActive(true);},[reduced]);
 return <View testID="collection-film" onLayout={fill?e=>{const {width:w,height:h}=e.nativeEvent.layout;setSize(s=>s&&s.w===w&&s.h===h?s:{w,h});}:undefined} style={fill?[f.fill,{height}]:f.frame}>
  {active||asked?<Player ar={ar} frame={frame} fill={fill} autoPlay onRetry={()=>{setActive(false);setAsked(false);}}/>:<>
   <Image source={poster} accessibilityLabel={ar?'عرض منتجات صابون نابلس':'Nablus soap product showcase'} resizeMode="contain" style={frame}/>
   <Pressable accessibilityRole="button" accessibilityLabel={ar?'شاهد فيديو المنتجات':'Play product film'} onPress={()=>setAsked(true)} style={f.cover}>
    <View style={f.play}><Icon name="play" size={26} color="#F3EFE3"/></View>
   </Pressable>
  </>}
 </View>;
}
const f=StyleSheet.create({
 fill:{width:'100%',overflow:'hidden',backgroundColor:'#E9D9C4',position:'relative'},
 frame:{width:'100%',aspectRatio:filmAspect,overflow:'hidden',borderRadius:24,backgroundColor:'#E9D9C4',position:'relative'},
 cover:{...StyleSheet.absoluteFillObject,alignItems:'center',justifyContent:'center'},
 play:{height:72,width:72,borderRadius:36,alignItems:'center',justifyContent:'center',paddingLeft:4,backgroundColor:'rgba(34,56,43,.88)'},
 // Keep the existing fixed-preview controls above the film.
 controls:{position:'absolute',bottom:16,flexDirection:'row',gap:8},
 control:{height:42,width:42,borderRadius:21,alignItems:'center',justifyContent:'center',backgroundColor:'rgba(34,56,43,.72)'},
 loading:{...StyleSheet.absoluteFillObject,alignItems:'center',justifyContent:'center',backgroundColor:'rgba(34,56,43,.35)',gap:15,padding:15},
 error:{color:'#fff',fontSize:13,textAlign:'center',lineHeight:20},
 retry:{borderWidth:1,borderColor:'#fff8',padding:10,borderRadius:99},
});
