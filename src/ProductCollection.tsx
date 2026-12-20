import React,{useState} from 'react';
import {Image,Pressable,StyleSheet,Text,TextInput,useWindowDimensions,View} from './localizedNative';
import {DISPLAY} from './displayFont';
import {Product,photos} from './catalog';
import {Button,C,Chip,Icon} from './ui';
import CollectionCard from './CollectionCard';
import {ingredientIllustrations,ingredientArtworkLabel} from './IngredientArtwork';
import HoverCard from './HoverCard';
import ProductFilm from './ProductFilm';
import CollectionHero from './CollectionHero';
import {LiquidSoapGallery} from './LiquidSoapCollection';
import {CatalogItem,CollectionGroup,productCollections,traditionalFormats} from './productCollections';
import {useTranslate} from './Localization';

export type CatalogSelection={category:string|null;format:string|null};
type Props={ar:boolean;products:Product[];name:(p:Product)=>string;selection:CatalogSelection;onSelect:(value:CatalogSelection)=>void;onProduct:(product:Product,ingredientArtwork?:boolean)=>void;onWorkshop:()=>void;onGift:()=>void;onScroll:(y:number)=>void;search:string;onSearch:(value:string)=>void};
export default function ProductCollection({ar,products,name,selection,onSelect,onProduct,onWorkshop,onGift,onScroll,search,onSearch}:Props){
 const translate=useTranslate();
 const {width}=useWindowDimensions(),mobile=width<760,small=width<360,tablet=width<1080;
 // Keep the collection film compact and proportional instead of filling the viewport.
 const filmHeight=Math.min(360,(Math.min(width,1300)-(mobile?36:64))*9/16);
 const [group,setGroup]=useState<CollectionGroup|'all'>('all'),[family,setFamily]=useState('all'),[catalogY,setCatalogY]=useState(0),[hoveredId,setHoveredId]=useState<string|null>(null);
 const t=(a:string,e:string)=>ar?a:e,align={textAlign:ar?'right':'left'} as const,row={flexDirection:ar?'row-reverse':'row'} as const;
 const category=productCollections.find(c=>c.id===selection.category),format=traditionalFormats.find(c=>c.id===selection.format),item=format||category;
 const label=(c:CatalogItem)=>ar?c.ar:c.en;
 const normalized=(v:string)=>v.normalize('NFKD').replace(/[\u064b-\u065f\u0670]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').toLowerCase().trim();
 const query=normalized(search),matches=(...v:string[])=>v.some(text=>normalized(text).includes(query)||normalized(translate(text)).includes(query));
 const cardWidth=small?'100%':mobile||tablet?'49%':'32%';
 const filtered=productCollections.filter(c=>(group==='all'||c.group===group)&&matches(c.ar,c.en,c.introAr,c.introEn));
 const blends=products.filter(p=>matches(p.ar,p.en)&&(!category||family==='all'||p.family===family||(family==='herbal'&&['floral','classic','citrus'].includes(p.family))||(family==='milk-spice'&&['milk','spice','mineral'].includes(p.family))));
 const formats=query?traditionalFormats.filter(c=>matches(c.ar,c.en)):traditionalFormats;
 const select=(category:string|null,format:string|null=null)=>onSelect({category,format});
 const groups:[CollectionGroup|'all',string,string][]=[['all','كل المجموعات','All collections'],['traditional','التراث والتقليد','Heritage'],['botanical','الأعشاب والمكونات','Botanical'],['everyday','كل يوم','Everyday'],['gifts','هدايا ولمسات خاصة','Gifting']];
 const groupName=(c:CatalogItem)=>{const g=groups.find(g=>g[0]===c.group)!;return t(g[1],g[2].toUpperCase());};
 const card=(c:CatalogItem,index:number,isFormat=false)=><HoverCard key={c.id} testID={`catalog-card-${c.id}`} label={label(c)} onPress={()=>isFormat?select('traditional-soap',c.id):select(c.id)} rtl={ar} width={cardWidth} index={index}
  compact={mobile&&!small} mediaHeight={mobile?150:250} badge={String(index+1).padStart(2,'0')} title={label(c)} note={isFormat?t('الصابون التقليدي','TRADITIONAL SOAP'):groupName(c)}
  media={<Image source={c.image} accessibilityLabel={label(c)} resizeMode="cover" style={a.image}/>}/>;
 const illustrationFor=(p:Product)=>category?.id==='herbal-soap'?ingredientIllustrations[p.id]:undefined;
 const blendGrid=<View testID="collection-grid" style={[a.grid,row]}>{blends.map((p,index)=><CollectionCard key={p.id} product={p} name={name(p)} label={illustrationFor(p)?ingredientArtworkLabel:photos[p.id]?t('صورة المنتج الأصلية','ORIGINAL PRODUCT PHOTO'):t('تصوّر رقمي','DIGITAL CONCEPT')} subtitle={t('مجموعة المكونات','INGREDIENT COLLECTION')} rtl={ar} width={cardWidth} size={mobile?190:250} fit="contain" illustration={illustrationFor(p)} index={index} onPress={()=>onProduct(p,!!illustrationFor(p))}/>)}</View>;
 const sectionHeading=(title:string,note?:string)=><View style={{gap:8,marginBottom:24}}><Text accessibilityRole="header" style={[a.subtitle,align]}>{title}</Text>{note&&<Text style={[a.body,align]}>{note}</Text>}</View>;

 return <View testID="collection-page" style={[a.section,{paddingHorizontal:mobile?18:32}]}>
 {!item?<>
  <CollectionHero ar={ar} products={products} name={name} onProduct={onProduct} onExplore={()=>onScroll(catalogY)}>
  <View testID="collection-film-bleed" style={{width:'100%',maxWidth:640,alignSelf:'center',borderRadius:14,overflow:'hidden'}}>
   <ProductFilm ar={ar} fill height={filmHeight}/>
   <Pressable testID="collection-film-next" accessibilityRole="button" accessibilityLabel={t('تابع إلى المجموعة','Continue to the collection')} onPress={()=>onScroll(catalogY)} style={(state)=>[a.next,mobile?(ar?{right:20}:{left:20}):{left:'50%',marginLeft:-24},(state.pressed||(state as {hovered?:boolean}).hovered)&&{backgroundColor:'#22382B'}]}><Icon name="chevron-down" size={22} color="#F3EFE3"/></Pressable>
  </View>
  </CollectionHero>
  <View testID="catalog-browser" onLayout={e=>setCatalogY(e.nativeEvent.layout.y)} style={[a.browser,{borderTopWidth:0,paddingTop:mobile?36:56}]}>
   <View style={[row,{justifyContent:'space-between',alignItems:'flex-end',gap:15,flexWrap:'wrap',marginBottom:30}]}><View style={{gap:14}}><View style={[row,a.kickerRow]}><View style={a.rule}/><Text style={[a.kicker,ar&&{letterSpacing:0,fontSize:14}]}>{t('اكتشف ما يناسبك','FIND YOUR EVERYDAY RITUAL')}</Text></View><Text accessibilityRole="header" style={[a.subtitle,align,{fontSize:mobile?38:54,lineHeight:mobile?50:68}]}>{t('منتجاتنا','Our products')}</Text></View><Text style={[a.body,{maxWidth:320},align]}>{t('صابون، وتفاصيل تستحق الاكتشاف.','Soap, and the details worth discovering.')}</Text></View>
   <View style={[a.search,row]}><Icon name="search" size={17}/><TextInput testID="catalog-search" accessibilityLabel={t('ابحث في المنتجات والمجموعات','Search products and collections')} placeholder={t('ابحث عن صابون، مكوّن أو هدية…','Search for a soap, ingredient or gift…')} placeholderTextColor={C.muted} value={search} onChangeText={onSearch} style={[a.input,align]}/>{!!search&&<Pressable accessibilityRole="button" accessibilityLabel={t('مسح البحث','Clear search')} onPress={()=>onSearch('')} style={{padding:8}}><Icon name="x" size={16}/></Pressable>}</View>
   <View style={[row,{flexWrap:'wrap',gap:8,marginTop:16,marginBottom:25}]}>{groups.map(([id,aa,en])=><Chip key={id} title={t(aa,en)} active={group===id} onPress={()=>setGroup(id)}/>)}</View>
   <View accessibilityLiveRegion="polite"><Text style={[a.count,align]}>{filtered.length} {t('مجموعة','collections')}{query?` · ${blends.length} ${t('صنف','varieties')}`:''}</Text></View>
   <View testID="catalog-categories" style={[a.grid,row]}>{filtered.map((c,i)=>card(c,i))}</View>
   {!!query&&formats.length>0&&<View style={a.results}>{sectionHeading(t('خيارات الصابون التقليدي','Traditional soap options'))}<View style={[a.grid,row]}>{formats.map((c,i)=>card(c,i,true))}</View></View>}
   {!!query&&blends.length>0&&<View style={a.results}>{sectionHeading(t('أصناف المكونات','Ingredient varieties'))}{blendGrid}</View>}
   {!filtered.length&&(!query||!blends.length&&!formats.length)&&<View testID="catalog-empty" style={a.empty}><Icon name="search" size={28}/><Text style={a.body}>{t('لم نجد منتجات تطابق بحثك. جرّب اسماً آخر أو اعرض كل المجموعات.','No products match your search. Try another name or view all collections.')}</Text><Button secondary title={t('عرض كل المجموعات','Show all collections')} onPress={()=>{onSearch('');setGroup('all');}}/></View>}
  </View>
  <View style={[a.giftBanner,row,mobile&&{flexDirection:'column',alignItems:'stretch',padding:26}]}>
   <View style={a.giftIcon}><Icon name="gift" size={26} color="#C6CE8E"/></View>
   <View style={{flex:1,gap:10}}><Text accessibilityRole="header" style={[a.giftTitle,align,{fontSize:mobile?28:36,lineHeight:mobile?40:50}]}>{t('اجعلها هدية تحمل لمستك.','Make it a gift with your signature.')}</Text><Text style={[a.body,align,{color:'#C3C9B2',fontSize:15}]}>{t('اختر فكرة، وأضف اسماً وتفاصيل تشبه مناسبتك.','Choose an idea, add a name, and make the details your own.')}</Text></View>
   <Pressable accessibilityRole="button" accessibilityLabel={t('صمّم هديتك','Design your gift')} onPress={onGift} style={(state)=>[row,a.giftButton,(state.pressed||(state as {hovered?:boolean}).hovered)&&{backgroundColor:'#FFFFFF'}]}><Text style={a.giftButtonText}>{t('صمّم هديتك','Design your gift')}</Text><Icon name={ar?'arrow-left':'arrow-right'} size={17} color="#22382B"/></Pressable>
  </View>
 </>:<>
  <View testID="catalog-breadcrumbs" style={[row,{alignItems:'center',gap:9,flexWrap:'wrap',marginBottom:30}]}>
   <Pressable accessibilityRole="button" accessibilityLabel={t('كل المنتجات','All products')} onPress={()=>select(null)} style={a.crumb}><Text style={a.link}>{t('المنتجات','Products')}</Text></Pressable><Icon name={ar?'chevron-left':'chevron-right'} size={13}/>
   {format?<><Pressable accessibilityRole="button" onPress={()=>select(category!.id)} style={a.crumb}><Text style={a.link}>{label(category!)}</Text></Pressable><Icon name={ar?'chevron-left':'chevron-right'} size={13}/><Text style={a.small}>{label(format)}</Text></>:<Text style={a.small}>{label(item)}</Text>}
  </View>
  <View testID={`catalog-detail-${item.id}`} style={[a.detail,row,mobile&&{flexDirection:'column'}]}>
   <View style={{width:mobile?'100%':'43%'}}><View style={[a.detailImage,{height:mobile?245:330}]}><Image source={item.image} accessibilityLabel={label(item)} resizeMode="contain" style={a.image}/></View><Text style={[a.photoCaption,align]}>{t('من الصور الأصلية لمجموعة شركة صابون نابلس','From the original Nablus Soap Company collection')}</Text></View>
   <View style={{width:mobile?'100%':'51%',gap:17}}><Text style={[a.kicker,align]}>{t('مجموعة نابلس','THE NABLUS COLLECTION')}</Text><Text accessibilityRole="header" style={[a.detailTitle,align]}>{label(item)}</Text><Text style={[a.intro,align]}>{t(item.introAr,item.introEn)}</Text><Text style={[a.body,align]}>{t(item.noteAr,item.noteEn)}</Text>
    {item.group==='traditional'&&item.id!=='arabisc-design-soap'&&<View style={a.ingredients}><Text style={[a.cardTitle,align]}>{t('المكونات الأساسية','The essentials')}</Text><Text style={[a.body,align]}>{t('زيت زيتون طبيعي بكر، مادة قلوية للتصبّن، ماء.','Virgin natural olive oil, lye for saponification, water.')}</Text></View>}
    <View style={{alignSelf:mobile?'stretch':ar?'flex-end':'flex-start',marginTop:4}}><Button secondary title={item.group==='gifts'?t('صمّم هديتك','Design your gift'):t('جرّب صناعة صابونتك','Try making your own soap')} icon={item.group==='gifts'?'gift':'droplet'} onPress={item.group==='gifts'?onGift:onWorkshop}/></View>
   </View>
  </View>
  {category?.id==='traditional-soap'&&!format&&<View style={a.results}>{sectionHeading(t('ثلاث طرق لتقديم الحكاية','Three ways to wrap the story'),t('اختر التغليف لتكتشف تفاصيله.','Choose a wrapping style to explore the details.'))}<View style={[a.grid,row]}>{traditionalFormats.map((c,i)=>card(c,i,true))}</View></View>}
  {category?.id==='herbal-soap'&&<View style={a.results}>{sectionHeading(t('اكتشف أصناف مجموعتنا','Explore our ingredient collection'),t('استكشف الأصناف. الصور التوضيحية المولّدة بالذكاء الاصطناعي وصور المنتجات الأصلية مميّزة بوضوح.','Explore the varieties. AI-generated illustrations and original product photographs are clearly labeled.'))}
   <View style={[a.search,row]}><Icon name="search" size={17}/><TextInput testID="catalog-search" accessibilityLabel={t('ابحث عن صنف','Search varieties')} value={search} onChangeText={onSearch} placeholder={t('ابحث عن مكوّن…','Search for an ingredient…')} style={[a.input,align]}/>{!!search&&<Pressable accessibilityRole="button" accessibilityLabel={t('مسح البحث','Clear search')} onPress={()=>onSearch('')} style={{padding:8}}><Icon name="x" size={16}/></Pressable>}</View>
   <View style={[row,{gap:8,flexWrap:'wrap',marginVertical:18}]}>{[['all','الكل','All'],['herbal','أعشاب ونباتات','Botanical'],['fruit','فاكهة','Fruit'],['milk-spice','حليب وتوابل','Milk & spice']].map(([f,aa,en])=><Chip key={f} title={t(aa,en)} active={family===f} onPress={()=>setFamily(f)}/>)}</View>{blendGrid}{!blends.length&&<Text style={[a.body,align]}>{t('لا توجد أصناف تطابق بحثك.','No varieties match your search.')}</Text>}
  </View>}
  {category?.id==='liquid-soap'&&<LiquidSoapGallery rtl={ar} search={search} onSearch={onSearch} onProduct={onProduct}/>}
  {format&&<View style={a.results}>{sectionHeading(t('اكتشف خيارات التغليف الأخرى','Explore the other wrapping styles'))}<View style={[a.grid,row]}>{traditionalFormats.filter(c=>c.id!==format.id).map((c,i)=>card(c,i,true))}</View></View>}
  {category?.id!=='herbal-soap'&&category?.id!=='traditional-soap'&&<View style={a.results}>{sectionHeading(t('قد يعجبك أيضاً','You might also like'))}<View style={[a.grid,row]}>{productCollections.filter(c=>c.id!==category?.id).filter(c=>c.group===item.group||c.id==='traditional-soap').slice(0,3).map((c,i)=>card(c,i))}</View></View>}
 </>}
 </View>;
}
const a=StyleSheet.create({
 section:{paddingTop:32,paddingBottom:42},next:{position:'absolute',bottom:26,width:48,height:48,borderRadius:24,alignItems:'center',justifyContent:'center',backgroundColor:'rgba(34,56,43,.72)'},hero:{justifyContent:'space-between',alignItems:'center',gap:24,paddingBottom:40},heroCopy:{gap:18},kicker:{fontSize:12,lineHeight:18,letterSpacing:2.4,color:'#8A9849',fontWeight:'600'},kickerRow:{alignItems:'center',gap:12},rule:{width:28,height:1,backgroundColor:'#8A9849'},title:{color:'#22382B',fontFamily:DISPLAY},body:{fontSize:15,lineHeight:27,color:'#646E5A',flexShrink:1},small:{fontSize:12,lineHeight:18,color:'#646E5A'},filmPanel:{alignItems:'center',justifyContent:'center',backgroundColor:'#e9e8dc',borderRadius:15,overflow:'hidden'},ring:{position:'absolute',height:370,width:370,borderRadius:190,borderWidth:1,borderColor:'#c9cdb7'},ringInner:{position:'absolute',height:300,width:300,borderRadius:155,backgroundColor:'#dee2cc'},filmTag:{marginTop:8,flexDirection:'row',alignItems:'center',gap:7,backgroundColor:'#fffefbef',borderRadius:5,padding:8},browser:{borderTopWidth:1,borderColor:'#d9ddce',paddingTop:34},subtitle:{fontSize:29,lineHeight:42,color:'#22382B',fontFamily:DISPLAY},search:{borderWidth:1,borderColor:'#DCD5C1',backgroundColor:'#FBF9F2',borderRadius:99,alignItems:'center',paddingHorizontal:20,gap:12},input:{flex:1,minWidth:0,paddingVertical:14,minHeight:54,fontSize:15,color:'#22382B'},count:{fontSize:12,lineHeight:18,letterSpacing:1,color:'#8A9849',fontWeight:'600',marginBottom:20},grid:{flexWrap:'wrap',columnGap:'2%',rowGap:30,alignItems:'flex-start'},card:{borderRadius:9,overflow:'hidden',backgroundColor:C.white,borderWidth:1,borderColor:'#e1e4d8'},cardHover:{borderColor:'#9baa88',backgroundColor:'#f2f4ea'},cardImage:{padding:15,backgroundColor:'#f1f0e8',position:'relative'},image:{width:'100%',height:'100%'},number:{position:'absolute',top:10,left:11,color:'#53644b',fontSize:10,backgroundColor:'#fffefbdc',paddingHorizontal:7,paddingVertical:4,borderRadius:3},cardCaption:{padding:17,alignItems:'center',gap:8},cardTitle:{fontSize:16,lineHeight:25,color:C.green,fontWeight:'500'},cardNote:{fontSize:9,lineHeight:16,letterSpacing:.7,color:C.olive},arrow:{height:30,width:30,borderRadius:16,backgroundColor:'#eaf0e0',alignItems:'center',justifyContent:'center'},results:{marginTop:42,paddingTop:28,borderTopWidth:1,borderColor:C.line},empty:{alignItems:'center',padding:30,gap:20},giftBanner:{marginTop:56,paddingHorizontal:44,paddingVertical:40,borderRadius:26,backgroundColor:'#22382B',gap:28,alignItems:'center'},giftIcon:{width:60,height:60,borderRadius:30,borderWidth:1,borderColor:'rgba(243,239,227,.25)',alignItems:'center',justifyContent:'center'},giftTitle:{fontFamily:DISPLAY,color:'#F3EFE3'},pill:{alignItems:'center',justifyContent:'center',gap:12,minHeight:54,paddingHorizontal:30,borderRadius:99,backgroundColor:'#22382B'},pillText:{fontSize:15,fontWeight:'600',color:'#F3EFE3'},giftButton:{alignItems:'center',justifyContent:'center',gap:12,minHeight:54,paddingHorizontal:30,borderRadius:99,backgroundColor:'#F3EFE3'},giftButtonText:{fontSize:15,fontWeight:'600',color:'#22382B'},crumb:{paddingVertical:7},link:{fontSize:12,color:C.green,textDecorationLine:'underline'},detail:{alignItems:'center',justifyContent:'space-between',gap:26},detailImage:{backgroundColor:'#efeee5',padding:20,borderRadius:10},photoCaption:{fontSize:10,lineHeight:18,color:C.olive,marginTop:12},detailTitle:{fontSize:33,lineHeight:46,color:C.green,fontFamily:DISPLAY},intro:{fontSize:17,lineHeight:29,color:C.green},ingredients:{backgroundColor:'#e9eedf',padding:18,borderRadius:8,gap:8},
});
