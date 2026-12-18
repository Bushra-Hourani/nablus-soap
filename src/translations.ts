import ar from '../shared/locales/ar.json';
import nl from '../shared/locales/nl.json';
import de from '../shared/locales/de.json';
import zh from '../shared/locales/zh.json';
import ko from '../shared/locales/ko.json';
import es from '../shared/locales/es.json';
import id from '../shared/locales/id.json';
import ms from '../shared/locales/ms.json';
import tr from '../shared/locales/tr.json';
import ja from '../shared/locales/ja.json';
import fi from '../shared/locales/fi.json';
import reviewed from '../shared/locales/reviewed.json';
import catalog from '../shared/messages.json';
import {isLanguage,LanguageCode} from './languageConfig';

export type AddedLanguage='tr'|'ja'|'fi';
// Kept for compatibility with the existing homepage's editorial-copy choice.
export const isAddedLanguage=(value:string):value is AddedLanguage=>value==='tr'||value==='ja'||value==='fi';
const bundled:Record<Exclude<LanguageCode,'en'>,Record<string,string>>={ar,nl,de,zh,ko,es,id,ms,tr,ja,fi};
export const translationDictionaries=Object.fromEntries(Object.entries(bundled).map(([language,entries])=>[language,{...entries,...Object.fromEntries(Object.entries(reviewed).flatMap(([source,values])=>{
 const value=(values as Record<string,string>)[language];return value?[[source,value]]:[];
}))}])) as typeof bundled;
const normalize=(text:string)=>text.normalize('NFC').replace(/[’‘]/g,"'").replace(/[\u00a0\s]+/g,' ').trim();
const escape=(text:string)=>text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
type Template={regex:RegExp;indices:number[];value:string};
const dictionaries=Object.fromEntries(Object.entries(translationDictionaries).map(([language,entries])=>{
 const exact=new Map(Object.entries(entries)),normalized=new Map(Object.entries(entries).map(([key,value])=>[normalize(key),value])),folded=new Map(Object.entries(entries).map(([key,value])=>[normalize(key).toLowerCase(),value]));
 const ownText=new Set(Object.values(entries).map(normalize));
 const templates:Template[]=Object.entries(entries).filter(([source,target])=>/\{\d+\}/.test(source)&&[...source.matchAll(/\{\d+\}/g)].every(m=>target.includes(m[0]))&&/[A-Za-z]{2}/.test(source.replace(/\{\d+\}/g,''))).sort((a,b)=>b[0].length-a[0].length).map(([source,value])=>{
  const indices:number[]=[];let cursor=0,pattern='';for(const match of source.matchAll(/\{(\d+)\}/g)){pattern+=escape(source.slice(cursor,match.index))+'(.+?)';indices.push(Number(match[1]));cursor=match.index!+match[0].length;}pattern+=escape(source.slice(cursor));return {regex:new RegExp('^'+pattern+'$','s'),indices,value};
 });
 return [language,{exact,normalized,folded,ownText,templates}];
})) as Record<Exclude<LanguageCode,'en'>,{exact:Map<string,string>;normalized:Map<string,string>;folded:Map<string,string>;ownText:Set<string>;templates:Template[]}>;
let activeLanguage:LanguageCode='en';
export const setActiveLanguage=(value:string)=>{if(isLanguage(value))activeLanguage=value;};
export const getActiveLanguage=()=>activeLanguage;
const misses=new Map<string,Set<string>>();
export function getTranslationDiagnostics(){return Object.fromEntries([...misses].map(([language,values])=>[language,[...values]]));}
export function resetTranslationDiagnostics(){misses.clear();}
/** One bundled renderer for all supported languages. Never mutates IDs, records,
 * URLs, input values, original user content, narration, or subtitle tracks. */
