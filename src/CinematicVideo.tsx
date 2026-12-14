import React,{useEffect,useRef} from 'react';
import {StyleSheet} from 'react-native';
import {useVideoPlayer,VideoView} from 'expo-video';
import {CinematicVideoProps,introFilm} from './introMedia';
import cues from '../assets/intro/subtitles.en.json';

/** Native counterpart. Cue data is generated from the same WebVTT used on the website. */
export default function CinematicVideo(props:CinematicVideoProps){
 const callbacks=useRef(props);callbacks.current=props;
 const player=useVideoPlayer(introFilm,p=>{p.muted=true;p.loop=false;p.timeUpdateEventInterval=.1;});
 useEffect(()=>{player.muted=props.muted;},[player,props.muted]);
 useEffect(()=>{if(props.playing)player.play();else player.pause();},[player,props.playing]);
 useEffect(()=>{
  const status=player.addListener('statusChange',e=>{if(e.status==='readyToPlay'){callbacks.current.onDuration(player.duration);callbacks.current.onReady();if(callbacks.current.playing)player.play();}else if(e.status==='error')callbacks.current.onError();});
  const time=player.addListener('timeUpdate',e=>{callbacks.current.onTime(e.currentTime);callbacks.current.onCaption(cues.filter(c=>e.currentTime>=c.start&&e.currentTime<c.end).map(c=>c.text).join('\n'));});
  const end=player.addListener('playToEnd',()=>callbacks.current.onEnd());
  return()=>{status.remove();time.remove();end.remove();};
 },[player]);
 return <VideoView testID="cinematic-video" player={player} nativeControls={false} playsInline contentFit="contain" style={StyleSheet.absoluteFillObject}/>;
}
