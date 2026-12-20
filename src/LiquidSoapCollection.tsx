import React from 'react';
import {Image,Linking,Pressable,StyleSheet,Text,TextInput,useWindowDimensions,View} from './localizedNative';
import {Product} from './catalog';
import {useLanguage,useTranslate} from './Localization';
import {Button,C,Icon} from './ui';
import {DISPLAY} from './displayFont';
import {s} from './styles';
import CollectionCard from './CollectionCard';
import WishlistButton from './WishlistButton';
import {ingredientArtworkLabel} from './IngredientArtwork';
import {liquidSoaps,liquidVarietyName,LiquidSoap} from './liquidSoaps';
import {productName} from './localizedContent';
import type {Language} from './i18n';
import world from '../shared/world.json';

export function LiquidAvailability({products,rtl,testID='liquid-availability'}:{products:Product[];rtl:boolean;testID?:string}){
 const t=useTranslate(),language=useLanguage() as Language,[failed,setFailed]=React.useState(false);
 const subject=products.map(p=>productName(p,language)).join(', '),url=`mailto:${world.contact.email}?subject=${encodeURIComponent(subject)}`;
 return <View style={{gap:9}}>
  <Pressable testID={testID} accessibilityRole="link" accessibilityLabel={t('Ask about availability')} onPress={()=>{void Linking.openURL(url).catch(()=>setFailed(true));}} style={[l.contactButton,{flexDirection:rtl?'row-reverse':'row'}]}>
   <Icon name="mail" size={17}/><Text localize={false} style={l.contactText}>{t('Ask about availability')}</Text><Icon name={rtl?'arrow-up-left':'arrow-up-right'} size={15}/>
  </Pressable>
  <Text localize={false} selectable style={[l.email,{textAlign:rtl?'right':'left'}]}>{world.contact.email}</Text>
  {failed&&<Text accessibilityRole="alert" style={l.body}>{t('Please email the company using the address above.')}</Text>}
 </View>;
}

export function LiquidSoapGallery({rtl,search,onSearch,onProduct}:{rtl:boolean;search:string;onSearch:(value:string)=>void;onProduct:(p:Product)=>void}){
 const language=useLanguage(),t=useTranslate(),{width}=useWindowDimensions(),mobile=width<760,small=width<360;
 const row={flexDirection:rtl?'row-reverse':'row'} as const,align={textAlign:rtl?'right':'left'} as const;
 const normalize=(text:string)=>text.normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g,'').replace(/[أإآ]/g,'ا').toLocaleLowerCase(language).trim();
 const query=normalize(search),visible=liquidSoaps.filter(p=>[liquidVarietyName(p,language),p.en,p.ar].some(value=>normalize(value).includes(query)));
 return <View testID="liquid-soap-varieties" style={l.section}>
  <Text accessibilityRole="header" style={[l.heading,align]}>{t('Explore our liquid soaps')}</Text>
  <Text style={[l.body,align,{marginTop:8,marginBottom:24}]}>{t('Six varieties to explore. Open a card to see its details.')}</Text>
  <View style={[l.search,row]}><Icon name="search" size={17}/><TextInput testID="liquid-soap-search" accessibilityLabel={t('Search liquid soaps')} placeholder={t('Search liquid soaps')} value={search} onChangeText={onSearch} style={[l.input,align]}/>{!!search&&<Pressable accessibilityRole="button" accessibilityLabel={t('Clear search')} onPress={()=>onSearch('')} style={{padding:8}}><Icon name="x" size={16}/></Pressable>}</View>
  <View testID="liquid-soap-grid" style={[l.grid,row]}>{visible.map((p,index)=><CollectionCard key={p.id} product={p} name={liquidVarietyName(p,language)} label={ingredientArtworkLabel} subtitle={t('Liquid Soap')} rtl={rtl} width={small?'100%':width<1080?'49%':'32%'} size={mobile?190:250} fit="contain" illustration={p.image} compact={mobile&&!small} index={index} onPress={()=>onProduct(p)}/>)}</View>
  {!visible.length&&<View testID="liquid-soap-empty" style={l.empty}><Icon name="search" size={26}/><Text style={[l.body,align]}>{t('No liquid soaps match your search.')}</Text><Button secondary title={t('Show all liquid soaps')} onPress={()=>onSearch('')}/></View>}
 </View>;
}

