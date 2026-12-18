import React,{useState} from 'react';
import {View} from './localizedNative';
import {useLanguage} from './Localization';
import {Language} from './i18n';
import {useAdminCopy} from './adminCopy';
import {AText,Action,Row} from './AdminKit';
import CompanyFilm from './CompanyFilm';
import CinematicVideo from './CinematicVideo';
import {getIntroCaption} from './introSubtitles';
export default function AdminFilmPreview({url}:{url?:string}){
 const t=useAdminCopy(),language=useLanguage() as Language,[playing,setPlaying]=useState(false),[muted,setMuted]=useState(true),[time,setTime]=useState(0),[error,setError]=useState(false);
 if(url?.trim())return <CompanyFilm url={url} ar={language==='ar'} height={290}/>;
 return <View style={{gap:12}}><View testID="admin-film-preview" style={{height:290,backgroundColor:'#173b2c',borderRadius:10,overflow:'hidden'}}><CinematicVideo muted={muted} playing={playing} captions onTime={setTime} onDuration={()=>{}} onPlaying={setPlaying} onReady={()=>{}} onEnd={()=>setPlaying(false)} onError={()=>setError(true)}/></View><AText>{getIntroCaption(language,time)}</AText>{error&&<AText>{t('error')}</AText>}<Row><Action title={playing?'Ⅱ':t('preview')} onPress={()=>setPlaying(!playing)}/><Action title={muted?'🔇':'🔊'} onPress={()=>setMuted(!muted)}/></Row></View>;
}
