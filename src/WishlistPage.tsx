import React,{useState} from 'react';
import {View,Text,Pressable,StyleSheet,useWindowDimensions} from './localizedNative';
import {Product,photos} from './catalog';
import {Icon} from './ui';
import {DISPLAY} from './displayFont';
import {useWishlist} from './wishlist';
import CollectionCard from './CollectionCard';
import OrderForm from './OrderForm';
import {findLiquidSoap,isLiquidSoap,liquidVarietyName} from './liquidSoaps';
import {LiquidAvailability} from './LiquidSoapCollection';
import {ingredientArtworkLabel} from './IngredientArtwork';

const P={ink:'#22382B',olive:'#8A9849',grey:'#646E5A',cream:'#F3EFE3',card:'#FBF9F2',line:'#DCD5C1'};
type Props={rtl:boolean;language:string;products:Product[];name:(p:Product)=>string;connected:boolean;token:()=>string;onProduct:(p:Product)=>void;onCollection:()=>void};

export default function WishlistPage({rtl,language,products,name,connected,token,onProduct,onCollection}:Props){
 const {width}=useWindowDimensions(),mobile=width<760;
 const {ids}=useWishlist(),[ordering,setOrdering]=useState(false);
 const t=(ar:string,en:string)=>rtl?ar:en;
 const row={flexDirection:rtl?'row-reverse':'row'} as const,align={textAlign:rtl?'right':'left'} as const;
 // Keep the order the customer saved them in; skip products the company has since hidden.
 const saved=ids.map(id=>products.find(p=>p.id===id)).filter((p):p is Product=>!!p);
 const liquidSaved=saved.filter(isLiquidSoap),orderable=saved.filter(p=>!isLiquidSoap(p));

 return <View testID="wishlist-page" style={[w.page,mobile&&{paddingHorizontal:18,paddingTop:34}]}>
  <View style={[row,{justifyContent:'space-between',alignItems:'flex-end',gap:18,flexWrap:'wrap',marginBottom:30}]}>
   <View style={{flex:1,minWidth:240}}>
    <View style={[row,{alignItems:'center',gap:10}]}><View style={w.rule}/><Text style={[w.kicker,rtl&&{letterSpacing:0,fontSize:14}]}>{t('مفضلتك','YOUR WISHLIST')}</Text></View>
    <Text style={[w.title,align,mobile&&{fontSize:34,lineHeight:46}]}>{t('صابونات اخترتها','Soaps you saved')}</Text>
    <Text style={[w.body,align,{alignSelf:rtl?'flex-end':'flex-start'}]}>{liquidSaved.length?'Your wishlist is saved on this device. Open a product for details and availability.':t('تُحفظ المفضلة على هذا الجهاز فقط. اطلبها كلها مرة واحدة، والشركة تتصل بك لتأكيد السعر والتوصيل.','Your wishlist is kept on this device only. Order them together, and the company calls you to confirm price and delivery.')}</Text>
   </View>
   {!!orderable.length&&!ordering&&<Pressable testID="wishlist-order-all" accessibilityRole="button" onPress={()=>setOrdering(true)} style={({pressed})=>[w.primary,row,pressed&&{opacity:.8}]}>
    <Icon name="shopping-bag" size={17} color={P.cream}/><Text style={w.primaryText}>{liquidSaved.length?t(`اطلب الصابون الصلب (${orderable.length})`,`Order solid soaps (${orderable.length})`):t(`اطلب المفضلة (${saved.length})`,`Order wishlist (${saved.length})`)}</Text>
   </Pressable>}
  </View>

  {ordering&&!!orderable.length&&<View style={{marginBottom:34}}><OrderForm testID="wishlist-order" rtl={rtl} language={language} products={orderable} name={name} connected={connected} token={token} onClose={()=>setOrdering(false)}/></View>}

  {!!liquidSaved.length&&<View testID="wishlist-liquid-availability" style={{marginBottom:28,gap:14}}><Text style={[w.body,align]}>{'For liquid soap availability and orders, contact the company.'}</Text><LiquidAvailability products={liquidSaved} rtl={rtl} testID="wishlist-liquid-contact"/></View>}
  {saved.length?<View testID="wishlist-grid" style={[row,{flexWrap:'wrap',justifyContent:'space-between',rowGap:24}]}>
   {saved.map((p,index)=>{const liquid=findLiquidSoap(p.id);return <CollectionCard key={p.id} product={p} name={liquid?liquidVarietyName(liquid,language):name(p)} label={liquid?ingredientArtworkLabel:photos[p.id]?t('صورة المنتج الأصلية','ORIGINAL PRODUCT PHOTO'):t('تصوّر رقمي','DIGITAL CONCEPT')} subtitle={liquid?'Liquid Soap':t('في مفضلتك','IN YOUR WISHLIST')} rtl={rtl} width={mobile?'48%':'31.5%'} size={mobile?185:240} fit="contain" illustration={liquid?.image} compact={!!liquid&&mobile} index={index} onPress={()=>onProduct(p)}/>;})}
   {!mobile&&saved.length%3===2&&<View style={{width:'31.5%'}}/>}
  </View>
  :<View testID="wishlist-empty" style={w.empty}>
   <View style={w.emptyIcon}><Icon name="heart" size={26} color={P.olive}/></View>
   <Text style={[w.emptyTitle]}>{t('مفضلتك فارغة','Your wishlist is empty')}</Text>
   <Text style={[w.body,{textAlign:'center',maxWidth:420}]}>{t('اضغط على القلب في أي صابونة لتحفظها هنا.','Tap the heart on any soap to keep it here.')}</Text>
   <Pressable testID="wishlist-browse" accessibilityRole="button" onPress={onCollection} style={({pressed})=>[w.primary,row,{marginTop:8},pressed&&{opacity:.8}]}><Text style={w.primaryText}>{t('تصفّح المجموعة','Browse the collection')}</Text><Icon name={rtl?'arrow-left':'arrow-right'} size={17} color={P.cream}/></Pressable>
  </View>}
 </View>;
}

const w=StyleSheet.create({
 page:{paddingHorizontal:'5%',paddingTop:56,paddingBottom:70,maxWidth:1320,width:'100%',alignSelf:'center'},
 rule:{width:34,height:2,backgroundColor:P.olive},
 kicker:{fontSize:12,letterSpacing:2.4,color:P.olive,fontWeight:'700'},
 title:{fontFamily:DISPLAY,fontSize:46,lineHeight:60,color:P.ink,marginTop:12},
 body:{fontSize:15,lineHeight:25,color:P.grey,marginTop:8,maxWidth:620},
 primary:{alignItems:'center',gap:10,backgroundColor:P.ink,borderRadius:99,paddingVertical:14,paddingHorizontal:24},
 primaryText:{color:P.cream,fontSize:15,fontWeight:'700'},
 empty:{alignItems:'center',gap:12,paddingVertical:60,paddingHorizontal:20,borderRadius:22,borderWidth:1,borderColor:P.line,backgroundColor:P.card},
 emptyIcon:{width:64,height:64,borderRadius:32,backgroundColor:P.cream,alignItems:'center',justifyContent:'center'},
 emptyTitle:{fontFamily:DISPLAY,fontSize:26,lineHeight:36,color:P.ink,textAlign:'center'},
});
