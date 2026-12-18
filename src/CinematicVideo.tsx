import React,{forwardRef,useEffect,useImperativeHandle,useRef} from 'react';
import {StyleSheet} from './localizedNative';
import {useVideoPlayer,VideoView} from 'expo-video';
import {CinematicVideoHandle,CinematicVideoProps,introFilm} from './introMedia';

/** The parent uses this clock with the same localized VTT cue mirrors as the website. */
export default forwardRef<CinematicVideoHandle,CinematicVideoProps>(function CinematicVideo(props,ref){
 const callbacks=useRef(props);callbacks.current=props;
 const player=useVideoPlayer(introFilm,p=>{p.muted=props.muted;p.loop=false;p.timeUpdateEventInterval=.1;});
 useImperativeHandle(ref,()=>({play:(muted?:boolean)=>{player.muted=muted??callbacks.current.muted;player.play();callbacks.current.onPlaying(true);},setMuted:(muted:boolean)=>{player.muted=muted;}}),[player]);
 useEffect(()=>{player.muted=props.muted;},[player,props.muted]);
 useEffect(()=>{if(props.playing)player.play();else player.pause();},[player,props.playing]);
 useEffect(()=>{
  const status=player.addListener('statusChange',e=>{if(e.status==='readyToPlay'){callbacks.current.onDuration(player.duration);callbacks.current.onReady();if(callbacks.current.playing)player.play();}else if(e.status==='error')callbacks.current.onError();});
  const time=player.addListener('timeUpdate',e=>callbacks.current.onTime(e.currentTime));
  const end=player.addListener('playToEnd',()=>callbacks.current.onEnd());
  return()=>{status.remove();time.remove();end.remove();};
 },[player]);
 return <VideoView testID="cinematic-video" player={player} nativeControls={false} playsInline contentFit="contain" style={StyleSheet.absoluteFillObject}/>;
});
