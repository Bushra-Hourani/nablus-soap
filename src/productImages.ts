import type {ImageSourcePropType} from 'react-native';
import type {Product} from './catalog';

export type ProductImage={source:ImageSourcePropType;kind:'official'|'concept'};
export const productArtworkLabel='AI-generated product illustration';

// One authoritative bundled source for the refreshed products, shared by every view.
// Asset paths and provenance are defined here rather than repeated in individual pages.
export const refreshedProductImages:Record<string,ProductImage>={
 'aloe-vera':{source:require('../assets/products/ingredient-illustrations/aloe-vera.webp'),kind:'concept'},
 'avocado':{source:require('../assets/products/ingredient-illustrations/avocado.webp'),kind:'concept'},
 'black-seed':{source:require('../assets/products/ingredient-illustrations/black-seed.webp'),kind:'concept'},
 'cinnamon':{source:require('../assets/products/ingredient-illustrations/cinnamon.webp'),kind:'concept'},
 'date':{source:require('../assets/products/ingredient-illustrations/date.webp'),kind:'concept'},
 'donkey-milk':{source:require('../assets/products/ingredient-illustrations/donkey-milk.webp'),kind:'concept'},
 'fig':{source:require('../assets/products/ingredient-illustrations/fig.webp'),kind:'concept'},
 'goat-milk':{source:require('../assets/products/ingredient-illustrations/goat-milk.webp'),kind:'concept'},
 'honey':{source:require('../assets/products/ingredient-illustrations/honey.webp'),kind:'concept'},
 'lavender':{source:require('../assets/products/ingredient-illustrations/lavender.webp'),kind:'concept'},
 'lemon':{source:require('../assets/products/ingredient-illustrations/lemon.webp'),kind:'concept'},
 'mint':{source:require('../assets/products/ingredient-illustrations/mint.webp'),kind:'concept'},
 'olive-oil':{source:require('../assets/products/ingredient-illustrations/olive-oil-clean.png'),kind:'concept'},
 'pomegranate':{source:require('../assets/products/ingredient-illustrations/pomegranate.webp'),kind:'concept'},
 'saffron':{source:require('../assets/products/ingredient-illustrations/saffron.webp'),kind:'concept'},
 'sage':{source:require('../assets/products/ingredient-illustrations/sage.webp'),kind:'concept'},
 'tea-tree':{source:require('../assets/products/ingredient-illustrations/tea-tree-oil.webp'),kind:'concept'},
 'thyme':{source:require('../assets/products/ingredient-illustrations/thyme.webp'),kind:'concept'},
};

export function getRefreshedProductImage(product:Pick<Product,'id'|'imageUrl'|'imageKind'>):ProductImage|undefined{
 const bundled=refreshedProductImages[product.id];
 if(!bundled)return undefined;
 // Preserve existing CMS image overrides; all consumers resolve them consistently too.
 return product.imageUrl?{source:{uri:product.imageUrl},kind:product.imageKind||'concept'}:bundled;
}
