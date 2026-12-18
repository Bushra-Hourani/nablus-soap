import React,{forwardRef,useEffect,useImperativeHandle,useRef} from 'react';
import {Asset} from 'expo-asset';
import {CinematicVideoHandle,CinematicVideoProps,introFilm,introPoster} from './introMedia';
import {useLanguage,useTranslate} from './Localization';
import {getIntroSubtitleLanguage,introSubtitleTracks} from './introSubtitles';
import type {Language} from './i18n';

export default forwardRef<CinematicVideoHandle,CinematicVideoProps>(function CinematicVideo(props,ref){
 const translate=useTranslate(),language=getIntroSubtitleLanguage(useLanguage() as Language),subtitles=introSubtitleTracks[language];
 const video=useRef<HTMLVideoElement>(null),track=useRef<HTMLTrackElement>(null);
 const callbacks=useRef(props);callbacks.current=props;
 const playAttempt=useRef(0),playPending=useRef(false),pausedForVisibility=useRef(false);
 const mutedState=useRef(props.muted),restoreSound=useRef(false),manualMute=useRef(false);
 const syncMuted=(muted:boolean)=>{
  mutedState.current=muted;if(video.current)video.current.muted=muted;
  callbacks.current.onMutedChange?.(muted);
 };
 const requestPlay=(muted?:boolean)=>{
  const element=video.current;if(!element||document.hidden)return;
  if(muted===undefined&&playPending.current)return;
  if(muted!==undefined){restoreSound.current=false;syncMuted(muted);}
  const attemptedMuted=mutedState.current;element.muted=attemptedMuted;
  const attempt=++playAttempt.current;playPending.current=true;
  const failed=(error:DOMException)=>{
   if(!element.isConnected||attempt!==playAttempt.current||document.hidden||error.name==='AbortError')return;
   callbacks.current.onPlaying(false);
   if(error.name!=='NotAllowedError')callbacks.current.onError();
  };
  void element.play().catch((error:DOMException)=>{
   if(!element.isConnected||attempt!==playAttempt.current||document.hidden||error.name==='AbortError')return;
   if(error.name==='NotAllowedError'&&!attemptedMuted&&callbacks.current.playing){
    // Keep the same element, source and clock. Audio restrictions must not leave
    // the film paused: retry muted immediately, without changing play intent.
    restoreSound.current=!manualMute.current;syncMuted(true);
    return element.play().catch(failed);
   }
   failed(error);
  }).finally(()=>{if(attempt===playAttempt.current)playPending.current=false;});
 };
 useImperativeHandle(ref,()=>({
  play:(muted?:boolean)=>requestPlay(muted??(restoreSound.current?false:undefined)),
  setMuted:(muted:boolean)=>{manualMute.current=muted;restoreSound.current=false;syncMuted(muted);},
 }),[]);
 const playWhenVisible=()=>{if(!document.hidden&&callbacks.current.playing)requestPlay();};
 useEffect(()=>{mutedState.current=props.muted;const element=video.current;if(element)element.muted=props.muted;},[props.muted]);
 useEffect(()=>{const element=video.current;if(!element)return;if(props.playing)playWhenVisible();else element.pause();},[props.playing]);
 useEffect(()=>{
  const visibility=()=>{if(document.hidden){pausedForVisibility.current=true;video.current?.pause();}else playWhenVisible();};
  document.addEventListener('visibilitychange',visibility);visibility();
  return()=>document.removeEventListener('visibilitychange',visibility);
 },[]);
 useEffect(()=>{
  const restore=(event:Event)=>{
   if(!event.isTrusted||!restoreSound.current||manualMute.current||document.hidden||!callbacks.current.playing)return;
   const key=event instanceof KeyboardEvent?event:null;
   if(key&&(key.key==='Escape'||key.key==='Tab'||key.ctrlKey||key.metaKey||key.altKey))return;
   const target=event.target instanceof Element?event.target:null;
   // Let the existing sound, pause and exit controls handle their own actions.
   // Other clicks/taps/keys can unlock sound while preserving their own behavior.
   if((!key||key.key==='Enter'||key.key===' ')&&target?.closest('[data-testid="intro-sound"], [data-testid="intro-play"], [data-testid="intro-skip"], [data-testid="intro-continue"]'))return;
   if(navigator.userActivation&&!navigator.userActivation.isActive)return;
   // A synchronous play() inside the trusted gesture grants audio permission.
   // Calling it on an already playing element does not reset its currentTime.
   requestPlay(false);
  };
  document.addEventListener('click',restore,true);
  document.addEventListener('touchend',restore,{capture:true,passive:true});
  document.addEventListener('keydown',restore,true);
  return()=>{document.removeEventListener('click',restore,true);document.removeEventListener('touchend',restore,true);document.removeEventListener('keydown',restore,true);};
 },[]);
 const updateTime=()=>callbacks.current.onTime(video.current?.currentTime||0);
 useEffect(()=>{
  const trackElement=track.current;if(!trackElement)return;
  // The shared VTT-derived overlay follows the clock immediately, including paused
  // language changes. Hide native cues to avoid duplicate captions while VTT loads.
  const textTrack=trackElement.track,hide=()=>{textTrack.mode='hidden';updateTime();};
  hide();trackElement.addEventListener('load',hide);textTrack.addEventListener('cuechange',updateTime);
  return()=>{trackElement.removeEventListener('load',hide);textTrack.removeEventListener('cuechange',updateTime);};
 },[language]);
 useEffect(()=>{const element=video.current;return()=>element?.pause();},[]);
 return <video ref={video} data-testid="cinematic-video" src={Asset.fromModule(introFilm).uri}
  poster={Asset.fromModule(introPoster).uri} muted={props.muted} playsInline preload="auto"
  aria-label={translate('Nablus: every bar has a story')} tabIndex={-1} disablePictureInPicture
  style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'contain',background:'#101b15'}}
  onLoadedMetadata={()=>{props.onDuration(video.current?.duration||0);updateTime();}}
  onCanPlay={()=>{props.onReady();playWhenVisible();}}
  onPlaying={()=>{if(document.hidden){pausedForVisibility.current=true;video.current?.pause();}else{pausedForVisibility.current=false;props.onPlaying(true);}}} onPause={()=>{if(!document.hidden&&!pausedForVisibility.current&&!playPending.current)props.onPlaying(false);}}
  onTimeUpdate={updateTime} onSeeked={updateTime} onError={props.onError} onEnded={props.onEnd}>
  <track key={language} ref={track} kind="subtitles" src={Asset.fromModule(subtitles.asset).uri} srcLang={language} label={subtitles.label} default/>
 </video>;
});
