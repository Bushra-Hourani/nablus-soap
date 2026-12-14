/** This film is the unmodified, user-supplied MP4, including its original audio. */
export const introFilm=require('../assets/intro/nablus-story-original.mp4');
export const introPoster=require('../assets/intro/poster.jpg');
export const introSubtitles=require('../assets/intro/subtitles.en.vtt');
export type CinematicVideoProps={
 muted:boolean;playing:boolean;captions:boolean;
 onTime:(seconds:number)=>void;onDuration:(seconds:number)=>void;
 onCaption:(text:string)=>void;onPlaying:(playing:boolean)=>void;
 onReady:()=>void;onError:()=>void;onEnd:()=>void;
};
