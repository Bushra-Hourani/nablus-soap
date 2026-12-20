import React from 'react';
import {Pressable,Text,View,StyleSheet,Platform} from './localizedNative';
import {Icon} from './ui';
import {useWishlist} from './wishlist';

const P={ink:'#22382B',cream:'#F3EFE3',rose:'#A8453A',line:'#DCD5C1'};
const web=Platform.OS==='web';

/** Round heart for card corners; `wide` shows a labelled button for the product page. */
export default function WishlistButton({productId,rtl,wide=false,testID}:{productId:string;rtl:boolean;wide?:boolean;testID?:string}){
 const {has,toggle}=useWishlist(),saved=has(productId),t=(ar:string,en:string)=>rtl?ar:en;
 const label=saved?t('إزالة من المفضلة','Remove from wishlist'):t('أضف إلى المفضلة','Add to wishlist');
 const id=testID||`wishlist-toggle-${productId}`;
 if(wide)return <Pressable testID={id} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{selected:saved}} onPress={()=>toggle(productId)}
  style={({pressed})=>[w.wide,{flexDirection:rtl?'row-reverse':'row'},saved&&w.wideOn,pressed&&{opacity:.8}]}>
  <Icon name="heart" size={17} color={saved?P.cream:P.ink}/>
  <Text style={[w.wideText,saved&&{color:P.cream}]}>{saved?t('في المفضلة','In your wishlist'):t('أضف إلى المفضلة','Add to wishlist')}</Text>
 </Pressable>;
 return <Pressable testID={id} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{selected:saved}} onPress={()=>toggle(productId)}
  style={({pressed,hovered}:any)=>[w.round,saved&&w.roundOn,(hovered||pressed)&&{transform:[{scale:1.08}]}]}>
  <View><Icon name="heart" size={18} color={saved?P.cream:P.ink}/></View>
 </Pressable>;
}

const w=StyleSheet.create({
 round:{width:42,height:42,borderRadius:21,alignItems:'center',justifyContent:'center',backgroundColor:'rgba(251,249,242,.95)',borderWidth:1,borderColor:P.line,
  ...(web?{boxShadow:'0 6px 16px -8px rgba(34,56,43,.5)',transitionProperty:'transform,background-color',transitionDuration:'180ms'} as any:{elevation:3})},
 roundOn:{backgroundColor:P.rose,borderColor:P.rose},
 wide:{alignItems:'center',justifyContent:'center',gap:9,borderWidth:1.4,borderColor:P.ink,borderRadius:99,paddingVertical:12,paddingHorizontal:22},
 wideOn:{backgroundColor:P.rose,borderColor:P.rose},
 wideText:{fontSize:14,fontWeight:'700',color:P.ink},
});
