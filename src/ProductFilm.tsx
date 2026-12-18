import React,{useEffect,useRef,useState} from 'react';
import {ActivityIndicator,Image,Pressable,StyleSheet,Text,View} from './localizedNative';
import {useVideoPlayer,VideoView} from 'expo-video';
import {Icon} from './ui';

const source=require('../assets/products/catalog/collection-film-landscape.mp4');
const poster=require('../assets/products/catalog/collection-film-landscape-poster.jpg');
function Player({ar,onRetry}:{ar:boolean;onRetry:()=>void}){
 const [status,setStatus]=useState('loading');
 const started=useRef(false),player=useVideoPlayer(source,p=>{p.loop=false;p.muted=true;});
 useEffect(()=>{const update=(value:string)=>{setStatus(value);if(value==='readyToPlay'&&!started.current){started.current=true;player.play();}};update(player.status);const subscription=player.addListener('statusChange',e=>update(e.status));return()=>subscription.remove();},[player]);
 return <>
  <VideoView testID="collection-film-player" player={player} nativeControls playsInline contentFit="contain" fullscreenOptions={{enable:true}} style={f.media}/>
  {status==='loading'&&<View pointerEvents="none" style={f.loading}><ActivityIndicator color="#fff"/></View>}
  {status==='error'&&<View style={f.loading}><Text style={f.error}>{ar?'تعذّر تشغيل الفيديو.':'The video could not be played.'}</Text><Pressable accessibilityRole="button" onPress={onRetry} style={f.retry}><Text style={f.error}>{ar?'حاول مجدداً':'Try again'}</Text></Pressable></View>}
 </>;
}
export default function ProductFilm({ar}:{ar:boolean}){
 const [active,setActive]=useState(false);
 return <View testID="collection-film" style={f.frame}>
  {active?<Player ar={ar} onRetry={()=>setActive(false)}/>:<>
   <Image source={poster} accessibilityLabel={ar?'عرض منتجات صابون نابلس':'Nablus soap product showcase'} resizeMode="contain" style={f.media}/>
   <Pressable accessibilityRole="button" accessibilityLabel={ar?'شاهد فيديو المنتجات':'Play product film'} onPress={()=>setActive(true)} style={f.cover}>
    <View style={f.play}><Icon name="play" size={24} color="#fffdf4"/></View>
    <Text style={f.caption}>{ar?'شاهد المجموعة':'WATCH THE COLLECTION'}</Text>
   </Pressable>
  </>}
 </View>;
}
const f=StyleSheet.create({media:{...StyleSheet.absoluteFillObject,width:'100%',height:'100%'},frame:{width:'100%',aspectRatio:16/9,overflow:'hidden',borderRadius:14,backgroundColor:'#182f25',boxShadow:'0 16px 40px #253e2925'},cover:{...StyleSheet.absoluteFillObject,alignItems:'center',justifyContent:'center',backgroundColor:'#17362220'},play:{height:62,width:62,borderRadius:32,alignItems:'center',justifyContent:'center',paddingLeft:3,backgroundColor:'#244c3cee',borderWidth:1,borderColor:'#fff9'},caption:{position:'absolute',bottom:16,color:'#fff',fontSize:9,letterSpacing:1,backgroundColor:'#244c3ce8',paddingHorizontal:10,paddingVertical:8,borderRadius:4},loading:{...StyleSheet.absoluteFillObject,alignItems:'center',justifyContent:'center',backgroundColor:'#18382bea',gap:15,padding:15},error:{color:'#fff',fontSize:12,textAlign:'center',lineHeight:20},retry:{borderWidth:1,borderColor:'#fff8',padding:10,borderRadius:5}});
