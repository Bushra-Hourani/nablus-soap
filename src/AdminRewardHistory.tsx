import React,{useEffect,useState} from 'react';
import {View} from './localizedNative';
import {Report} from './adminTypes';
import {useAdminCopy} from './adminCopy';
import {useLanguage} from './Localization';
import {Action,AText,Panel,Row,ak,DataTable} from './AdminKit';
import {request} from './storage';
import {csv,downloadText} from './export';
export default function AdminRewardHistory({token,query}:{token:string;query:string}){
 const t=useAdminCopy(),language=useLanguage(),[page,setPage]=useState(0),[items,setItems]=useState<Report['transactions']>([]),[total,setTotal]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>setPage(0),[query]);
 useEffect(()=>{let live=true;setBusy(true);request(`/api/admin/reward-transactions?${query}&offset=${page*20}&limit=20`,undefined,token).then(data=>{if(live){setItems(data.items);setTotal(data.total);setError('');}}).catch(()=>{if(live)setError(t('error'));}).finally(()=>{if(live)setBusy(false);});return()=>{live=false;};},[query,page,token]);
 const exportAll=async()=>{setBusy(true);try{const rows:Report['transactions']=[];let offset=0,count=1;while(offset<count){const data=await request(`/api/admin/reward-transactions?${query}&offset=${offset}&limit=500`,undefined,token);count=data.total;rows.push(...data.items);if(!data.items.length)break;offset+=data.items.length;}downloadText('nablus-reward-history.csv',csv(rows.map(x=>({...x}))));}catch{setError(t('error'));}finally{setBusy(false);}};
 return <Panel title={t('transactions')}><Row><AText>{page*20+items.length} / {total}</AText><Action title={busy?t('loading'):t('export')} disabled={busy||!total} onPress={()=>void exportAll()}/></Row>{!!error&&<AText>{error}</AText>}{!items.length&&!busy&&<AText>{t('empty')}</AText>}<DataTable testID="admin-reward-transactions" rows={items} rowKey={x=>x.id} empty={t('empty')} columns={[{key:'at',label:t('date'),render:x=><AText kind="muted">{new Date(x.at*1000).toLocaleString(language)}</AText>},{key:'account',label:t('accounts'),render:x=><AText>{x.account}</AText>},{key:'source',label:t('source'),render:x=><AText>{t(x.source==='redemption'?'spent':x.source==='review'?'feedback':x.source==='opening_balance'?'openingBalance':'savedDesigns')}</AText>},{key:'points',label:t('rewards'),render:x=><AText kind="badge">{x.points>0?'+':''}{x.points.toLocaleString(language)}</AText>}]}/><Row><Action title={t('previous')} disabled={!page||busy} onPress={()=>setPage(page-1)}/><AText>{page+1}</AText><Action title={t('next')} disabled={(page+1)*20>=total||busy} onPress={()=>setPage(page+1)}/></Row></Panel>;
}
