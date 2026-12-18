import React,{useEffect,useState} from 'react';
import {View} from './localizedNative';
import {useLanguage} from './Localization';
import {useAdminCopy} from './adminCopy';
import {Report} from './adminTypes';
import {Bars,Panel,AText,Metrics,DataTable} from './AdminKit';
import {defaultWorld,worldCountryName} from './world';
import {request} from './storage';
export default function AdminMarketAnalytics({report}:{report:Report}){
 const t=useAdminCopy(),language=useLanguage(),[directory,setDirectory]=useState(defaultWorld);
 useEffect(()=>{let live=true;request('/api/world').then(value=>{if(live)setDirectory(value);}).catch(()=>{});return()=>{live=false;};},[report]);
 const name=(code:string)=>worldCountryName(directory.countries.find(c=>c.code===code)||{ar:code,en:code} as any,language);
 const items=[...report.markets].sort((a,b)=>b.views-a.views||b.inquiries-a.inquiries);
 return <Panel title={t('markets')} testID="admin-market-analytics"><Metrics items={[{label:t('countries'),value:items.length,icon:'globe'},{label:t('views'),value:items.reduce((n,x)=>n+x.views,0),icon:'eye'},{label:t('inquiries'),value:items.reduce((n,x)=>n+x.inquiries,0),icon:'mail'}]}/><AText kind="muted">{t('interestNote')}</AText><Bars empty={t('empty')} items={items.slice(0,5).map(x=>({name:name(x.code),count:x.views}))}/><DataTable empty={t('empty')} rows={items} rowKey={x=>x.code} columns={[{key:'country',label:t('markets'),render:x=><AText>{name(x.code)} · {x.code}</AText>},{key:'views',label:t('views'),render:x=><AText>{x.views.toLocaleString(language)}</AText>},{key:'inquiries',label:t('inquiries'),render:x=><AText>{x.inquiries.toLocaleString(language)}</AText>}]}/></Panel>;
}
