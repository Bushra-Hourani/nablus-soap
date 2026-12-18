import {Product} from './catalog';
import {translateText} from './translations';
import {supportedLanguages} from './languageConfig';

// Also recognize common customer spellings without requiring exact catalog names.
const aliases:Record<string,string[]>={
 'lavender':['lavendar','levender','lavinder','لافندر','لافندار','خزامى'],
 'lemon':['ليمون'], 'olive-oil':['olive oil','زيت الزيتون'],
 'aloe-vera':['aloe vera','aloe','الوفيرا','ألوفيرا'],
 'pomegranate':['رمان'], 'mint':['نعناع'], 'honey':['عسل'],
};
export function giftIngredients(idea:string,products:Product[],fallback:string[]){
 const normalized=idea.toLowerCase().replace(/[ًٌٍَُِّْـ]/g,'');
 const localizedMention=(product:Product)=>supportedLanguages.some(language=>{
  const term=translateText(product.en,language).toLowerCase(),at=normalized.indexOf(term);
  if(at<0)return false;
  if(['ja','zh','ko'].includes(language))return true;
  // Finnish compounds (laventelisaippua) and inflected product names keep the stem.
  return !/[\p{L}\p{N}]/u.test(normalized[at-1]||'')&&(term.length>3||!/[\p{L}\p{N}]/u.test(normalized[at+term.length]||''));
 });
 const matches=products.filter(p=>p.active&&(localizedMention(p)||[p.id.replace(/-/g,' '),p.en.toLowerCase(),p.ar,...(aliases[p.id]||[])].some(term=>{
  const at=normalized.indexOf(term.toLowerCase());
  return at>=0&&(!/[a-z]/i.test(term)||!/[a-z]/i.test(normalized[at-1]||'')&&!/[a-z]/i.test(normalized[at+term.length]||''));
 }))).map(p=>p.id);
 return [...new Set(matches.length?['olive-oil',...matches]:fallback)].filter(id=>products.some(p=>p.active&&p.id===id)).slice(0,3);
}
