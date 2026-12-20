import React from 'react';
import {Image,ImageSourcePropType,View} from './localizedNative';
import {Product,photos} from './catalog';
import {ProductVisual} from './ui';
import HoverCard from './HoverCard';
import WishlistButton from './WishlistButton';
import {getRefreshedProductImage,productArtworkLabel} from './productImages';
type Props={product:Product;name:string;label:string;subtitle:string;rtl:boolean;width:`${number}%`;size:number;fit?:'cover'|'contain';illustration?:ImageSourcePropType;compact?:boolean;index:number;onPress:()=>void};
export default function CollectionCard({product,name,label,subtitle,rtl,width,size,fit='cover',illustration,compact=false,index,onPress}:Props){
 const shared=getRefreshedProductImage(product),artwork=shared?.source||illustration;
 const imageLabel=shared?(shared.kind==='concept'?productArtworkLabel:'ORIGINAL PRODUCT PHOTO'):label;
 const pad=fit==='contain'&&(artwork||product.imageUrl||photos[product.id])?18:0;
 return <HoverCard testID={`collection-card-${product.id}`} label={name} onPress={onPress} rtl={rtl} width={width} index={index} mediaHeight={size} compact={compact} preserveMedia={!!artwork} tag={imageLabel} title={name} titleLocalize={false} note={subtitle} dot={product.color}
  corner={<WishlistButton productId={product.id} rtl={rtl}/>}
  media={<View testID={`collection-art-${product.id}`} style={{flex:1,padding:pad,justifyContent:'center'}}><>{artwork?<Image testID={`ingredient-card-artwork-${product.id}`} source={artwork} accessibilityLabel={name} resizeMode="contain" style={{width:'100%',height:size-pad*2,borderRadius:6}}/>:<ProductVisual product={product} size={size-pad*2} fit={fit}/>}</></View>}/>;
}
