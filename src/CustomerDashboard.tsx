import React,{useRef,useState} from 'react';
import {View,Text,Pressable,StyleSheet,useWindowDimensions,Image} from './localizedNative';
import {DISPLAY} from './displayFont';
import {StudioState,Product,initialSettings} from './catalog';
import {Language,words} from './i18n';
import {C,Icon,Button,ProductVisual} from './ui';
import {translateText} from './translations';
import {productName} from './localizedContent';
import WorldBanner from './WorldBanner';
import DiscoverAtelier,{AtelierPreview} from './DiscoverAtelier';
import SoapFinder from './SoapFinder';
import {SkinConcernId} from './skincare';
import SoapShowcase from './SoapShowcase';
import {DiscoverMotionStyles,DiscoverOilThread,useDiscoverMotion} from './DiscoverMotion';
import HomeStory,{homeStoryAvailable} from './HomeStory';

type Props={state:StudioState;language:Language;onWorkshop:()=>void;onGlobalReach:()=>void;onFactory:()=>void;onGiftDesign:()=>void;onStory:()=>void;onCollection:()=>void;onRewards:()=>void;onProduct:(p:Product)=>void;skinConcern:SkinConcernId|null;onSkinConcern:(id:SkinConcernId|null)=>void;onAskGuide:(question:string)=>void};
const craftPhotos=[require('../assets/story/heritage-hero.jpg'),require('../assets/story/company-workshop.jpg'),require('../assets/story/company-soap-detail.jpg')];

