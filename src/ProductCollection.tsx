import React,{useState} from 'react';
import {Image,Platform,Pressable,StyleSheet,Text,TextInput,useWindowDimensions,View} from './localizedNative';
import {Product,photos} from './catalog';
import {Button,C,Chip,Icon} from './ui';
import CollectionCard from './CollectionCard';
import ProductFilm from './ProductFilm';
import {CatalogItem,CollectionGroup,productCollections,traditionalFormats} from './productCollections';
import {useTranslate} from './Localization';

export type CatalogSelection={category:string|null;format:string|null};
type Props={ar:boolean;products:Product[];name:(p:Product)=>string;selection:CatalogSelection;onSelect:(value:CatalogSelection)=>void;onProduct:(product:Product)=>void;onWorkshop:()=>void;onGift:()=>void;onScroll:(y:number)=>void;search:string;onSearch:(value:string)=>void};
export default function ProductCollection({ar,products,name,selection,onSelect,onProduct,onWorkshop,onGift,onScroll,search,onSearch}:Props){
 const translate=useTranslate();
 const {width}=useWindowDimensions(),mobile=width<760,small=width<360,tablet=width<1080;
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
 const card=(c:CatalogItem,index:number,isFormat=false)=><Pressable key={c.id} testID={`catalog-card-${c.id}`} accessibilityRole="button" accessibilityLabel={label(c)} onPress={()=>isFormat?select('traditional-soap',c.id):select(c.id)} onHoverIn={()=>setHoveredId(c.id)} onHoverOut={()=>setHoveredId(null)} onFocus={()=>setHoveredId(c.id)} onBlur={()=>setHoveredId(null)} style={({pressed})=>[a.card,{width:cardWidth},(pressed||hoveredId===c.id)&&a.cardHover]}>
  <View style={[a.cardImage,{height:mobile?155:205}]}><Image source={c.image} accessibilityLabel={label(c)} resizeMode="contain" style={a.image}/><Text style={a.number}>{String(index+1).padStart(2,'0')}</Text></View>
  <View style={[a.cardCaption,row]}><View style={{flex:1,gap:8}}><Text style={[a.cardTitle,align]}>{label(c)}</Text><Text style={[a.cardNote,align]}>{isFormat?t('الصابون التقليدي','TRADITIONAL SOAP'):t(groups.find(g=>g[0]===c.group)![1],groups.find(g=>g[0]===c.group)![2].toUpperCase())}</Text></View><View style={a.arrow}><Icon name={ar?'arrow-up-left':'arrow-up-right'} size={17}/></View></View>
 </Pressable>;
 const blendGrid=<View testID="collection-grid" style={[a.grid,row]}>{blends.map((p,index)=><CollectionCard key={p.id} product={p} name={name(p)} label={photos[p.id]?t('صورة المنتج الأصلية','ORIGINAL PRODUCT PHOTO'):t('تصوّر رقمي','DIGITAL CONCEPT')} subtitle={t('مجموعة المكونات','INGREDIENT COLLECTION')} rtl={ar} width={cardWidth} size={mobile?155:205} fit="contain" index={index} onPress={()=>onProduct(p)}/>)}</View>;
 const sectionHeading=(title:string,note?:string)=><View style={{gap:8,marginBottom:24}}><Text accessibilityRole="header" style={[a.subtitle,align]}>{title}</Text>{note&&<Text style={[a.body,align]}>{note}</Text>}</View>;

 return <View testID="collection-page" style={[a.section,{paddingHorizontal:mobile?18:32}]}>
 {!item?<>
  <View testID="collection-introduction" style={[a.hero,row,mobile&&{flexDirection:'column',gap:24}]}>
   <View style={[a.heroCopy,{width:mobile?'100%':'43%'}]}>
    <Text style={[a.kicker,align]}>NABLUS / THE COLLECTION</Text>
    <Text accessibilityRole="header" style={[a.title,align,{fontSize:mobile?36:48,lineHeight:mobile?53:65}]}>{t('حكاية نابلس،\nبأكثر من شكل.','The Nablus story.\nIn every form.')}</Text>
    <Text style={[a.body,align,{maxWidth:420}]}>{t('من قالب زيت الزيتون التقليدي إلى هدية تحمل لمستك. شاهد المجموعة، ثم اكتشف الصابون الذي يشبه ذوقك.','From a traditional olive-oil bar to a gift with your signature. Watch the collection, then find a soap that feels like you.')}</Text>
    <View style={[row,{alignItems:'center',gap:18,flexWrap:'wrap',marginTop:24}]}><Button title={t('اكتشف المنتجات','Explore the products')} icon={ar?'arrow-left':'arrow-right'} onPress={()=>onScroll(catalogY)}/><Text style={a.small}>{t('١١ مجموعة · حرفة واحدة','11 collections · one craft')}</Text></View>
   </View>
   <View style={[a.filmPanel,{width:mobile?'100%':'52%',padding:mobile?8:12}]}>
    <ProductFilm ar={ar}/>
    <View pointerEvents="none" style={[a.filmTag,{alignSelf:ar?'flex-start':'flex-end'}]}><Icon name="film" size={13}/><Text style={a.small}>{t('فيلم المجموعة · بدون صوت','THE COLLECTION · SOUND OFF')}</Text></View>
   </View>
  </View>
  <View testID="catalog-browser" onLayout={e=>setCatalogY(e.nativeEvent.layout.y)} style={a.browser}>
   <View style={[row,{justifyContent:'space-between',gap:15,flexWrap:'wrap',marginBottom:24}]}><View><Text style={[a.kicker,align]}>{t('اكتشف ما يناسبك','FIND YOUR EVERYDAY RITUAL')}</Text><Text accessibilityRole="header" style={[a.subtitle,align]}>{t('منتجاتنا','Our products')}</Text></View><Text style={a.small}>{t('صابون، وتفاصيل تستحق الاكتشاف.','Soap, and the details worth discovering.')}</Text></View>
   <View style={[a.search,row]}><Icon name="search" size={17}/><TextInput testID="catalog-search" accessibilityLabel={t('ابحث في المنتجات والمجموعات','Search products and collections')} placeholder={t('ابحث عن صابون، مكوّن أو هدية…','Search for a soap, ingredient or gift…')} placeholderTextColor={C.muted} value={search} onChangeText={onSearch} style={[a.input,align]}/>{!!search&&<Pressable accessibilityRole="button" accessibilityLabel={t('مسح البحث','Clear search')} onPress={()=>onSearch('')} style={{padding:8}}><Icon name="x" size={16}/></Pressable>}</View>
   <View style={[row,{flexWrap:'wrap',gap:8,marginTop:16,marginBottom:25}]}>{groups.map(([id,aa,en])=><Chip key={id} title={t(aa,en)} active={group===id} onPress={()=>setGroup(id)}/>)}</View>
   <View accessibilityLiveRegion="polite"><Text style={[a.count,align]}>{filtered.length} {t('مجموعة','collections')}{query?` · ${blends.length} ${t('صنف','varieties')}`:''}</Text></View>
   <View testID="catalog-categories" style={[a.grid,row]}>{filtered.map((c,i)=>card(c,i))}</View>
   {query&&formats.length>0&&<View style={a.results}>{sectionHeading(t('خيارات الصابون التقليدي','Traditional soap options'))}<View style={[a.grid,row]}>{formats.map((c,i)=>card(c,i,true))}</View></View>}
   {query&&blends.length>0&&<View style={a.results}>{sectionHeading(t('أصناف المكونات','Ingredient varieties'))}{blendGrid}</View>}
   {!filtered.length&&(!query||!blends.length&&!formats.length)&&<View testID="catalog-empty" style={a.empty}><Icon name="search" size={28}/><Text style={a.body}>{t('لم نجد منتجات تطابق بحثك. جرّب اسماً آخر أو اعرض كل المجموعات.','No products match your search. Try another name or view all collections.')}</Text><Button secondary title={t('عرض كل المجموعات','Show all collections')} onPress={()=>{onSearch('');setGroup('all');}}/></View>}
  </View>
  <View style={[a.giftBanner,row,mobile&&{flexDirection:'column',alignItems:'stretch'}]}><Icon name="gift" size={28}/><View style={{flex:1,gap:9}}><Text style={[a.cardTitle,align]}>{t('اجعلها هدية تحمل لمستك.','Make it a gift with your signature.')}</Text><Text style={[a.body,align]}>{t('اختر فكرة، وأضف اسماً وتفاصيل تشبه مناسبتك.','Choose an idea, add a name, and make the details your own.')}</Text></View><Button secondary title={t('صمّم هديتك','Design your gift')} onPress={onGift}/></View>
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
  {category?.id==='herbal-soap'&&<View style={a.results}>{sectionHeading(t('اكتشف أصناف مجموعتنا','Explore our ingredient collection'),t('صور أصلية حيث تتوفر، وتصوّرات رقمية موضّحة لبقية الأصناف.','Original photographs where available, with labeled digital concepts for the remaining varieties.'))}
   <View style={[a.search,row]}><Icon name="search" size={17}/><TextInput testID="catalog-search" accessibilityLabel={t('ابحث عن صنف','Search varieties')} value={search} onChangeText={onSearch} placeholder={t('ابحث عن مكوّن…','Search for an ingredient…')} style={[a.input,align]}/>{!!search&&<Pressable accessibilityRole="button" accessibilityLabel={t('مسح البحث','Clear search')} onPress={()=>onSearch('')} style={{padding:8}}><Icon name="x" size={16}/></Pressable>}</View>
   <View style={[row,{gap:8,flexWrap:'wrap',marginVertical:18}]}>{[['all','الكل','All'],['herbal','أعشاب ونباتات','Botanical'],['fruit','فاكهة','Fruit'],['milk-spice','حليب وتوابل','Milk & spice']].map(([f,aa,en])=><Chip key={f} title={t(aa,en)} active={family===f} onPress={()=>setFamily(f)}/>)}</View>{blendGrid}{!blends.length&&<Text style={[a.body,align]}>{t('لا توجد أصناف تطابق بحثك.','No varieties match your search.')}</Text>}
  </View>}
  {format&&<View style={a.results}>{sectionHeading(t('اكتشف خيارات التغليف الأخرى','Explore the other wrapping styles'))}<View style={[a.grid,row]}>{traditionalFormats.filter(c=>c.id!==format.id).map((c,i)=>card(c,i,true))}</View></View>}
  {category?.id!=='herbal-soap'&&category?.id!=='traditional-soap'&&<View style={a.results}>{sectionHeading(t('قد يعجبك أيضاً','You might also like'))}<View style={[a.grid,row]}>{productCollections.filter(c=>c.id!==category?.id).filter(c=>c.group===item.group||c.id==='traditional-soap').slice(0,3).map((c,i)=>card(c,i))}</View></View>}
 </>}
 </View>;
}
const a=StyleSheet.create({
 section:{paddingTop:32,paddingBottom:42},hero:{justifyContent:'space-between',alignItems:'center',gap:24,paddingBottom:40},heroCopy:{gap:18},kicker:{fontSize:10,letterSpacing:2,color:C.olive,fontWeight:'600'},title:{color:C.green,fontFamily:Platform.OS==='web'?'Georgia':undefined,fontWeight:'500'},body:{fontSize:14,lineHeight:26,color:'#697461',flexShrink:1},small:{fontSize:10,lineHeight:18,color:'#697461'},filmPanel:{alignItems:'center',justifyContent:'center',backgroundColor:'#e9e8dc',borderRadius:15,overflow:'hidden'},ring:{position:'absolute',height:370,width:370,borderRadius:190,borderWidth:1,borderColor:'#c9cdb7'},ringInner:{position:'absolute',height:300,width:300,borderRadius:155,backgroundColor:'#dee2cc'},filmTag:{marginTop:8,flexDirection:'row',alignItems:'center',gap:7,backgroundColor:'#fffefbef',borderRadius:5,padding:8},browser:{borderTopWidth:1,borderColor:'#d9ddce',paddingTop:34},subtitle:{fontSize:29,lineHeight:42,color:C.green,fontFamily:Platform.OS==='web'?'Georgia':undefined},search:{borderWidth:1,borderColor:'#d8ddcf',backgroundColor:C.white,borderRadius:7,alignItems:'center',paddingHorizontal:14,gap:10},input:{flex:1,minWidth:0,paddingVertical:14,minHeight:48,fontSize:13,color:C.green},count:{fontSize:10,lineHeight:18,color:C.olive,marginBottom:18},grid:{flexWrap:'wrap',columnGap:'2%',rowGap:28,alignItems:'flex-start'},card:{borderRadius:9,overflow:'hidden',backgroundColor:C.white,borderWidth:1,borderColor:'#e1e4d8'},cardHover:{borderColor:'#9baa88',backgroundColor:'#f2f4ea'},cardImage:{padding:15,backgroundColor:'#f1f0e8',position:'relative'},image:{width:'100%',height:'100%'},number:{position:'absolute',top:10,left:11,color:'#53644b',fontSize:10,backgroundColor:'#fffefbdc',paddingHorizontal:7,paddingVertical:4,borderRadius:3},cardCaption:{padding:17,alignItems:'center',gap:8},cardTitle:{fontSize:16,lineHeight:25,color:C.green,fontWeight:'500'},cardNote:{fontSize:9,lineHeight:16,letterSpacing:.7,color:C.olive},arrow:{height:30,width:30,borderRadius:16,backgroundColor:'#eaf0e0',alignItems:'center',justifyContent:'center'},results:{marginTop:42,paddingTop:28,borderTopWidth:1,borderColor:C.line},empty:{alignItems:'center',padding:30,gap:20},giftBanner:{marginTop:40,padding:24,borderRadius:10,backgroundColor:'#e7eddd',gap:24,alignItems:'center'},crumb:{paddingVertical:7},link:{fontSize:12,color:C.green,textDecorationLine:'underline'},detail:{alignItems:'center',justifyContent:'space-between',gap:26},detailImage:{backgroundColor:'#efeee5',padding:20,borderRadius:10},photoCaption:{fontSize:10,lineHeight:18,color:C.olive,marginTop:12},detailTitle:{fontSize:33,lineHeight:46,color:C.green,fontFamily:Platform.OS==='web'?'Georgia':undefined},intro:{fontSize:17,lineHeight:29,color:C.green},ingredients:{backgroundColor:'#e9eedf',padding:18,borderRadius:8,gap:8},
});