export function LiquidSoapDetails({product,rtl,name,onBack,onCollection,fromWishlist=false}:{product:LiquidSoap;rtl:boolean;name:string;onBack:()=>void;onCollection:()=>void;fromWishlist?:boolean}){
 const t=useTranslate(),{width}=useWindowDimensions(),mobile=width<760;
 const row={flexDirection:rtl?'row-reverse':'row'} as const,align={textAlign:rtl?'right':'left'} as const;
 return <View testID="product-detail-page" style={s.section}>
  <View style={[row,{alignItems:'center',gap:12,flexWrap:'wrap',marginBottom:25}]}>
   <Pressable testID="product-detail-back" accessibilityRole="button" accessibilityLabel={t(fromWishlist?'Back to wishlist':'Back to liquid soap')} onPress={onBack} style={[row,{gap:9,alignItems:'center',minHeight:44}]}><Icon name={rtl?'arrow-right':'arrow-left'} size={16}/><Text style={s.textLink}>{t(fromWishlist?'Back to wishlist':'Back to liquid soap')}</Text></Pressable>
   {fromWishlist&&<Pressable testID="liquid-detail-collection" accessibilityRole="button" onPress={onCollection}><Text style={s.textLink}>{t('Liquid Soap')}</Text></Pressable>}
  </View>
  <View testID={`liquid-soap-detail-${product.variety}`} style={[s.detailLayout,mobile?{flexDirection:'column'}:row]}>
   <View style={{flex:mobile?undefined:1,minWidth:0}}><Image testID={`liquid-detail-image-${product.variety}`} source={product.image} accessibilityLabel={name} resizeMode="contain" style={{width:'100%',height:mobile?245:330,borderRadius:6}}/><Text style={[s.caption,{textAlign:'center',marginTop:12}]}>{ingredientArtworkLabel}</Text></View>
   <View style={{flex:mobile?undefined:1,minWidth:0,padding:mobile?0:25,gap:20}}>
    <Text style={[s.kicker,align]}>{t('Liquid Soap')}</Text>
    <Text testID="liquid-detail-title" localize={false} accessibilityRole="header" style={[l.detailTitle,align]}>{name}</Text>
    <Text style={[l.body,align]}>{t('Explore this liquid-soap variety and its packaging. Confirm the full ingredient list, size and availability with the company.')}</Text>
    <View style={{alignSelf:rtl?'flex-end':'flex-start'}}><WishlistButton productId={product.id} rtl={rtl} wide testID="product-wishlist"/></View>
    <LiquidAvailability products={[product]} rtl={rtl}/>
   </View>
  </View>
 </View>;
}

const l=StyleSheet.create({
 section:{marginTop:42,paddingTop:28,borderTopWidth:1,borderColor:C.line},heading:{fontFamily:DISPLAY,fontSize:29,lineHeight:42,color:'#22382B'},body:{fontSize:15,lineHeight:27,color:'#646E5A'},
 search:{borderWidth:1,borderColor:'#DCD5C1',backgroundColor:'#FBF9F2',borderRadius:99,alignItems:'center',paddingHorizontal:20,gap:12,marginBottom:24},input:{flex:1,minWidth:0,paddingVertical:14,minHeight:54,fontSize:15,color:'#22382B'},
 grid:{flexWrap:'wrap',columnGap:'2%',rowGap:30,alignItems:'flex-start'},empty:{padding:28,alignItems:'center',gap:18},detailTitle:{fontFamily:DISPLAY,fontSize:34,lineHeight:48,color:'#22382B'},
 contactButton:{minHeight:48,paddingVertical:12,paddingHorizontal:18,borderRadius:99,borderWidth:1,borderColor:'#284D3D',alignItems:'center',justifyContent:'center',gap:10},contactText:{fontSize:14,lineHeight:22,color:'#284D3D',fontWeight:'600',flexShrink:1},email:{fontSize:13,lineHeight:22,color:'#64735D'},
});