export default function CustomerDashboard({state,language,onWorkshop,onGlobalReach,onFactory,onGiftDesign,onStory,onCollection,onRewards,onProduct,skinConcern,onSkinConcern,onAskGuide}:Props){
 const width=useWindowDimensions().width,mobile=width<760,ar=language==='ar',t=(a:string,e:string)=>ar?a:e;
 const root=useRef<View>(null);useDiscoverMotion(root,mobile);
 const [chapter,setChapter]=useState(0),row={flexDirection:ar?'row-reverse':'row'} as const,align={textAlign:ar?'right':'left'} as const;
 const available=state.products.filter(p=>p.active),latest=state.designs[0];
 const headline=state.settings.contentTranslations?.[language]?.title||(language!=='ar'&&language!=='en'?translateText('A little Nablus.\nA lot of you.',language):language==='ar'?(state.settings.titleAr===initialSettings.titleAr?'حكاية نابلس.\nبلمستك أنت.':state.settings.titleAr):language==='en'?(state.settings.titleEn===initialSettings.titleEn?'A little Nablus.\nA lot of you.':state.settings.titleEn):words[language][33]);
 const intro=state.settings.contentTranslations?.[language]?.body||(language!=='ar'&&language!=='en'?translateText('From the first drop of olive oil to a bar with your signature. Discover the craft, imagine a moment, and make a story of your own.',language):language==='ar'?(state.settings.bodyAr===initialSettings.bodyAr?'من أوّل قطرة زيت إلى صابونة تحمل لمستك. اكتشف الحرفة، تخيّل لحظتك، وابدأ حكاية تخصّك.':state.settings.bodyAr):language==='en'?(state.settings.bodyEn===initialSettings.bodyEn?'From the first drop of olive oil to a bar with your signature. Discover the craft, imagine a moment, and make a story of your own.':state.settings.bodyEn):words[language][34]);
 const chapters=[
  {no:'01',icon:'droplet' as const,title:t('من شجرة الزيتون','From the olive tree'),body:t('يبدأ عالم نابلس بزيت الزيتون. اكتشف المكونات التي ترتبط بهذه الحرفة، واختر اللمسة التي تفضّلها.','The Nablus story begins with olive oil. Explore ingredients connected with the craft, then choose a touch of your own.')},
  {no:'02',icon:'feather' as const,title:t('حكاية تحملها الأيدي','A story carried by hands'),body:t('تعرّف إلى حرفة الصابون في نابلس، من الخلط والتشكيل إلى القطع والتجفيف والتغليف.','Meet the soap craft of Nablus through blending, molding, cutting, curing and wrapping.')},
  {no:'03',icon:'zap' as const,title:t('وأنت، الفصل التالي','You are the next chapter'),body:t('من وصفك إلى تصميم هدية يحمل اسمك. اختَر المكونات والألوان التي يحبها شخصك المفضل، وشاهد التصميم جاهزاً للحفظ.','Turn your description into a gift design with your signature. Describe the ingredients and colors your favorite person loves and see a complete design ready to save.')},
 ];
 const featured=['fig','mint','lavender'].map(id=>available.find(p=>p.id===id)).filter((p):p is Product=>!!p);
 const finder=<SoapFinder ar={ar} products={state.products} selected={skinConcern} onSelect={onSkinConcern} onProduct={onProduct} onAskGuide={onAskGuide} guideEnabled={state.settings.assistantEnabled}/>;
 if(homeStoryAvailable)return <View ref={root} testID="customer-dashboard" style={a.page}>
  <HomeStory state={state} language={language} headline={headline} intro={intro} skin={skinConcern} onSkinConcern={onSkinConcern} onAskGuide={onAskGuide} preview={<AtelierPreview state={state} ar={ar}/>} onWorkshop={onWorkshop} onStory={onStory} onCollection={onCollection} onProduct={onProduct} onGiftDesign={onGiftDesign} onRewards={onRewards} onGlobalReach={onGlobalReach} onFactory={onFactory}/>
 </View>;
 return <View ref={root} testID="customer-dashboard" style={a.page}>
  <DiscoverMotionStyles/>
  <>
  <DiscoverOilThread/>
  <View style={[a.topline,row,mobile&&{paddingHorizontal:22}]}>
   <View style={[row,{alignItems:'center',gap:9}]}><View style={a.liveDot}/><Text style={a.toplineText}>{t('نابلس، فلسطين · زيت زيتون وحكايات','NABLUS, PALESTINE · OLIVE OIL & STORIES')}</Text></View>
   <Text style={a.toplineText}>{t('مساحتك للإبداع','YOUR PERSONAL ATELIER')}</Text>
  </View>

  <SoapShowcase products={state.products} language={language} headline={headline} intro={intro} customHeadline={!!state.settings.contentTranslations?.[language]?.title} customIntro={!!state.settings.contentTranslations?.[language]?.body} onWorkshop={onWorkshop} onGift={onGiftDesign} onProduct={onProduct}/>
  </>

  <View testID="discover-reveal-world"><WorldBanner ar={ar} onExplore={onGlobalReach} onFactory={onFactory}/></View>

  <View testID="discover-reveal-passport" style={[row,a.journey,mobile&&{flexWrap:'wrap',padding:22,marginHorizontal:22}]}>
   <View style={[row,{gap:15,alignItems:'center',flex:1,minWidth:180}]}><View style={a.journeyIcon}><Icon name="bookmark" size={20}/></View><View style={{flexShrink:1}}><Text style={a.journeyLabel}>{t('جواز رحلتك','YOUR ATELIER PASSPORT')}</Text><Text style={a.journeyTitle}>{latest?t('حكايتك مستمرة.','Your story is taking shape.'):t('هنا تبدأ حكايتك.','Your next chapter starts here.')}</Text></View></View>
   <View style={[row,a.journeyStats]}><View><Text style={a.statValue}>{state.designs.length.toString().padStart(2,'0')}</Text><Text style={a.statLabel}>{t('تصاميمك','your designs')}</Text></View><View style={a.statDivider}/><View><Text style={a.statValue}>{state.points}</Text><Text style={a.statLabel}>{t('نقاطك','your points')}</Text></View></View>
   <Pressable testID="discover-passport" accessibilityRole="button" accessibilityLabel="Open my passport" onPress={onRewards} style={[row,a.passportLink]}><Text style={a.linkText}>{t('افتح مجموعتي','Open my collection')}</Text><Icon name={ar?'arrow-up-left':'arrow-up-right'} size={16}/></Pressable>
  </View>

  <View style={[a.section,mobile&&{paddingHorizontal:22,paddingVertical:38}]}>
   <View testID="discover-reveal-create" style={[a.create,!mobile&&row,mobile&&{padding:23}]}>
    <View style={{flex:1,minWidth:0}}>
     <View style={[row,{alignItems:'center',gap:10}]}><Icon name="zap" size={16} color="#987c3c"/><Text style={a.kicker}>{t('صمّم بطريقتك.','YOUR CREATIVITY. YOUR WAY.')}</Text></View>
     <Text style={[a.sectionTitle,align]}>{t('فكرتك، من أول لمسة.','Your idea, from the first touch.')}</Text>
     <Text style={[a.body,align]}>{t('عش صناعة الصابون: اجمع المكونات، حرّك المزيج، صبّه وقطّعه واختمه ثم غلّفه بذوقك. أو صف هديتك لتحصل على تصميم رقمي جاهز مباشرة.','Gather ingredients, stir, pour, cut, stamp, dry and wrap your own soap. Or describe a gift for a complete digital design, ready immediately.')}</Text>
     <View style={[row,a.actions]}><Button title={t('اصنع صابونتك','Create Your Own Soap')} onPress={onWorkshop}/>{state.settings.assistantEnabled&&<Button title={t('صمّم هدية بالوصف','Design a gift from words')} secondary icon="zap" onPress={onGiftDesign}/>}</View>
    </View>
    <Pressable testID="discover-collection-photo" accessibilityRole="button" accessibilityLabel="Explore the collection" onPress={onCollection} style={[a.createArt,{width:mobile?'100%':'35%',height:mobile?235:300}]}>
     <View pointerEvents="none" style={a.createCircle}/><Image source={require('../assets/products/catalog/bar-luxury-wrapped-web.jpg')} resizeMode="contain" style={{width:'90%',height:'85%',transform:[{rotate:'-7deg'}]}} accessibilityLabel={t('صورة مصنع','FACTORY PHOTO')}/>
     <View style={[row,a.createArtLabel]}><Icon name="camera" size={12}/><Text style={a.productSub}>{t('من مجموعة نابلس','From the Nablus collection')}</Text><Icon name={ar?'arrow-up-left':'arrow-up-right'} size={16}/></View>
    </Pressable>
   </View>
  </View>

  <View testID="discover-reveal-craft" style={[a.craft,!mobile&&row,mobile&&{marginHorizontal:22,padding:24,gap:30}]}>
   <View style={{flex:mobile?undefined:1,minWidth:0}}>
    <Text style={[a.craftKicker,align]}>{t('حرفة عريقة. فصل جديد.','AN OLD CRAFT. A NEW CHAPTER.')}</Text>
    <Text style={[a.craftTitle,align]}>{t('كل قطعة،\nتحمل حكاية.','Every bar has\na story to tell.')}</Text>
    <View style={{gap:5,marginTop:28}}>{chapters.map((item,i)=><Pressable testID={`discover-chapter-${i}`} accessibilityRole="button" accessibilityLabel={`Craft chapter ${i+1}`} accessibilityState={{selected:chapter===i}} aria-pressed={chapter===i} key={item.no} onPress={()=>setChapter(i)} style={[row,a.chapter,chapter===i&&a.chapterActive]}>
     <Text style={a.chapterNo}>{item.no}</Text><Text style={[a.chapterTitle,align,{flex:1}]}>{item.title}</Text><Icon name={chapter===i?'minus':'plus'} size={15} color="#d7c58e"/>
    </Pressable>)}</View>
    <Pressable testID="discover-read-story" accessibilityRole="button" accessibilityLabel="Read our story" onPress={onStory} style={[row,a.storyLink]}><Text style={a.storyLinkText}>{t('اقرأ حكايتنا','Read our story')}</Text><Icon name={ar?'arrow-up-left':'arrow-up-right'} size={16} color="#e5d5a5"/></Pressable>
   </View>
   <View style={[a.chapterArt,{flex:mobile?undefined:1}]}>
    <View key={chapter} testID="discover-craft-photo" style={a.chapterPhoto}><Image source={craftPhotos[chapter]} resizeMode="cover" style={{width:'100%',height:mobile?230:300}} accessibilityLabel={chapters[chapter].title}/><View style={a.chapterPhotoBadge}><Icon name={chapters[chapter].icon} size={21} color="#e7d49d"/><Text style={a.chapterCount}>{chapters[chapter].no} / 03</Text></View></View>
    <Text style={[a.chapterArtTitle,align]}>{chapters[chapter].title}</Text><Text style={[a.chapterBody,align]}>{chapters[chapter].body}</Text>
   </View>
  </View>

  <View testID="discover-reveal-collection" style={[a.section,mobile&&{paddingHorizontal:22,paddingVertical:40}]}>
   <View style={[row,a.heading]}>
    <View style={{flex:1,minWidth:0}}><Text style={[a.kicker,align]}>{t('صور حقيقية من مجموعة المصنع','REAL PHOTOGRAPHS. THE FACTORY COLLECTION.')}</Text><Text style={[a.sectionTitle,align]}>{t('قريب من الطبيعة.\nأقرب إلى ذوقك.','Close to nature.\nCloser to your taste.')}</Text></View>
    <Pressable accessibilityRole="button" accessibilityLabel="View collection" onPress={onCollection} style={a.arrowCircle}><Icon name={ar?'arrow-up-left':'arrow-up-right'} size={20}/></Pressable>
   </View>
   <View style={[row,a.productGrid,mobile&&{flexDirection:'column'}]}>{featured.map((p,i)=><Pressable testID={`discover-soap-card-${p.id}`} accessibilityRole="button" accessibilityLabel={productName(p,language)} onPress={()=>onProduct(p)} key={p.id} style={[a.productCard,{flex:mobile?undefined:1,backgroundColor:['#ece6d8','#e7ebdc','#ece7eb'][i]}]}>
    <View style={a.productImage}>
     <View testID="discover-product-image" style={{width:'100%'}}><ProductVisual product={p} size={mobile?270:width<1000?225:305} fit="contain"/></View>
     <Text style={a.productNo}>0{i+1}</Text><View style={a.photoLabel}><Icon name={p.imageKind==='concept'?'feather':'camera'} size={11}/><Text style={a.photoLabelText}>{p.imageKind==='concept'?t('تصوّر فني مولّد بالذكاء الاصطناعي','AI-GENERATED ART CONCEPT'):t('صورة مصنع','FACTORY PHOTO')}</Text></View>
    </View>
    <View style={[row,a.productCaption]}><View style={{flex:1,minWidth:0}}><Text localize={false} style={[a.productName,align]}>{productName(p,language)}</Text><Text style={[a.productSub,align]}>{t('من مجموعة نابلس','From the Nablus collection')}</Text></View><View testID="discover-product-arrow" style={a.cardArrow}><Icon name={ar?'arrow-up-left':'arrow-up-right'} size={18}/></View></View>
   </Pressable>)}</View>
  </View>

  <View testID="discover-reveal-skincare">{finder}</View>
  <View testID="discover-reveal-atelier" style={{paddingBottom:30}}><DiscoverAtelier state={state} ar={ar} onWorkshop={onWorkshop} onCollection={onCollection} onRewards={onRewards}/></View>
 </View>;
}

