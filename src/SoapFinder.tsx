import React,{useRef,useEffect,useState} from 'react';
import {View,Text,Pressable,Image,StyleSheet,useWindowDimensions,Linking,Platform} from './localizedNative';
import {Product,photos} from './catalog';
import {getRefreshedProductImage,productArtworkLabel} from './productImages';
import {Icon} from './ui';
import OliveBranchIcon from './OliveBranchIcon';
import {useDisplayFont} from './displayFont';
import {SkinConcernId,skinConcerns,skinSelection,skincareGuideQuestion} from './skincare';
const collectionPhoto=require('../assets/products/catalog/herbal-soap-web.jpg');
type Props={ar:boolean;products:Product[];selected:SkinConcernId|null;onSelect:(id:SkinConcernId|null)=>void;onProduct:(product:Product)=>void;onAskGuide:(question:string)=>void;guideEnabled:boolean};
const icons={acne:'sun',aging:'wind',blackheads:'aperture','dry-skin':'droplet'} as const;
// Same palette as the web home page (HomeStory.web.tsx).
const P={ink:'#22382B',olive:'#8A9849',oliveLight:'#C6CE8E',grey:'#646E5A',cream:'#F3EFE3',sand:'#EFE9DA',sandHover:'#E7DFCA',card:'#FBF9F2',tin:'#F1ECE1',line:'#DCD5C1'};
const two=(n:number)=>String(n).padStart(2,'0');

