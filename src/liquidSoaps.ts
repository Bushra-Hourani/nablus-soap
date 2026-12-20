import type {ImageSourcePropType} from 'react-native';
import type {Product} from './catalog';
import type {LanguageCode} from './languageConfig';
import {supportedLanguages} from './languageConfig';
import {translateText} from './translations';
import names from '../shared/liquid-soap-names.json';

export type LiquidVariety=keyof typeof names.en;
export type LiquidSoap=Product&{format:'liquid';variety:LiquidVariety;image:ImageSourcePropType};
const variants:{variety:LiquidVariety;image:ImageSourcePropType;color:string}[]=[
 {variety:'dead-sea-mud',image:require('../assets/products/liquid-soap/dead-sea-mud.webp'),color:'#4B4940'},
 {variety:'natural-herbs',image:require('../assets/products/liquid-soap/natural-herbs.webp'),color:'#A58D42'},
 {variety:'natural-olive-oil',image:require('../assets/products/liquid-soap/natural-olive-oil.webp'),color:'#617B42'},
 {variety:'pomegranate-oil',image:require('../assets/products/liquid-soap/pomegranate-oil.webp'),color:'#A34237'},
 {variety:'rosemary-oil',image:require('../assets/products/liquid-soap/rosemary-oil.webp'),color:'#886280'},
 {variety:'rose-oil',image:require('../assets/products/liquid-soap/rose-oil.webp'),color:'#D4A3A3'},
];
// Presentation-only products: never inserted into game ingredients, reward formulas or the API catalog.
// Namespaced IDs keep liquid and solid favorites/analytics distinct, including Dead Sea Mud.
export const liquidSoaps:LiquidSoap[]=variants.map((variant,order)=>({
 ...variant,id:`liquid-${variant.variety}`,format:'liquid',
 ar:`الصابون السائل · ${names.ar[variant.variety]}`,en:`Liquid Soap · ${names.en[variant.variety]}`,
 family:'liquid',active:true,featured:false,description:'',imageKind:'concept',order,
 translations:Object.fromEntries(supportedLanguages.map(language=>[language,{name:`${translateText('Liquid Soap',language)} · ${names[language][variant.variety]}`}]))
}));
export const findLiquidSoap=(id:string)=>liquidSoaps.find(p=>p.id===id);
export const isLiquidSoap=(product:Pick<Product,'id'>):product is LiquidSoap=>!!findLiquidSoap(product.id);
export function liquidVarietyName(product:LiquidSoap,language:string){
 return names[language as LanguageCode]?.[product.variety]||names.en[product.variety];
}
