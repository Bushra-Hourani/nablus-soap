import seed from '../shared/world.json';
import type {Language} from './i18n';
import {translateText} from './translations';
export type WorldCountry={code:string;ar:string;en:string;names?:Partial<Record<Language,string>>;lat:number;lon:number;active:boolean;kind:'inquiry'|'distributor'|'retailer';partner:string;url:string;sourceUrl:string;verifiedOn:string;noteAr:string;noteEn:string};
export type WorldContact={email:string;phone:string;fax:string;mobile:string;addressAr:string;addressEn:string;sourceUrl:string};
export type WorldDirectory={countries:WorldCountry[];contact:WorldContact};
export type DistributionRequest={id:string;country:string;countryAr:string;countryEn:string;kind:'availability'|'distributor';name:string;email:string;company:string;phone:string;message:string;language:Language;status:'new'|'contacted'|'closed';created:number};
export const defaultWorld=seed as WorldDirectory;
export function worldCountryName(country:Pick<WorldCountry,'code'|'ar'|'en'|'names'>,language:string){
 if(language==='ar')return country.ar;if(language==='en')return country.en;
 const names=country.names||defaultWorld.countries.find(c=>c.code===country.code)?.names;
 return names?.[language as Language]||translateText(country.en,language);
}
export const mapPoint=(lat:number,lon:number)=>({x:(lon+180)*1000/360,y:(85-lat)*470/145});
export const nablusPoint=mapPoint(32.2211,35.2544);
