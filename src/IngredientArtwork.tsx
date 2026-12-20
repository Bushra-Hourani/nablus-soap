import React from 'react';
import {Image,ImageSourcePropType} from './localizedNative';
import {refreshedProductImages,productArtworkLabel} from './productImages';

// The varieties gallery and every other product view share this same asset registry.
// Keep this alias for existing callers; asset paths are defined only in productImages.ts.
export const ingredientIllustrations:Record<string,ImageSourcePropType>=Object.fromEntries(
 Object.entries(refreshedProductImages).map(([id,media])=>[id,media.source])
);
export const ingredientArtworkLabel=productArtworkLabel;

export default function IngredientArtwork({productId,name,height,source}:{productId:string;name:string;height:number;source?:ImageSourcePropType}){
 return <Image testID={`ingredient-detail-artwork-${productId}`} source={source||ingredientIllustrations[productId]} accessibilityLabel={name} resizeMode="contain" style={{width:'100%',height,borderRadius:6}}/>;
}