const a=StyleSheet.create({
 page:{backgroundColor:'#f7f4e9',position:'relative',overflow:homeStoryAvailable?'visible':'hidden'},
 topline:{paddingHorizontal:44,paddingVertical:20,justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap',borderBottomWidth:1,borderBottomColor:'#e4dfc9'},toplineText:{fontSize:9,lineHeight:17,letterSpacing:1.6,color:'#687453'},liveDot:{width:5,height:5,borderRadius:3,backgroundColor:'#a18a49'},
 hero:{paddingHorizontal:44,paddingTop:26,paddingBottom:38,position:'relative',gap:12,alignItems:'center'},heroCopy:{justifyContent:'center',paddingVertical:15,zIndex:1,minWidth:0},goldRule:{width:28,height:1,backgroundColor:'#b59958'},kicker:{fontSize:9,lineHeight:19,letterSpacing:1.5,color:'#6f7855',flexShrink:1},heroTitle:{fontFamily:DISPLAY,fontWeight:'400',color:'#294633',marginTop:22,letterSpacing:-2.5},heroBody:{fontSize:14,lineHeight:28,color:'#68745b',marginTop:24,maxWidth:430},
 primary:{backgroundColor:'#284d3d',paddingVertical:8,paddingLeft:23,paddingRight:9,borderRadius:35,gap:24,justifyContent:'space-between',alignItems:'center',alignSelf:'flex-start',marginTop:29,maxWidth:'100%',minHeight:56},primaryText:{fontSize:13,lineHeight:23,fontWeight:'600',color:'#f8f4e1',flexShrink:1},primaryArrow:{height:38,width:38,borderRadius:20,backgroundColor:'#ffffff13',alignItems:'center',justifyContent:'center'},textAction:{alignItems:'center',gap:9,marginTop:15,paddingVertical:8,alignSelf:'flex-start'},textActionText:{fontSize:12,lineHeight:21,color:C.green,flexShrink:1},signature:{alignItems:'center',gap:9,marginTop:29,paddingTop:20,borderTopWidth:1,borderTopColor:'#dfdec7'},signatureText:{fontSize:10,lineHeight:20,color:'#687354',flexShrink:1},sceneColumn:{width:'55%',minWidth:0,justifyContent:'center'},
 journey:{marginHorizontal:36,paddingHorizontal:8,paddingVertical:24,borderTopWidth:1,borderBottomWidth:1,borderColor:'#dcdcc6',gap:24,alignItems:'center',flexWrap:'wrap'},journeyIcon:{width:44,height:44,borderRadius:24,borderWidth:1,borderColor:'#c3c9a6',alignItems:'center',justifyContent:'center'},journeyLabel:{fontSize:8,lineHeight:16,letterSpacing:1.6,color:'#6f7953'},journeyTitle:{fontFamily:DISPLAY,fontSize:20,lineHeight:29,color:C.green,marginTop:4},journeyStats:{gap:25,alignItems:'center'},statValue:{fontSize:29,lineHeight:35,color:C.green,fontFamily:'Georgia'},statLabel:{fontSize:10,lineHeight:18,color:'#6c7754',marginTop:3},statDivider:{width:1,height:36,backgroundColor:'#cbd1b2'},passportLink:{gap:10,alignItems:'center',paddingVertical:10},linkText:{fontSize:12,lineHeight:22,color:C.green,flexShrink:1},
 section:{paddingHorizontal:36,paddingVertical:60},sectionTitle:{fontFamily:DISPLAY,fontSize:37,lineHeight:49,color:'#2d4836',marginTop:14},body:{fontSize:14,lineHeight:28,color:'#667356',marginTop:20,maxWidth:500},create:{padding:36,borderRadius:28,backgroundColor:'#e8ead8',gap:32,overflow:'hidden',alignItems:'center'},actions:{gap:12,flexWrap:'wrap',marginTop:27},createArt:{position:'relative',alignItems:'center',justifyContent:'center',minWidth:0},createCircle:{position:'absolute',width:235,height:235,borderRadius:125,backgroundColor:'#d5dabb',borderWidth:1,borderColor:'#c8c59c'},createArtLabel:{gap:8,alignItems:'center',justifyContent:'center',position:'absolute',bottom:0,maxWidth:'100%',padding:9,borderRadius:18,backgroundColor:'#f7f4e9ee'},
 craft:{backgroundColor:'#263e30',marginHorizontal:36,borderRadius:30,padding:42,gap:50,overflow:'hidden'},craftKicker:{fontSize:9,lineHeight:18,letterSpacing:1.5,color:'#c6c99e'},craftTitle:{fontSize:46,lineHeight:59,fontFamily:DISPLAY,color:'#f2efdc',marginTop:22},chapter:{gap:14,paddingVertical:17,paddingHorizontal:13,borderBottomWidth:1,borderBottomColor:'#5a6a4c',alignItems:'center',minHeight:57},chapterActive:{backgroundColor:'#40543b',borderRadius:7,borderBottomColor:'#ad985b'},chapterNo:{fontSize:11,color:'#cbb87e'},chapterTitle:{fontSize:14,lineHeight:23,color:'#e4e7cf'},storyLink:{gap:10,alignItems:'center',marginTop:27,paddingVertical:8},storyLinkText:{fontSize:12,lineHeight:23,color:'#e5d5a5'},chapterArt:{minWidth:0,justifyContent:'center'},chapterPhoto:{borderRadius:19,overflow:'hidden',backgroundColor:'#4a573b'},chapterPhotoBadge:{position:'absolute',bottom:15,left:15,right:15,flexDirection:'row',justifyContent:'space-between',alignItems:'center',backgroundColor:'#263e30e8',padding:12,borderRadius:8},chapterCount:{fontSize:10,lineHeight:18,color:'#dfcca0',letterSpacing:2},chapterArtTitle:{fontFamily:'Georgia',fontSize:25,lineHeight:35,color:'#e8e9ce',marginTop:24},chapterBody:{fontSize:13,lineHeight:26,color:'#c1c9aa',marginTop:10},
 heading:{justifyContent:'space-between',alignItems:'flex-end',gap:20,marginBottom:32},arrowCircle:{height:46,width:46,borderRadius:25,borderWidth:1,borderColor:'#c3c7a6',alignItems:'center',justifyContent:'center',flexShrink:0},productGrid:{gap:20},productCard:{minWidth:0,borderRadius:24,borderWidth:1,borderColor:'#dbdcc933',overflow:'hidden'},productImage:{padding:21,paddingTop:28,position:'relative',overflow:'hidden'},productNo:{position:'absolute',top:18,left:20,fontFamily:'Georgia',fontSize:17,color:'#60704d'},photoLabel:{position:'absolute',bottom:14,left:18,backgroundColor:'#fcfaefeb',borderRadius:20,paddingHorizontal:9,paddingVertical:6,flexDirection:'row',gap:6,alignItems:'center'},photoLabelText:{fontSize:8,lineHeight:15,letterSpacing:.7,color:'#5d6e4b'},productCaption:{alignItems:'center',justifyContent:'space-between',padding:21,gap:12,borderTopWidth:1,borderTopColor:'#cbd0b655'},productName:{fontFamily:'Georgia',fontSize:26,lineHeight:36,color:C.green},productSub:{fontSize:10,lineHeight:19,color:'#647451',marginTop:3,flexShrink:1},cardArrow:{height:38,width:38,borderRadius:20,borderWidth:1,borderColor:'#b9c09f',alignItems:'center',justifyContent:'center',flexShrink:0},
});
