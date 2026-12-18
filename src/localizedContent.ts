import {Product,seedProducts} from './catalog';
import {productNames} from './locale';
import {Language} from './i18n';
import {translateText} from './translations';
/** Preserve CMS values, translation overrides and IDs. Localize at display only. */
export function productName(product:Product,language:Language){
 const custom=product.translations?.[language]?.name;if(custom?.trim())return custom;
 if(language==='ar')return product.ar;if(language==='en')return product.en;
 const index=seedProducts.findIndex(item=>item.id===product.id);
 return productNames[language]?.[index]||translateText(product.en,language);
}
export function productDescription(product:Product,language:Language){
 return product.translations?.[language]?.description||translateText(product.description||'',language);
}
