import React,{useEffect,useRef} from 'react';
import {Asset} from 'expo-asset';
import {CinematicVideoProps,introFilm,introPoster,introSubtitles} from './introMedia';

export default function CinematicVideo(props:CinematicVideoProps){
 const video=useRef<HTMLVideoElement>(null),track=useRef<HTMLTrackElement>(null);
 const callbacks=useRef(props);callbacks.current=props;
 const playWhenVisible=()=>{if(!document.hidden&&callbacks.current.playing)void video.current?.play().catch(()=>callbacks.current.onPlaying(false));};
 useEffect(()=>{const element=video.current;if(!element)return;element.muted=props.muted;},[props.muted]);
 useEffect(()=>{const element=video.current;if(!element)return;if(props.playing)playWhenVisible();else element.pause();},[props.playing]);
 useEffect(()=>{
  const visibility=()=>{if(document.hidden)video.current?.pause();else playWhenVisible();};
  document.addEventListener('visibilitychange',visibility);visibility();
  return()=>document.removeEventListener('visibilitychange',visibility);
 },[]);
 const updateCaption=()=>{
  const textTrack=track.current?.track;if(!textTrack)return;
  callbacks.current.onCaption(Array.from(textTrack.activeCues||[]).map(c=>(c as VTTCue).text).join('\n'));
 };
 useEffect(()=>{
  const element=video.current,trackElement=track.current,textTrack=trackElement?.track;if(!element||!trackElement||!textTrack)return;
  // React does not consistently forward <track>'s non-bubbling load event.
  // Subscribe directly and suppress native cues in favor of the readable bottom overlay.
  textTrack.mode='hidden';textTrack.addEventListener('cuechange',updateCaption);trackElement.addEventListener('load',updateCaption);updateCaption();
  return()=>{element.pause();textTrack.removeEventListener('cuechange',updateCaption);trackElement.removeEventListener('load',updateCaption);};
 },[]);
 return <video ref={video} data-testid="cinematic-video" src={Asset.fromModule(introFilm).uri}
  poster={Asset.fromModule(introPoster).uri} muted={props.muted} playsInline preload="auto"
  aria-label="Nablus: every bar has a story" tabIndex={-1} disablePictureInPicture
  style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'contain',background:'#101b15'}}
  onLoadedMetadata={()=>props.onDuration(video.current?.duration||0)}
  onCanPlay={()=>{props.onReady();playWhenVisible();}}
  onPlaying={()=>{if(document.hidden)video.current?.pause();else props.onPlaying(true);}} onPause={()=>{if(!document.hidden)props.onPlaying(false);}}
  onTimeUpdate={()=>{props.onTime(video.current?.currentTime||0);updateCaption();}} onSeeked={updateCaption} onError={props.onError} onEnded={props.onEnd}>
  <track ref={track} kind="subtitles" src={Asset.fromModule(introSubtitles).uri} srcLang="en" label="English" default/>
 </video>;
}
