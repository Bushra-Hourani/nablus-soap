import type {Language} from './i18n';

export type IntroCue={start:number;end:number;text:string};
type SubtitleTrack={label:string;asset:number;cues:IntroCue[]};

// Static requires let Expo bundle every track locally on both web and native.
export const introSubtitleTracks:Record<Language,SubtitleTrack>={
 ar:{label:'العربية',asset:require('../assets/intro/subtitles.ar.vtt'),cues:require('../assets/intro/subtitles.ar.json')},
 en:{label:'English',asset:require('../assets/intro/subtitles.en.vtt'),cues:require('../assets/intro/subtitles.en.json')},
 nl:{label:'Nederlands',asset:require('../assets/intro/subtitles.nl.vtt'),cues:require('../assets/intro/subtitles.nl.json')},
 de:{label:'Deutsch',asset:require('../assets/intro/subtitles.de.vtt'),cues:require('../assets/intro/subtitles.de.json')},
 zh:{label:'中文',asset:require('../assets/intro/subtitles.zh.vtt'),cues:require('../assets/intro/subtitles.zh.json')},
 ko:{label:'한국어',asset:require('../assets/intro/subtitles.ko.vtt'),cues:require('../assets/intro/subtitles.ko.json')},
 es:{label:'Español',asset:require('../assets/intro/subtitles.es.vtt'),cues:require('../assets/intro/subtitles.es.json')},
 id:{label:'Bahasa Indonesia',asset:require('../assets/intro/subtitles.id.vtt'),cues:require('../assets/intro/subtitles.id.json')},
 ms:{label:'Bahasa Melayu',asset:require('../assets/intro/subtitles.ms.vtt'),cues:require('../assets/intro/subtitles.ms.json')},
 tr:{label:'Türkçe',asset:require('../assets/intro/subtitles.tr.vtt'),cues:require('../assets/intro/subtitles.tr.json')},
 ja:{label:'日本語',asset:require('../assets/intro/subtitles.ja.vtt'),cues:require('../assets/intro/subtitles.ja.json')},
 fi:{label:'Suomi',asset:require('../assets/intro/subtitles.fi.vtt'),cues:require('../assets/intro/subtitles.fi.json')},
};

/** Arabic narration keeps English subtitles in both Arabic and English interfaces. */
export function getIntroSubtitleLanguage(language:Language):Language{
 return language==='ar'?'en':language;
}

/** Both film entry points and platforms share this selection policy and cue clock. */
export function getIntroCaption(language:string,time:number):string{
 if(!Object.prototype.hasOwnProperty.call(introSubtitleTracks,language))return '';
 return introSubtitleTracks[getIntroSubtitleLanguage(language as Language)].cues.filter(c=>time>=c.start&&time<c.end).map(c=>c.text).join('\n');
}

export const introSubtitleDescription:Record<Language,string>={
 ar:'من شجرة الزيتون إلى أيدي الصنّاع. شاهد الحكاية بترجمة إنجليزية، مع خيار تشغيل الصوت.',
 en:'From the olive tree to the maker’s hands. Watch the story with subtitles in your selected language and optional sound.',
 nl:'Van de olijfboom tot de handen van de maker. Bekijk het verhaal met ondertitels in je gekozen taal en optioneel geluid.',
 de:'Vom Olivenbaum bis zu den Händen der Seifenmacher. Erlebe die Geschichte mit Untertiteln in deiner gewählten Sprache und optionalem Ton.',
 zh:'从橄榄树到匠人的双手。字幕随网站所选语言切换，您也可以开启声音。',
 ko:'올리브나무에서 장인의 손길까지. 선택한 웹사이트 언어의 자막으로 이야기를 감상하고, 원하면 소리를 켜세요.',
 es:'Del olivo a las manos de quien crea el jabón. Mira la historia con subtítulos en el idioma elegido y sonido opcional.',
 id:'Dari pohon zaitun ke tangan perajin. Tonton kisahnya dengan takarir sesuai bahasa pilihan Anda dan suara opsional.',
 ms:'Dari pokok zaitun ke tangan pembuat. Tonton kisah ini dengan sari kata dalam bahasa pilihan anda dan bunyi pilihan.',
 tr:'Zeytin ağacından ustanın ellerine. Hikâyeyi seçtiğiniz dilde altyazılarla ve isteğe bağlı sesle izleyin.',
 ja:'オリーブの木から作り手の手へ。選択したサイトの言語の字幕で物語をお楽しみください。音声もオンにできます。',
 fi:'Oliivipuusta tekijän käsiin. Katso tarina valitsemasi kielen tekstityksillä ja halutessasi äänellä.',
};