export function translateText(text:string,language:string,depth=0):string{
 if(language!=='ar'&&text.trim()==='Zaytouna AI')return text;
 if(!isLanguage(language)||language==='en'||!text||depth>10||/^\s*(https?:\/\/|mailto:|tel:|data:)/.test(text)||/^[A-Z]{2}$/.test(text.trim())||/^(?=.*[A-Z])(?=.*\d)[A-Z\d_-]+$/.test(text.trim())||/^[\w-]+\.(?:png|svg|jpe?g|mp4|vtt|csv)$/i.test(text.trim()))return text;
 const trimmed=text.trim(),d=dictionaries[language],key=normalize(trimmed);
 const direct=d.exact.get(trimmed)||d.normalized.get(key);
 if(direct)return text.slice(0,text.indexOf(trimmed))+direct+text.slice(text.indexOf(trimmed)+trimmed.length);
 if(d.ownText.has(key))return text;
 const folded=d.folded.get(key.toLowerCase());if(folded)return folded;
 const citation=trimmed.match(/^(\[\d+\]\s*)(.+)$/s);if(citation)return citation[1]+translateText(citation[2],language,depth+1);
 const endingCitation=trimmed.match(/^(.+?)(\s+\[\d+\])$/s);if(endingCitation)return translateText(endingCitation[1],language,depth+1)+endingCitation[2];
 for(const template of d.templates){const match=trimmed.match(template.regex);if(match){const args:Record<number,string>={};template.indices.forEach((index,i)=>args[index]=translateText(match[i+1],language,depth+1));return template.value.replace(/\{(\d+)\}/g,(token,index)=>args[Number(index)]??token);}}
 const pieces=text.split(/(\n+|\s+[·+]\s+|\s*[↗←→×✓]\s*|(?<=[.!?])\s+(?=[A-Z]))/);
 if(pieces.length>1)return pieces.map(piece=>translateText(piece,language,depth+1)).join('');
 const count=trimmed.match(/^([\d\s/.,%–—-]+)\s+(.+)$/);
 if(count){const value=translateText(count[2],language,depth+1);if(value!==count[2])return count[1]+' '+value;}
 const suffix=trimmed.match(/^(.+?)(\s*[:*…]+)$/);if(suffix){const value=translateText(suffix[1],language,depth+1);if(value!==suffix[1])return value+suffix[2];}
 const dated=trimmed.match(/^(.+?)\s+(\d[\d:./\s–-]*)$/);if(dated){const value=translateText(dated[1],language,depth+1);if(value!==dated[1])return value+' '+dated[2];}
 const label=trimmed.match(/^(.+?):\s+(.+)$/s);if(label){const a=translateText(label[1],language,depth+1),b=translateText(label[2],language,depth+1);if(a!==label[1]||b!==label[2])return a+': '+b;}
 // Diagnostics retain only known public catalog strings, never customer text.
 if(Object.values(translationDictionaries).some(entries=>Object.prototype.hasOwnProperty.call(entries,trimmed))){const set=misses.get(language)||new Set<string>();set.add(trimmed);misses.set(language,set);}
 return text;
}
/** Context-aware app copy; numeric and text parameters retain their values. */
export function message(source:string,values:Record<string,string|number>={},language:string=activeLanguage){return translateText(source,language).replace(/\{(\w+)\}/g,(token,key)=>values[key]===undefined?token:String(values[key]));}
export const translatedLanguageNames={tr:'Türkçe',ja:'日本語',fi:'Suomi'} as const;

const reverseCache=new Map<string,{exact:Map<string,string>;templates:Template[]}>();
const publicSources=new Set(catalog.sources);
/** Re-render a previously generated, catalog-backed answer after a language
 * switch. Call only for system copy, never for customer messages or records. */
export function translateFrom(text:string,from:string,to:string,depth=0):string{
 if(from===to||depth>10)return text;
 if(!isLanguage(from)||from==='en')return translateText(text,to);
 let reverse=reverseCache.get(from);
 if(!reverse){
  const entries=Object.entries(translationDictionaries[from]).filter(([source])=>publicSources.has(source));
  const exact=new Map(entries.map(([source,value])=>[normalize(value),source]));
  const templates:Template[]=entries.filter(([source,value])=>/\{\d+\}/.test(source)&&[...source.matchAll(/\{\d+\}/g)].every(m=>value.includes(m[0]))).sort((a,b)=>b[1].length-a[1].length).map(([value,source])=>{
   const indices:number[]=[];let cursor=0,pattern='';for(const match of source.matchAll(/\{(\d+)\}/g)){pattern+=escape(source.slice(cursor,match.index))+'(.+?)';indices.push(Number(match[1]));cursor=match.index!+match[0].length;}return {regex:new RegExp('^'+pattern+escape(source.slice(cursor))+'$','s'),indices,value};
  });
  reverse={exact,templates};reverseCache.set(from,reverse);
 }
 const key=text.trim(),source=reverse.exact.get(normalize(key));if(source)return translateText(source,to);
 for(const template of reverse.templates){const match=key.match(template.regex);if(match){const args:Record<number,string>={};template.indices.forEach((index,i)=>args[index]=translateFrom(match[i+1],from,to,depth+1));return translateText(template.value,to).replace(/\{(\d+)\}/g,(token,index)=>args[Number(index)]??token);}}
 const citation=text.match(/^(.+?)(\s+\[\d+\])$/s);if(citation)return translateFrom(citation[1],from,to,depth+1)+citation[2];
 const pieces=text.split(/(\n+|\s+[·+]\s+|(?<=[.!?。！？])\s+)/);if(pieces.length>1)return pieces.map(piece=>translateFrom(piece,from,to,depth+1)).join('');
 return translateText(text,to);
}
/** Display previously saved system-generated copy in its current locale.
 * Original customer text is deliberately never passed to this helper. */
export function translateKnown(text:string,to:string):string{
 const direct=translateText(text,to);if(direct!==text)return direct;
 for(const from of Object.keys(translationDictionaries)){
  if(from===to)continue;const result=translateFrom(text,from,to);if(result!==text)return result;
 }
 return text;
}