export default function SoapFinder({ar,products,selected,onSelect,onProduct,onAskGuide,guideEnabled}:Props){
  const {width}=useWindowDimensions(),mobile=width<760,narrow=width<360;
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
  const display=useDisplayFont(ar),digits=useDisplayFont(false);
  const titleSize=mobile?(ar?46:42):(ar?66:62);
  return <View testID="soap-finder" style={[s.section,{paddingHorizontal:mobile?22:36,paddingVertical:mobile?44:64}]}>
    <View style={[!mobile&&row,s.heading,{alignItems:mobile?'stretch':'flex-end'}]}>
      <View style={{flex:mobile?undefined:1.15}}>
        <View style={[row,s.kicker]}><View style={s.kickerRule}/><Text style={[s.kickerText,ar&&s.kickerTextAr]}>{t('اختيارك يبدأ من هنا','A LITTLE GUIDANCE. YOUR OWN CHOICE.')}</Text></View>
        <Text accessibilityRole="header" accessibilityLabel={t('اكتشف ما يناسب بشرتك','Find your perfect soap')} testID="soap-finder-title" style={[s.title,display,align,{fontSize:titleSize,lineHeight:titleSize*(ar?1.3:1.02)}]}>
          {t('ما يناسب','FIND YOUR')}{'\n'}<Text style={{color:P.olive}}>{t('بشرتك','MATCH')}</Text>
        </Text>
      </View>
      <View style={{flex:mobile?undefined:.85,paddingBottom:mobile?0:8}}>
        <Text style={[s.body,align,ar&&s.bodyAr]}>{t('اختر ما يهمّك، واكتشف الأصناف التي تضعها شركة نابلس ضمن هذا القسم في موقعها الرسمي.','Choose a concern to explore the varieties listed in that category on the official Nablus Soap website.')}</Text>
      </View>
    </View>

    <View ref={rail} accessibilityRole="tablist" accessibilityLabel={t('اختر ما يهم بشرتك','Choose a skin concern')} testID="skin-concerns" style={[row,s.tabs]}>
      {skinConcerns.map((item,index)=>{const active=selected===item.id,hot=highlight===item.id;return <Pressable key={item.id} testID={`skin-concern-${item.id}`} accessibilityRole="tab" accessibilityLabel={ar?item.ar:item.en} accessibilityState={{selected:active}} aria-selected={active} aria-controls={`skin-results-${item.id}`} tabIndex={active||!selected&&index===0?0:-1} onHoverIn={()=>setHighlight(item.id)} onHoverOut={()=>setHighlight(null)} onFocus={()=>setHighlight(item.id)} onBlur={()=>setHighlight(null)} onPress={()=>onSelect(item.id as SkinConcernId)} style={({pressed})=>[s.tab,{width:mobile?(narrow?'100%':'48.5%'):'23.8%',minHeight:mobile?136:170,padding:mobile?16:22},(pressed||hot)&&!active&&{backgroundColor:P.sandHover},active&&s.tabActive]}>
        <View style={[row,{alignItems:'flex-start',justifyContent:'space-between'}]}>
          <Icon name={icons[item.id as SkinConcernId]} size={mobile?26:32} color={active?P.oliveLight:P.olive}/>
          <View style={[s.mark,active&&s.markActive]}><Icon name={active?'check':'plus'} size={14} color={active?P.cream:P.ink}/></View>
        </View>
        <View style={{gap:4}}>
          <Text style={[s.tabNo,digits,align,active&&{color:P.oliveLight}]}>{two(index+1)}</Text>
          <Text style={[s.tabTitle,align,{fontSize:mobile?16:19},active&&{color:P.cream}]}>{ar?item.ar:item.en}</Text>
        </View>
      </Pressable>;})}
    </View>

    {concern?<View nativeID={`skin-results-${concern.id}`} role="tabpanel" accessibilityLabel={ar?concern.ar:concern.en} testID="skin-results" style={s.results}>
      <View accessibilityLiveRegion="polite" style={[row,{gap:12,justifyContent:'space-between',alignItems:'flex-end',flexWrap:'wrap'}]}>
        <View style={{gap:6,flexShrink:1}}><Text style={[s.resultTitle,display,align,{fontSize:mobile?22:30,lineHeight:mobile?(ar?34:30):(ar?44:38)}]}>{t('اقتراحات الشركة','Company suggestions')} · {ar?concern.ar:concern.en}</Text><Text testID="skin-result-count" style={[s.caption,align]}>{recommended.length} {t('أصناف معروضة من مجموعتنا','varieties shown from our catalog')}</Text></View>
        <Pressable testID="skin-clear" accessibilityRole="button" accessibilityLabel={t('مسح الاختيار','Clear selection')} onPress={()=>onSelect(null)} style={[row,s.textAction]}><Text style={s.textActionLabel}>{t('مسح الاختيار','Clear selection')}</Text><Icon name="x" size={15} color={P.ink}/></Pressable>
      </View>
      {!!recommended.length&&<View style={[row,s.cards]}>{recommended.map(product=>{const own=!!photos[product.id],hot=highlight===product.id,shared=getRefreshedProductImage(product),imageNote=shared?.kind==='concept'?productArtworkLabel:own?t('صورة المنتج','Product photo'):t('صورة المجموعة','Collection photo');return <Pressable key={product.id} testID={`skin-product-${product.id}`} accessibilityRole="button" accessibilityLabel={`${t('عرض تفاصيل','View details')}: ${ar?product.ar:product.en}`} onHoverIn={()=>setHighlight(product.id)} onHoverOut={()=>setHighlight(null)} onFocus={()=>setHighlight(product.id)} onBlur={()=>setHighlight(null)} onPress={()=>onProduct(product)} style={({pressed})=>[s.card,mobile?[row,{width:'100%'}]:{width:width<1100?'48%':'31.5%'},hot&&{borderColor:'#C9C2AA'},pressed&&{opacity:.85}]}>
        <View style={[s.tin,mobile?{width:112,padding:10}:{padding:18}]}>
          <Image source={shared?.source||photos[product.id]||collectionPhoto} resizeMode="contain" accessibilityLabel={own?(ar?product.ar:product.en):t('صورة مجموعة أصناف نابلس','Nablus variety collection photograph')} style={{height:mobile?92:190,width:'100%'}}/>
          {!mobile&&<View style={[s.badge,ar?{right:10}:{left:10}]}><Icon name="camera" size={11} color={P.grey}/><Text style={s.badgeText}>{imageNote}</Text></View>}
        </View>
        <View style={[row,{flex:mobile?1:undefined,gap:12,padding:mobile?14:18,alignItems:'center'}]}>
          <View style={{flex:1,gap:4}}><Text style={[s.productName,align,{fontSize:mobile?16:18}]}>{ar?product.ar:product.en}</Text><Text style={[s.caption,align]}>{mobile?imageNote:t('مدرج ضمن اقتراحات الشركة','Listed in the company’s suggestions')}</Text></View>
          <View style={[s.go,hot&&{backgroundColor:P.ink}]}><Icon name={ar?'arrow-up-left':'arrow-up-right'} size={16} color={hot?P.cream:P.ink}/></View>
        </View>
      </Pressable>;})}</View>}
      {!recommended.length&&<Text testID="skin-empty" style={[s.body,align]}>{t('الأصناف المقترحة لهذا القسم غير معروضة حالياً في مجموعتنا. يمكنك مراجعة قائمة الشركة الأصلية أدناه.','The suggested varieties for this category are not currently listed in our catalog. You can review the original company list below.')}</Text>}
      {!!unavailable.length&&<Text testID="skin-unavailable" style={[s.caption,align,{lineHeight:21}]}>{t('تتضمن قائمة الشركة أيضاً أصنافاً غير معروضة هنا: ','The company’s list also includes varieties not listed here: ')}{unavailable.map(p=>ar?p.ar:p.en).join(ar?'، ':', ')}.</Text>}
      <View style={[row,s.actions]}>
        {guideEnabled&&<Pressable testID="skin-ask-guide" accessibilityRole="button" onPress={()=>onAskGuide(skincareGuideQuestion(concern.id as SkinConcernId,ar))} style={({pressed})=>[row,s.pill,pressed&&{opacity:.85}]}><OliveBranchIcon size={18}/><Text style={s.pillText}>{t('اسأل زيتونة AI عن هذه الاقتراحات','Ask Zaytouna AI about these suggestions')}</Text></Pressable>}
        <Pressable testID="skin-company-source" accessibilityRole="link" accessibilityLabel={t('عرض تصنيف الشركة الأصلي','View the original company category')} onPress={()=>void Linking.openURL(ar?concern.sourceAr:concern.sourceEn)} style={[row,s.textAction]}><Icon name="external-link" size={15} color={P.ink}/><Text style={s.textActionLabel}>{t('تصنيف الشركة الأصلي','Original company category')}</Text></Pressable>
      </View>
    </View>:<View testID="skin-select-prompt" style={[row,s.prompt]}><Icon name="sliders" size={18} color={P.olive}/><Text style={[s.body,align,{flex:1,marginTop:0}]}>{t('اختر أحد الخيارات الأربعة لعرض اقتراحات الشركة.','Select one of the four concerns to see the company’s suggestions.')}</Text></View>}

    <View style={[row,s.note]}><Icon name="info" size={15} color={P.grey}/><Text testID="skin-company-note" style={[s.caption,align,{flex:1,lineHeight:20}]}>{t('هذه اقتراحات الشركة حسب تصنيف موقعها، وليست علاجات طبية أو ضماناً لملاءمة المنتج لبشرتك. راجع مكونات المنتج قبل اختياره.','These are company suggestions based on its website categories, not medical treatments or a guarantee of suitability. Check the product’s ingredients before choosing.')}</Text></View>
  </View>;
}
const s=StyleSheet.create({
  section:{gap:34},
  heading:{gap:24},
  kicker:{alignItems:'center',gap:12},kickerRule:{width:28,height:1,backgroundColor:P.olive},
  kickerText:{fontSize:11,lineHeight:18,letterSpacing:2.4,fontWeight:'600',color:P.olive,flexShrink:1},kickerTextAr:{fontSize:14,letterSpacing:0},
  title:{marginTop:18,color:P.ink},
  body:{fontSize:15,lineHeight:26,color:P.grey,maxWidth:480},bodyAr:{fontSize:16,lineHeight:29},
  tabs:{rowGap:12,columnGap:0,flexWrap:'wrap',justifyContent:'space-between'},
  tab:{borderRadius:14,backgroundColor:P.sand,justifyContent:'space-between',gap:20},
  tabActive:{backgroundColor:P.ink,shadowColor:'#14231a',shadowOpacity:.3,shadowRadius:20,shadowOffset:{width:0,height:14},elevation:6},
  mark:{width:30,height:30,borderRadius:15,borderWidth:1,borderColor:'rgba(34,56,43,.25)',alignItems:'center',justifyContent:'center'},
  markActive:{borderColor:'rgba(243,239,227,.35)',backgroundColor:'rgba(243,239,227,.1)'},
  tabNo:{fontSize:13,fontWeight:'800',color:P.olive},
  tabTitle:{lineHeight:25,fontWeight:'700',color:P.ink},
  results:{gap:22,borderTopWidth:1,borderTopColor:P.line,paddingTop:28},
  resultTitle:{color:P.ink},
  caption:{fontSize:12,lineHeight:18,color:P.grey},
  cards:{gap:14,flexWrap:'wrap'},
  card:{borderRadius:14,borderWidth:1,borderColor:P.line,backgroundColor:P.card,overflow:'hidden'},
  tin:{backgroundColor:P.tin,justifyContent:'center',position:'relative'},
  badge:{position:'absolute',bottom:10,borderRadius:99,backgroundColor:'rgba(251,249,242,.92)',paddingHorizontal:10,paddingVertical:4,flexDirection:'row',alignItems:'center',gap:6},
  badgeText:{fontSize:11,color:P.grey},
  productName:{fontWeight:'700',color:P.ink},
  go:{width:38,height:38,borderRadius:19,borderWidth:1.4,borderColor:P.ink,alignItems:'center',justifyContent:'center'},
  actions:{gap:14,flexWrap:'wrap',alignItems:'center'},
  pill:{minHeight:50,borderRadius:99,backgroundColor:P.ink,paddingHorizontal:24,paddingVertical:12,alignItems:'center',gap:10,maxWidth:'100%'},
  pillText:{fontSize:14,lineHeight:20,fontWeight:'500',color:P.cream,flexShrink:1},
  textAction:{minHeight:44,alignItems:'center',gap:8},
  textActionLabel:{fontSize:15,fontWeight:'500',color:P.ink},
  prompt:{alignItems:'center',gap:12},
  note:{borderTopWidth:1,borderTopColor:P.line,paddingTop:18,gap:10,alignItems:'flex-start'},
});
