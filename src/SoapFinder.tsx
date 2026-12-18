import React,{useRef,useEffect,useState} from 'react';
import {View,Text,Pressable,Image,StyleSheet,useWindowDimensions,Linking,Platform} from './localizedNative';
import {Product,photos} from './catalog';
import {C,Icon} from './ui';
import OliveBranchIcon from './OliveBranchIcon';
import {SkinConcernId,skinConcerns,skinSelection,skincareGuideQuestion} from './skincare';
const collectionPhoto=require('../assets/products/catalog/herbal-soap-web.jpg');
type Props={ar:boolean;products:Product[];selected:SkinConcernId|null;onSelect:(id:SkinConcernId|null)=>void;onProduct:(product:Product)=>void;onAskGuide:(question:string)=>void;guideEnabled:boolean};
const icons={acne:'sun',aging:'wind',blackheads:'aperture','dry-skin':'droplet'} as const;
export default function SoapFinder({ar,products,selected,onSelect,onProduct,onAskGuide,guideEnabled}:Props){
  const {width}=useWindowDimensions(),mobile=width<760,narrow=width<390;
  const {concern,products:recommended,unavailable}=skinSelection(selected,products);
  const t=(a:string,e:string)=>ar?a:e,row={flexDirection:ar?'row-reverse':'row'} as const,align={textAlign:ar?'right':'left'} as const;
  const rail=useRef<View>(null);
  const [highlight,setHighlight]=useState<string|null>(null);
  useEffect(()=>{
    if(Platform.OS!=='web')return;
    const node=rail.current as unknown as HTMLElement|null;if(!node)return;
    const keys=(event:KeyboardEvent)=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      const buttons=Array.from(node.querySelectorAll<HTMLElement>('[role="tab"]')),index=buttons.indexOf(document.activeElement as HTMLElement);
      if(index<0)return;event.preventDefault();
      const step=(event.key==='ArrowRight'?1:-1)*(ar?-1:1),next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+step+buttons.length)%buttons.length;
      onSelect(skinConcerns[next].id as SkinConcernId);buttons[next].focus();
    };
    node.addEventListener('keydown',keys);return()=>node.removeEventListener('keydown',keys);
  },[ar,onSelect]);
  return <View testID="soap-finder" style={[s.section,{marginHorizontal:mobile?18:36,padding:mobile?20:32}]}>
    <View style={[row,s.heading]}><View style={{flex:1,gap:12}}>
      <Text style={[s.eyebrow,align]}>{t('اختيارك يبدأ من هنا','A LITTLE GUIDANCE. YOUR OWN CHOICE.')}</Text>
      <Text accessibilityRole="header" testID="soap-finder-title" style={[s.title,align,{fontSize:mobile?29:37,lineHeight:mobile?43:49}]}>{t('اكتشف ما يناسب بشرتك','Find Your Perfect Soap')}</Text>
      <Text style={[s.body,align]}>{t('اختر ما يهمّك، واكتشف الأصناف التي تضعها شركة نابلس ضمن هذا القسم في موقعها الرسمي.','Choose a concern to explore the varieties listed in that category on the official Nablus Soap website.')}</Text>
    </View><View style={s.seal}><Icon name="feather" size={24}/></View></View>
    <View ref={rail} accessibilityRole="tablist" accessibilityLabel={t('اختر ما يهم بشرتك','Choose a skin concern')} testID="skin-concerns" style={[row,s.tabs]}>
      {skinConcerns.map((item,index)=>{const active=selected===item.id;return <Pressable key={item.id} testID={`skin-concern-${item.id}`} accessibilityRole="tab" accessibilityLabel={ar?item.ar:item.en} accessibilityState={{selected:active}} aria-selected={active} aria-controls={`skin-results-${item.id}`} tabIndex={active||!selected&&index===0?0:-1} onHoverIn={()=>setHighlight(item.id)} onHoverOut={()=>setHighlight(null)} onFocus={()=>setHighlight(item.id)} onBlur={()=>setHighlight(null)} onPress={()=>onSelect(item.id as SkinConcernId)} style={({pressed})=>[s.tab,{width:mobile?(narrow?'100%':'48%'):'23.7%'},active&&s.tabActive,(pressed||highlight===item.id)&&!active&&{backgroundColor:'#e6eadb'},highlight===item.id&&{borderColor:C.green}]}>
        <View style={[row,{alignItems:'center',justifyContent:'space-between',gap:10}]}><Icon name={icons[item.id as SkinConcernId]} size={20} color={active?'#f3f1df':C.olive}/><Icon name={active?'check-circle':'plus'} size={15} color={active?'#dfe6bb':C.olive}/></View>
        <Text style={[s.tabTitle,align,active&&{color:'#fff9e9'}]}>{ar?item.ar:item.en}</Text>
      </Pressable>;})}
    </View>
    {concern?<View nativeID={`skin-results-${concern.id}`} role="tabpanel" accessibilityLabel={ar?concern.ar:concern.en} testID="skin-results" style={s.results}>
      <View accessibilityLiveRegion="polite" style={[row,{gap:12,justifyContent:'space-between',alignItems:'center',flexWrap:'wrap'}]}>
        <View style={{gap:6,flexShrink:1}}><Text style={[s.resultTitle,align]}>{t('اقتراحات الشركة','Company suggestions')} · {ar?concern.ar:concern.en}</Text><Text testID="skin-result-count" style={[s.caption,align]}>{recommended.length} {t('أصناف معروضة من مجموعتنا','varieties shown from our catalog')}</Text></View>
        <Pressable testID="skin-clear" accessibilityRole="button" accessibilityLabel={t('مسح الاختيار','Clear selection')} onPress={()=>onSelect(null)} style={s.smallAction}><Text style={s.link}>{t('مسح الاختيار','Clear selection')}</Text><Icon name="x" size={13}/></Pressable>
      </View>
      <View style={[row,s.cards]}>{recommended.map(product=><Pressable key={product.id} testID={`skin-product-${product.id}`} accessibilityRole="button" accessibilityLabel={`${t('عرض تفاصيل','View details')}: ${ar?product.ar:product.en}`} onHoverIn={()=>setHighlight(product.id)} onHoverOut={()=>setHighlight(null)} onFocus={()=>setHighlight(product.id)} onBlur={()=>setHighlight(null)} onPress={()=>onProduct(product)} style={({pressed})=>[s.card,{width:mobile?'100%':width<1100?'48%':'31.7%'},highlight===product.id&&{borderColor:'#94a17a',backgroundColor:'#f8f7ee'},pressed&&{opacity:.85}]}>
        <View style={s.imageFrame}><Image source={photos[product.id]||collectionPhoto} resizeMode="contain" accessibilityLabel={photos[product.id]?(ar?product.ar:product.en):t('صورة مجموعة أصناف نابلس','Nablus variety collection photograph')} style={{height:mobile?190:200,width:'100%'}}/><View style={[s.imageBadge,ar?{right:10}:{left:10}]}><Icon name="camera" size={11}/><Text style={s.imageBadgeText}>{photos[product.id]?t('صورة المنتج','Product photo'):t('صورة المجموعة','Collection photo')}</Text></View></View>
        <View style={[row,{gap:12,padding:17,alignItems:'center'}]}><View style={{flex:1,gap:7}}><Text style={[s.productName,align]}>{ar?product.ar:product.en}</Text><Text style={[s.caption,align]}>{t('مدرج ضمن اقتراحات الشركة','Listed in the company’s suggestions')}</Text></View><Icon name={ar?'arrow-up-left':'arrow-up-right'} size={19}/></View>
      </Pressable>)}</View>
      {!recommended.length&&<Text testID="skin-empty" style={[s.body,align]}>{t('الأصناف المقترحة لهذا القسم غير معروضة حالياً في مجموعتنا. يمكنك مراجعة قائمة الشركة الأصلية أدناه.','The suggested varieties for this category are not currently listed in our catalog. You can review the original company list below.')}</Text>}
      {!!unavailable.length&&<Text testID="skin-unavailable" style={[s.caption,align,{lineHeight:22}]}>{t('تتضمن قائمة الشركة أيضاً أصنافاً غير معروضة هنا: ','The company’s list also includes varieties not listed here: ')}{unavailable.map(p=>ar?p.ar:p.en).join(ar?'، ':', ')}.</Text>}
      <View style={[row,s.sourceRow]}><Pressable testID="skin-company-source" accessibilityRole="link" accessibilityLabel={t('عرض تصنيف الشركة الأصلي','View the original company category')} onPress={()=>void Linking.openURL(ar?concern.sourceAr:concern.sourceEn)} style={[row,s.smallAction]}><Icon name="external-link" size={14}/><Text style={s.link}>{t('تصنيف الشركة الأصلي','Original company category')}</Text></Pressable>{guideEnabled&&<Pressable testID="skin-ask-guide" accessibilityRole="button" onPress={()=>onAskGuide(skincareGuideQuestion(concern.id as SkinConcernId,ar))} style={[row,s.guide]}><OliveBranchIcon size={19}/><Text style={s.guideText}>{t('اسأل زيتونة AI عن هذه الاقتراحات','Ask Zaytouna AI about these suggestions')}</Text></Pressable>}</View>
    </View>:<View testID="skin-select-prompt" style={[row,s.prompt]}><Icon name="sliders" size={18}/><Text style={[s.body,align,{flex:1}]}>{t('اختر أحد الخيارات الأربعة لعرض اقتراحات الشركة.','Select one of the four concerns to see the company’s suggestions.')}</Text></View>}
    <View style={[row,s.note]}><Icon name="info" size={16}/><Text testID="skin-company-note" style={[s.caption,align,{flex:1,lineHeight:21}]}>{t('هذه اقتراحات الشركة حسب تصنيف موقعها، وليست علاجات طبية أو ضماناً لملاءمة المنتج لبشرتك. راجع مكونات المنتج قبل اختياره.','These are company suggestions based on its website categories, not medical treatments or a guarantee of suitability. Check the product’s ingredients before choosing.')}</Text></View>
  </View>;
}
const s=StyleSheet.create({
  section:{marginTop:4,marginBottom:40,borderRadius:20,backgroundColor:'#eeeedf',borderWidth:1,borderColor:'#d9decb',gap:25},heading:{gap:24,alignItems:'center'},eyebrow:{fontSize:9,lineHeight:18,letterSpacing:1.6,color:C.olive},title:{fontFamily:'Georgia',color:C.green},body:{fontSize:13,lineHeight:25,color:'#6e7862',maxWidth:750},seal:{width:55,height:55,borderRadius:30,borderWidth:1,borderColor:'#c6ceb4',alignItems:'center',justifyContent:'center'},tabs:{gap:12,flexWrap:'wrap'},tab:{borderWidth:1,borderColor:'#d1d9c2',backgroundColor:'#faf9f0',padding:17,borderRadius:12,justifyContent:'space-between',gap:16,minHeight:115},tabActive:{backgroundColor:C.green,borderColor:C.green},tabTitle:{fontSize:14,lineHeight:23,color:C.green,fontWeight:'600'},results:{gap:20},resultTitle:{fontFamily:'Georgia',fontSize:21,lineHeight:32,color:C.green},caption:{fontSize:11,lineHeight:19,color:'#6f7962'},cards:{gap:15,flexWrap:'wrap'},card:{borderRadius:12,borderWidth:1,borderColor:'#dce0d0',backgroundColor:'#fffef7',overflow:'hidden'},imageFrame:{backgroundColor:'#f5f3e8',padding:19,position:'relative'},imageBadge:{position:'absolute',bottom:10,borderRadius:15,backgroundColor:'#fffef4ed',paddingHorizontal:9,paddingVertical:5,flexDirection:'row',alignItems:'center',gap:6},imageBadgeText:{fontSize:9,color:C.olive},productName:{fontFamily:'Georgia',fontSize:21,lineHeight:28,color:C.green},sourceRow:{justifyContent:'space-between',gap:16,flexWrap:'wrap',alignItems:'center'},smallAction:{minHeight:40,alignItems:'center',flexDirection:'row',gap:8},link:{fontSize:11,lineHeight:20,color:C.green,textDecorationLine:'underline'},guide:{backgroundColor:C.green,borderRadius:7,paddingHorizontal:16,paddingVertical:13,alignItems:'center',justifyContent:'center',gap:8,maxWidth:'100%'},guideText:{fontSize:11,lineHeight:20,color:'#f8f6e7',flexShrink:1},note:{borderTopWidth:1,borderTopColor:'#d5ddc7',paddingTop:17,gap:10,alignItems:'flex-start'},prompt:{padding:20,borderRadius:12,backgroundColor:'#f8f7ec',gap:12,alignItems:'center'}
});
