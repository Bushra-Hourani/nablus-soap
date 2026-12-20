import React,{useEffect,useState} from 'react';
import {View,ActivityIndicator,Linking} from './localizedNative';
import {useLanguage} from './Localization';
import {useAdminCopy} from './adminCopy';
import {Action,AText,Metrics,Panel,Row,ak} from './AdminKit';
import {request} from './storage';
import {csv,downloadText} from './export';

export type OrderStatus='new'|'contacted'|'confirmed'|'delivered'|'cancelled';
export type OrderItem={productId:string;quantity:number;ar:string;en:string};
export type Order={id:string;items:OrderItem[];name:string;phone:string;city:string;address:string;notes:string;language:string;status:OrderStatus;created:number};
const STATUSES:OrderStatus[]=['new','contacted','confirmed','delivered','cancelled'];
const PAGE=10;
const reference=(id:string)=>id.slice(-8).toUpperCase();
// Phone numbers stay left-to-right inside Arabic lines (otherwise "+970" renders as "970+").

/** Website orders inbox. Customer details are shown only here, to the signed-in company team. */
export default function AdminOrders({token,notify}:{token:string;notify:(text:string)=>void}){
 const t=useAdminCopy(),language=useLanguage();
 const [items,setItems]=useState<Order[]>([]),[total,setTotal]=useState(0),[fresh,setFresh]=useState(0);
 const [status,setStatus]=useState<''|OrderStatus>(''),[page,setPage]=useState(0),[reload,setReload]=useState(0);
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const path=(offset:number,limit:number)=>`/api/admin/orders?limit=${limit}&offset=${offset}&status=${status}`;
 useEffect(()=>{
  let live=true;setLoading(true);setError('');
  request(path(page*PAGE,PAGE),undefined,token).then(data=>{if(live){setItems(data.items);setTotal(data.total);setFresh(data.new);}}).catch(()=>{if(live)setError(t('error'));}).finally(()=>{if(live)setLoading(false);});
  return()=>{live=false;};
 },[token,page,status,reload]);
 // New orders appear without a manual refresh while the inbox is open.
 useEffect(()=>{const timer=setInterval(()=>setReload(x=>x+1),30000);return()=>clearInterval(timer);},[]);
 const product=(i:OrderItem)=>language==='ar'?i.ar:i.en;
 const update=async(id:string,next:OrderStatus)=>{
  setBusy(true);setError('');
  try{await request('/api/admin/orders/'+encodeURIComponent(id),{status:next},token,'PATCH');setItems(list=>list.map(o=>o.id===id?{...o,status:next}:o));setReload(x=>x+1);notify(t('saved'));}
  catch{setError(t('error'));}finally{setBusy(false);}
 };
 const exportAll=async()=>{
  setBusy(true);
  try{
   const rows:Order[]=[];let offset=0,count=1;
   while(offset<count){const result=await request(path(offset,500),undefined,token);count=result.total;rows.push(...result.items);if(!result.items.length)break;offset+=result.items.length;}
   downloadText('nablus-orders.csv',csv(rows.map(o=>({reference:reference(o.id),id:o.id,created:new Date(o.created*1000).toISOString(),status:o.status,name:o.name,phone:o.phone,city:o.city,address:o.address,notes:o.notes,items:o.items.map(i=>`${i.en} x ${i.quantity}`).join('; '),language:o.language}))));
  }catch{setError(t('error'));}finally{setBusy(false);}
 };
 return <View testID="admin-orders" style={{gap:18}}>
  <Metrics items={[{label:t('newOrders'),value:fresh,icon:'bell'},{label:t('orders'),value:total,icon:'shopping-bag'}]}/>
  <Panel title={t('orders')}>
   <AText kind="muted">{t('ordersNote')}</AText>
   <Row>
    {(['',...STATUSES] as const).map(s=><Action key={s||'all'} testID={'admin-orders-filter-'+(s||'all')} title={t(s||'all')} primary={s===status} onPress={()=>{setStatus(s);setPage(0);}}/>)}
   </Row>
   <Row><AText>{items.length} / {total}</AText><Action title={t('export')} icon="download" disabled={busy||!total} onPress={()=>void exportAll()}/><Action title={t('refresh')} icon="refresh-cw" disabled={loading} onPress={()=>setReload(x=>x+1)}/></Row>
   {!!error&&<View accessibilityRole="alert" style={ak.notice}><AText>{error}</AText></View>}
   {loading&&!items.length?<ActivityIndicator/>:!items.length?<AText>{t('empty')}</AText>:items.map(o=><View key={o.id} testID={'admin-order-'+o.id} style={ak.line}>
    <Row><AText kind="title">{o.name}</AText><AText kind="badge">{t(o.status)}</AText><AText kind="muted">{t('orderReference')} {reference(o.id)}</AText></Row>
    {o.items.map(i=><AText key={i.productId}>• {product(i)} × {i.quantity}</AText>)}
    <Row><AText>{t('phone')}: {'\u2066'+o.phone+'\u2069'}</AText><Action title={t('callCustomer')} icon="phone" onPress={()=>void Linking.openURL('tel:'+o.phone.replace(/[^\d+]/g,''))}/></Row>
    <AText>{t('city')}: {o.city}{o.address?' · '+o.address:''}</AText>
    {!!o.notes&&<AText>{t('notes')}: {o.notes}</AText>}
    <AText kind="muted">{new Date(o.created*1000).toLocaleString(language)} · {o.language.toUpperCase()}</AText>
    <Row>{STATUSES.map(s=><Action key={s} testID={`admin-order-${o.id}-${s}`} title={t(s)} primary={s===o.status} disabled={busy||s===o.status} onPress={()=>void update(o.id,s)}/>)}</Row>
   </View>)}
   <Row><Action title={t('previous')} disabled={!page} onPress={()=>setPage(page-1)}/><AText>{page+1}</AText><Action title={t('next')} disabled={(page+1)*PAGE>=total} onPress={()=>setPage(page+1)}/></Row>
  </Panel>
 </View>;
}
