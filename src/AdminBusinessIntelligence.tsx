import React,{useEffect,useRef,useState} from 'react';
import {productName} from './localizedContent';
import {View,ActivityIndicator} from './localizedNative';
import {useLanguage} from './Localization';
import {useAdminCopy} from './adminCopy';
import {AdminConfig,Report} from './adminTypes';
import {Action,AText,Bars,DataTable,EmptyState,Metrics,Panel,Row,ak} from './AdminKit';
import {AdminInput} from './AdminEditors';
import AdminAI from './AdminAI';
import OliveBranchIcon from './OliveBranchIcon';
import {request} from './storage';
import {defaultWorld,worldCountryName} from './world';
type Evidence=Pick<Report,'kpis'|'cohort'|'campaigns'|'markets'|'period'|'previous'|'averageRating'>&{topIngredient:{name:string;count:number}[]};
type Answer={topic:string;mode:string;modelUsed:boolean;insufficient:boolean;recommendation:string;focus:string|null;evidence:Evidence};
type Message={id:number;question:string;answer?:Answer;error?:boolean;demo:boolean};
type Props={token:string;days:7|30|90;applied:{start:string;end:string};report:Report;config:AdminConfig;notify:(s:string)=>void;onTab:(key:string)=>void};
export default function AdminBusinessIntelligence({token,days,applied,report,config,notify,onTab}:Props){
 const t=useAdminCopy(),language=useLanguage(),[question,setQuestion]=useState(''),[messages,setMessages]=useState<Message[]>([]),[busy,setBusy]=useState(false),[planner,setPlanner]=useState(false),sequence=useRef(0),requestVersion=useRef(0);
 useEffect(()=>{requestVersion.current++;setMessages([]);setBusy(false);},[days,applied.start,applied.end]);
 useEffect(()=>()=>{requestVersion.current++;},[]);
 const ask=async(text=question,topic?:string)=>{
  const prompt=text.trim();if(!prompt||busy)return;
  const id=++sequence.current,version=requestVersion.current;setQuestion('');setBusy(true);
  setMessages(list=>[...list,{id,question:prompt,demo:report.source==='demo'}]);
  try{
   // A translated suggestion carries an explicit topic prefix for the existing
   // free rules endpoint. It is never a fabricated answer or metric.
   const answer=await request('/api/admin/intelligence',{days,language,question:topic?`${topic}: ${prompt}`:prompt,...(applied.start?applied:{})},token) as Answer;
   if(version!==requestVersion.current)return;
   setMessages(list=>list.map(m=>m.id===id?{...m,answer}:m));
  }catch{if(version===requestVersion.current)setMessages(list=>list.map(m=>m.id===id?{...m,error:true}:m));}
  finally{if(version===requestVersion.current)setBusy(false);}
 };
 const pname=(id:string)=>{const product=config.products.find(p=>p.id===id);return product?productName(product,language as import('./i18n').Language):id;};
 const country=(code:string)=>worldCountryName(defaultWorld.countries.find(c=>c.code===code)||{ar:code,en:code} as any,language);
 const date=(value:number)=>new Date(value*1000).toLocaleDateString(language,{timeZone:'UTC'});
 const response=(answer:Answer)=>{
  const e=answer.evidence,topic=answer.topic,empty=!Object.values(e.kpis).some(v=>v>0)&&!e.markets.length;
  const destination=topic==='campaigns'?'campaigns':topic==='markets'?'markets':topic==='feedback'?'feedback':'insights';
  return <View style={{gap:12}}>
   <Row><AText kind="badge">{t('fallback')}</AText><AText kind="muted">{t('snapshot')} · {date(e.period.start)} — {date(e.period.end)} · UTC</AText></Row>
   <AText kind="title">{t(['overview','campaigns','markets','feedback','ingredients'].includes(topic)?topic:'overview')}</AText>
   {/* Facts are rendered only from the authenticated structured evidence. Optional
       model prose is not treated as verified business evidence. */}
   {empty?<EmptyState title={t('noActivity')} body={t('emptyHelp')}/>:<>
    {topic==='feedback'?<Metrics items={[{label:t('average'),value:e.averageRating===null?null:e.averageRating.toFixed(1)+' / 5',icon:'star'},{label:t('feedback'),value:e.kpis.feedback,icon:'message-circle'}]}/>:topic==='markets'?<DataTable testID="admin-bi-market-evidence" empty={t('empty')} rows={e.markets} rowKey={x=>x.code} columns={[{key:'country',label:t('markets'),render:x=><AText>{country(x.code)}</AText>},{key:'views',label:t('views'),render:x=><AText>{x.views.toLocaleString(language)}</AText>},{key:'inquiries',label:t('inquiries'),render:x=><AText>{x.inquiries.toLocaleString(language)}</AText>}]}/>:topic==='campaigns'?<DataTable testID="admin-bi-campaign-evidence" empty={t('empty')} rows={e.campaigns} rowKey={x=>x.id} columns={[{key:'name',label:t('campaigns'),render:x=><AText>{x.name}</AText>},{key:'scans',label:t('scans'),render:x=><AText>{x.scans.toLocaleString(language)}</AText>},{key:'starts',label:t('linkedStarts'),render:x=><AText>{x.linkedStarts.toLocaleString(language)}</AText>},{key:'rate',label:t('completionRate'),render:x=><AText>{x.completionRate===null?'—':x.completionRate+'%'}</AText>}]}/>:<Metrics items={[{label:t('scans'),value:e.kpis.scans,icon:'maximize'},{label:t('totalStarts'),value:e.kpis.starts,icon:'play'},{label:t('savedDesigns'),value:e.kpis.saved,icon:'layers'}]}/>}
    {topic==='ingredients'&&<Bars empty={t('empty')} items={e.topIngredient.map(x=>({...x,name:pname(x.name)}))}/>}
   </>}
   <View testID="admin-bi-supporting-metrics" style={ak.notice}><AText>{t('evidence')} · {t('completionRate')}: {e.cohort.completionRate===null?'—':e.cohort.completionRate+'%'}</AText><AText>{t('linkedStarts')}: {e.cohort.starts} · {t('completed')}: {e.cohort.completed} / {e.cohort.starts}</AText><AText kind="muted">{t('rateBasis')}</AText></View>
   {(topic==='feedback'?e.kpis.feedback<20:topic==='markets'?e.markets.reduce((n,x)=>n+x.views,0)<20:e.cohort.starts<20)&&<AText>{t('insufficient')}</AText>}
   <AText kind="title">{t('nextStep')}</AText><AText>{empty?t('collect'):topic==='feedback'?t('feedbackAction'):topic==='markets'?t('marketAction'):topic==='campaigns'?t('campaignAction'):e.topIngredient.length?t('experiment'):t('collect')}</AText>
   {!!answer.focus&&!empty&&<AText>{t('ingredients')}: {pname(answer.focus)}</AText>}
   <AText kind="muted">{t(topic==='markets'?'interestNote':'scope')}</AText><Action title={t(destination)} icon="arrow-up-right" onPress={()=>onTab(destination)}/>
  </View>;
 };
 return <View testID="admin-business-intelligence" style={{gap:16}}><Panel><Row><View style={{padding:10,backgroundColor:'#264b3e',borderRadius:50}}><OliveBranchIcon size={32}/></View><View style={{flex:1}}><AText kind="title">{t('ai')}</AText><AText>{t('biWelcome')}</AText></View></Row><AText kind="muted">{t('questionScope')}</AText><AText>{t('chooseQuestion')}</AText><Row>{[['qJourney','overview'],['qCampaigns','campaigns'],['qFeedback','feedback'],['qMarkets','markets']].map(([key,topic])=><Action key={key} testID={'admin-bi-suggest-'+topic} title={t(key)} disabled={busy} onPress={()=>void ask(t(key),topic)}/>)}</Row></Panel>
 <View testID="admin-bi-conversation" accessibilityLiveRegion="polite" style={{gap:14}}>{messages.map(message=><View key={message.id} style={{gap:9}}><View style={{alignSelf:'flex-end',maxWidth:'94%',backgroundColor:'#e5ebd8',padding:14,borderRadius:12}}><AText>{message.question}</AText></View><Panel>{message.demo&&<AText kind="badge">{t('demoActivity')}</AText>}{message.error?<View accessibilityRole="alert"><AText>{t('error')}</AText><Action title={t('refresh')} onPress={()=>void ask(message.question)}/></View>:message.answer?response(message.answer):<Row><ActivityIndicator color="#264b3e"/><AText>{t('loading')}</AText></Row>}</Panel></View>)}</View>
 <Panel><AdminInput testID="admin-bi-question" label={t('question')} value={question} onChange={text=>setQuestion(text.slice(0,1200))} multiline/><Row><Action testID="admin-bi-analyze" title={busy?t('loading'):t('ask')} icon="send" primary disabled={busy||!question.trim()} onPress={()=>void ask()}/><Action title={t('chatCleared')} icon="message-circle" disabled={busy||!messages.length} onPress={()=>setMessages([])}/></Row></Panel>
 <Panel><Action title={t('planning')} primary={planner} onPress={()=>setPlanner(!planner)}/>{planner&&<AdminAI ar={language==='ar'} products={config.products} token={token} notify={notify}/>}</Panel></View>;
}
