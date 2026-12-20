import React from 'react';
import {Platform,Pressable,StyleSheet,Text,useWindowDimensions,View} from './localizedNative';
import {DISPLAY} from './displayFont';
import {StudioState} from './catalog';
import {CraftChoices} from './soapSimulation';
import {CraftProductPreview} from './FactoryArt';
import GiftVisual from './GiftVisual';
import {Button,C,Icon} from './ui';

type Props={state:StudioState;ar:boolean;onWorkshop:()=>void;onCollection:()=>void;onRewards:()=>void};
const sample:CraftChoices={packagingStyle:'original',color:'#49694d',pattern:'olive',labelStyle:'classic',ribbonStyle:'linen',personalName:'',stampStyle:'nablus',stampText:'NA'};
const stages=[['المكونات','Ingredients'],['الخلط','Mixing'],['الصب والتسوية','Pouring & leveling'],['التقطيع والختم','Cutting & stamping'],['التجفيف','Drying'],['التغليف','Wrapping'],['النتيجة','Your creation']];

export default function DiscoverAtelier({state,ar,onWorkshop,onCollection,onRewards}:Props){
 const {width}=useWindowDimensions(),mobile=width<760,t=(a:string,e:string)=>ar?a:e;
 const row={flexDirection:ar?'row-reverse':'row'} as const,align={textAlign:ar?'right':'left'} as const;
 const latest=state.designs[0],craft=latest?.craft,hasGift=!!latest?.gift;
 const craftCount=state.designs.filter(d=>d.craft).length;
 const craftPoints=state.designs.reduce((sum,d)=>sum+(d.craft?.skillPoints||0),0);
 const ids=craft?(craft.varietyIds?.length?craft.varietyIds:[craft.varietyId]):[];
 const varietyNames=ids.map(id=>{const p=state.products.find(p=>p.id===id);return p?(ar?p.ar:p.en):id;}).join(' + ');
 const cost=state.settings.rewardCost,target=cost>0?cost:0,progress=target?Math.max(0,Math.min(1,state.points/target)):0;
 const remaining=Math.max(0,target-state.points),enabled=state.settings.rewardsEnabled;
 return <View testID="discover-atelier" style={[v.section,{marginHorizontal:mobile?18:22}]}>
  <View style={[v.main,mobile?{flexDirection:'column'}:row]}>
   <View style={[v.copy,{width:mobile?'100%':'52%'}]}>
    <Text style={[v.kicker,align]}>{t('المصبنة · حكايتك القادمة','THE SOAP FACTORY · YOUR NEXT CHAPTER')}</Text>
    <Text testID="discover-atelier-title" accessibilityRole="header" style={[v.title,align]}>{craft?t('صنعتها بإيديك.\nوخلّيت فيها حكايتك.','Made by you.\nA story worth keeping.'):hasGift?t('هديتك تحمل لمستك.\nوالحكاية بعدها بتكمل.','Your gift, your signature.\nThere is more to make.'):t('من اختيارك،\nإلى صابونة بتحكي عنك.','From your first choice\nto your own signature bar.')}</Text>
    <Text testID="discover-atelier-description" style={[v.body,align]}>{craft?t('هذه صابونتك المحفوظة بختمها وتغليفها الذي اخترته. شاهدها في مجموعتك، شاركها، أو اصنع توليفة جديدة.','Your saved soap, with the stamp and packaging you chose. Open your collection to revisit or share it, or make a fresh combination.'):hasGift?t('هديتك محفوظة في مجموعتك. جرّب الآن المصبنة التفاعلية واصنع صابونتك من أول مكوّن إلى آخر لمسة.','Your gift is saved in your collection. Try the interactive soap factory and make a bar from its first ingredient to its finishing touch.'):t('اختَر نوعاً واحداً، أو امزج نوعين أو ثلاثة. عِش مراحل الصنع السبع، اختم القطع بضغطة واحدة، ثم اختر تغليفك واحفظ صابونتك.','Choose one variety, or combine two or three. Explore seven making stages, stamp the bars with one press, then choose your packaging and save your soap.')}</Text>
    <View style={[row,v.actions]}><Button title={craft?t('اصنع صابونة جديدة','Make another soap'):t('جرّب المصبنة','Try the soap factory')} icon={ar?'arrow-left':'arrow-right'} onPress={onWorkshop}/><Pressable testID="discover-open-library" accessibilityRole="button" onPress={latest?onRewards:onCollection} style={[row,v.textAction]}><Text style={v.link}>{latest?t('شاهد مجموعتي','View my collection'):t('اكتشف المنتجات','Explore the products')}</Text><Icon name="arrow-up-right" size={15}/></Pressable></View>
    {!!latest&&!craft&&!hasGift&&<Text testID="discover-legacy-note" style={[v.note,align]}>{t('تصاميمك السابقة ما زالت محفوظة في مجموعتك.','Your earlier designs are still saved in your collection.')}</Text>}
   </View>
   <View testID="discover-current-preview" style={[v.preview,{width:mobile?'100%':'43%'}]}>
    <View style={[row,v.previewHeading]}><Icon name={craft?'check-circle':hasGift?'gift':'feather'} size={15}/><Text style={v.previewLabel}>{craft?t('آخر صابونة صنعتها','YOUR LATEST SOAP'):hasGift?t('آخر هدية صمّمتها','YOUR LATEST GIFT'):t('لمحة من المصبنة الجديدة','A GLIMPSE OF THE NEW FACTORY')}</Text></View>
    {hasGift&&!craft?<GiftVisual design={latest} compact ar={ar}/>:<CraftProductPreview designId={craft?latest.id:undefined} choices={craft||sample} soapColor={craft?latest.color:'#b8bd81'} compact/>}
    <View style={[row,v.previewFooter]}><Text testID="discover-varieties" numberOfLines={2} style={[v.previewName,align]}>{varietyNames||(hasGift?latest.gift?.title:t('ختمك. تغليفك. لمستك.','Your stamp. Your packaging. Your signature.'))}</Text>{craft&&<Text testID="discover-latest-craft-points" style={v.smallBadge}>{craft.skillPoints} {t('نقطة صنعة','craft pts')}</Text>}</View>
   </View>
  </View>
  <View testID="discover-making-stages" style={v.stages}>
   <Text style={[v.kicker,align]}>{t('حكاية واحدة · سبع مراحل','ONE STORY · SEVEN STAGES')}</Text>
   <View style={[row,v.stageList]}>{stages.map(([a,e],index)=><View key={e} style={[row,v.stage]}><Text style={v.stageNumber}>{String(index+1).padStart(2,'0')}</Text><Text style={v.stageText}>{t(a,e)}</Text></View>)}</View>
  </View>
  <View testID="discover-points-summary" style={[v.points,mobile?{flexDirection:'column'}:row]}>
   <View testID="discover-craft-summary" style={{flex:1,gap:9}}><View style={[row,{alignItems:'center',gap:8}]}><Icon name="award" size={18}/><Text style={v.pointHeading}>{t('إنجازاتك في المصبنة','Your factory achievements')}</Text></View><Text style={[v.pointTotal,align]}>{craftCount} <Text style={v.pointUnit}>{t(craftCount===1?'صابونة محفوظة':'صابونات محفوظة',craftCount===1?'saved soap':'saved soaps')}</Text> <Text style={v.pointUnit}>·</Text> {craftPoints} <Text style={v.pointUnit}>{t('نقطة صنعة','craft points')}</Text></Text><Text style={[v.note,align]}>{t('نقاط الصنعة تقيس أداءك في اللعبة، وهي منفصلة عن رصيد المكافآت.','Craft points measure your gameplay and are separate from your reward balance.')}</Text></View>
   <View testID="discover-reward-summary" style={[v.reward,{width:mobile?'100%':'45%'}]}>
    <View style={[row,{justifyContent:'space-between',gap:12,alignItems:'center'}]}><View style={[row,{alignItems:'center',gap:8}]}><Icon name="gift" size={18}/><Text style={v.pointHeading}>{t('رصيد المكافآت','Reward balance')}</Text></View><Text testID="discover-reward-balance" style={v.rewardBalance}>{state.points} <Text style={v.pointUnit}>{t('نقطة','pts')}</Text></Text></View>
    <Text testID="discover-reward-status" style={[v.note,align]}>{!enabled?t('المكافآت متوقفة حالياً. رصيدك المحفوظ ظاهر هنا.','Rewards are currently paused. Your saved balance is shown here.'):state.redeemed?t('تم استبدال مكافأتك. تفاصيلها محفوظة في مجموعتك.','Your reward has been redeemed. Its details are saved in your collection.'):remaining===0?t('رصيدك يكفي لمكافأة العرض التجريبي.','You have enough points for the prototype reward.'):t(`باقي ${remaining} نقطة للوصول إلى مكافأة العرض التجريبي.`,`${remaining} more points to reach the prototype reward.`)}</Text>
    {enabled&&!state.redeemed&&target>0&&<View testID="discover-reward-progress" accessibilityRole="progressbar" accessibilityLabel={t('التقدم نحو المكافأة','Reward progress')} aria-valuemin={0} aria-valuemax={target} aria-valuenow={Math.min(target,Math.max(0,state.points))} accessibilityValue={{min:0,max:target,now:Math.min(target,Math.max(0,state.points))}} style={v.track}><View style={[v.fill,{width:`${progress*100}%`}]}/></View>}
    {enabled&&<Text testID="discover-reward-rates" style={[v.note,align]}>{t(`${state.settings.pointsPerDesign} نقطة لحفظ صابونة أو هدية مرة واحدة · ${state.settings.pointsPerReview} نقطة لكل تقييم منتج.`,`${state.settings.pointsPerDesign} points for saving a soap or gift once · ${state.settings.pointsPerReview} per product review.`)}</Text>}
    <Pressable testID="discover-open-rewards" accessibilityRole="button" onPress={onRewards} style={[row,v.rewardLink]}><Text style={v.link}>{t('شاهد مكافآتي ومجموعتي','View my rewards & collection')}</Text><Icon name="arrow-up-right" size={14}/></Pressable>
   </View>
  </View>
 </View>;
}
const v=StyleSheet.create({
 section:{marginBottom:36,borderRadius:16,backgroundColor:'#edf0e4',borderWidth:1,borderColor:'#dce2ce',overflow:'hidden'},main:{padding:28,justifyContent:'space-between',gap:24,alignItems:'center'},copy:{gap:15,minWidth:0},kicker:{fontSize:9,letterSpacing:1.5,lineHeight:19,color:C.olive},title:{fontFamily:DISPLAY,fontSize:31,lineHeight:45,color:C.green},body:{fontSize:13,lineHeight:27,color:'#68765e'},actions:{alignItems:'center',gap:18,flexWrap:'wrap',marginTop:5},textAction:{alignItems:'center',gap:8,paddingVertical:12},link:{fontSize:12,color:C.green,textDecorationLine:'underline'},preview:{minWidth:0,borderRadius:12,borderWidth:1,borderColor:'#dce1d1',backgroundColor:'#fcfbf3',overflow:'hidden'},previewHeading:{gap:8,alignItems:'center',padding:16,borderBottomWidth:1,borderColor:'#e6e9dc'},previewLabel:{fontSize:9,lineHeight:18,letterSpacing:.7,color:C.green,flexShrink:1},previewFooter:{padding:15,gap:10,alignItems:'center',justifyContent:'space-between',flexWrap:'wrap'},previewName:{fontSize:12,lineHeight:22,color:C.green,flexShrink:1},smallBadge:{fontSize:10,color:C.green,backgroundColor:'#e9eddc',paddingVertical:6,paddingHorizontal:9,borderRadius:4},stages:{padding:24,gap:15,borderTopWidth:1,borderColor:'#d9dfcb'},stageList:{gap:10,flexWrap:'wrap'},stage:{gap:7,alignItems:'center',paddingVertical:8,paddingHorizontal:10,backgroundColor:'#f9f9ee',borderRadius:5},stageNumber:{fontSize:10,color:C.olive},stageText:{fontSize:11,color:C.green},points:{borderTopWidth:1,borderColor:'#d9dfcb',padding:24,gap:25},pointHeading:{fontSize:12,color:C.green,fontWeight:'600',flexShrink:1},pointTotal:{fontFamily:'Georgia',fontSize:25,lineHeight:36,color:C.green},pointUnit:{fontSize:11,color:'#6a785e',fontFamily:Platform.OS==='web'?'Arial':undefined},note:{fontSize:11,lineHeight:22,color:'#6a785e'},reward:{gap:10,minWidth:0},rewardBalance:{fontSize:25,fontFamily:'Georgia',color:C.green},track:{height:4,backgroundColor:'#dbe2c9',borderRadius:4,overflow:'hidden'},fill:{height:4,backgroundColor:C.olive},rewardLink:{alignItems:'center',gap:7,paddingVertical:6},
});

/** The latest saved soap or gift, or a sample bar, for the web home page's atelier panel. */
export function AtelierPreview({state,ar}:{state:StudioState;ar:boolean}){
 const latest=state.designs[0],craft=latest?.craft,hasGift=!!latest?.gift;
 return hasGift&&!craft?<GiftVisual design={latest} compact ar={ar}/>:<CraftProductPreview designId={craft?latest.id:undefined} choices={craft||sample} soapColor={craft?latest.color:'#b8bd81'} compact/>;
}
