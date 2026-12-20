import {translateText,getActiveLanguage} from './translations';
import data from '../shared/skincare.json';
import {Product} from './catalog';
export type SkinConcernId='acne'|'aging'|'blackheads'|'dry-skin';
// Keep the verified source intact; omit the retired variety from customer suggestions.
export const skinConcerns=data.concerns.map(concern=>({...concern,products:concern.products.filter(product=>product.id!=='dead-sea-mud')}));
export function skinSelection(id:SkinConcernId|null,products:Product[]){
  const concern=skinConcerns.find(item=>item.id===id);
  if(!concern)return {concern:null,products:[] as Product[],unavailable:[] as {id:string;ar:string;en:string}[]};
  const active=new Map(products.filter(p=>p.active).map(p=>[p.id,p]));
  return {concern,products:concern.products.flatMap(p=>active.has(p.id)?[active.get(p.id)!]:[]),unavailable:concern.products.filter(p=>!active.has(p.id))};
}
export function skincareGuideQuestion(id:SkinConcernId,ar:boolean){
  const concern=skinConcerns.find(item=>item.id===id)!;
  const question=ar?`ما المنتجات التي تقترحها شركة نابلس ضمن قسم ${concern.ar}؟ وضح اقتراحات الشركة المتاحة في مجموعتنا، دون ادعاءات علاجية.`:`Which products does Nablus Soap Company suggest under ${concern.en}? Explain the company suggestions available in our catalog, without medical treatment claims.`;
  return ar?question:translateText(question,getActiveLanguage());
}
