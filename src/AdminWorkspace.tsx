import React,{useEffect,useRef,useState} from 'react';
import {View,Text,ScrollView,Pressable,ActivityIndicator,Switch,Platform,useWindowDimensions} from './localizedNative';
import {useLanguage} from './Localization';
import {useAdminCopy} from './adminCopy';
import {StudioState,Settings} from './catalog';
import {AdminConfig,Report,EditorProps} from './adminTypes';
import {API,request} from './storage';
import {OfficialNablusLogo} from './OfficialNablusBrand';
import {C,Icon} from './ui';
import {Action,AText,Bars,Columns,Metrics,Panel,Row,ak} from './AdminKit';
import AdminSignIn from './AdminSignIn';
import {OverviewReport,CustomerInsights,FeedbackReport} from './AdminReports';
import {ProductEditor,CampaignEditor,ContentEditor,AdminInput} from './AdminEditors';
import AdminWorld from './AdminMarkets';
import AdminPlanning from './AdminPlanning';
import AdminOrders from './AdminOrders';
import AdminRagStatus from './AdminRagStatus';
import AdminRewardHistory from './AdminRewardHistory';
import BusinessIntelligence from './AdminBusinessIntelligence';
import AdminMarketAnalytics from './AdminMarketAnalytics';
import {CUSTOMER_SITE,publicBase} from './adminQr';
import {csv,downloadText} from './export';
import {defaultWorld,worldCountryName} from './world';

type Props={state:StudioState;ar:boolean;onCommit:(config:AdminConfig)=>Promise<boolean>;onExit:()=>void;notify:(text:string)=>void};
const sections=['overview','orders','insights','products','campaigns','feedback','markets','rewards','content','ai','settings','planning'];
const icons=['grid','shopping-bag','users','package','maximize','message-circle','globe','gift','file-text','zap','settings','target'] as const;
export default function AdminWorkspace({state,ar,onCommit,onExit,notify}:Props){
 const t=useAdminCopy(),language=useLanguage(),small=useWindowDimensions().width<1000;
 const config=()=>({products:state.products,settings:state.settings,campaigns:state.campaigns});
 const [token,setToken]=useState(''),[password,setPassword]=useState(''),[remember,setRemember]=useState(false),[checking,setChecking]=useState(!!API),[authBusy,setAuthBusy]=useState(false),[authError,setAuthError]=useState('');
 const [tab,setTab]=useState('overview'),[menu,setMenu]=useState(false),[draft,setDraft]=useState<AdminConfig>(config),[saved,setSaved]=useState<AdminConfig>(config),[report,setReport]=useState<Report|null>(null),[busy,setBusy]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState(''),[success,setSuccess]=useState('');
 const [days,setDays]=useState<7|30|90>(30),[range,setRange]=useState(false),[start,setStart]=useState(''),[end,setEnd]=useState(''),[applied,setApplied]=useState({start:'',end:''}),[reload,setReload]=useState(0),[advanced,setAdvanced]=useState(false),[pending,setPending]=useState<'exit'|'logout'|null>(null),[worldDirty,setWorldDirty]=useState(false);
 const dirty=JSON.stringify(draft)!==JSON.stringify(saved),unsaved=dirty||worldDirty,query=`days=${days}${applied.start?'&start='+encodeURIComponent(applied.start)+'&end='+encodeURIComponent(applied.end):''}`;
 const sequence=useRef(0),notifySaved=()=>{setSuccess(t('saved'));notify(t('saved'));};
 const authMessage=(message:string)=>message.includes('Incorrect password')?t('invalidPassword'):message.includes('five minutes')?t('rateLimit'):message.includes('expired')?t('expired'):t('error');
 useEffect(()=>{let live=true;if(API)request('/api/admin/session').then(()=>{if(live)setToken('@cookie');}).catch(()=>{}).finally(()=>{if(live)setChecking(false);});return()=>{live=false;};},[]);
 useEffect(()=>{if(Platform.OS!=='web'||!unsaved)return;const handler=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue='';};window.addEventListener('beforeunload',handler);return()=>window.removeEventListener('beforeunload',handler);},[unsaved]);
 useEffect(()=>{if(!token)return;let live=true;request('/api/admin/overview',undefined,token).then(value=>{if(live){const cfg={products:value.products,settings:value.settings,campaigns:value.campaigns};setDraft(cfg);setSaved(cfg);}}).catch(err=>{if(live){setToken('');setAuthError(authMessage(String(err)));}});return()=>{live=false;};},[token]);
 useEffect(()=>{if(!token)return;let live=true;const id=++sequence.current;setLoading(true);setError('');request('/api/admin/analytics?'+query,undefined,token).then(value=>{if(live&&id===sequence.current)setReport(value);}).catch(err=>{if(live){setError(t('error'));if(/401|session expired|Authentication required/i.test(String(err))){setToken('');setAuthError(t('expired'));}}}).finally(()=>{if(live)setLoading(false);});return()=>{live=false;};},[token,query,reload]);
 useEffect(()=>{if(!token||unsaved||busy)return;const timer=setInterval(()=>setReload(x=>x+1),30000);return()=>clearInterval(timer);},[token,unsaved,busy]);
 const login=async()=>{setAuthBusy(true);setAuthError('');try{const result=await request('/api/admin/login',{password,remember});setToken(result.token);setPassword('');}catch(e){setAuthError(authMessage(String(e)));}finally{setAuthBusy(false);}};
 const save=async()=>{setBusy(true);setSuccess('');setError('');try{if(draft.settings.publicSiteUrl&&!publicBase(draft.settings.publicSiteUrl))throw Error('invalidUrl');await request('/api/admin/config',draft,token,'PUT');setSaved(draft);const ok=await onCommit(draft);if(ok)notifySaved();else setError(t('error'));setReload(x=>x+1);return ok;}catch(e){setError(String(e).includes('invalidUrl')?t('invalidUrl'):String(e).includes('422')?t('invalidValues'):t('error'));return false;}finally{setBusy(false);}};
 const leave=async(kind:'exit'|'logout')=>{if(kind==='logout'){try{await request('/api/admin/logout',{},token);}catch{setError(t('error'));return;}}setToken('');setPending(null);onExit();};
 const exit=(kind:'exit'|'logout')=>{if(unsaved)setPending(kind);else void leave(kind);};
 const editor:EditorProps={draft,setDraft,busy,notify};
 const setting=(key:keyof Settings,value:string|number|boolean)=>setDraft(d=>({...d,settings:{...d.settings,[key]:value}}));
 const view=(key:string)=>{setTab(key);setMenu(false);setSuccess('');};
 if(checking)return <View style={{padding:40}}><ActivityIndicator color={C.green}/></View>;
 if(!API)return <Panel title={t('unavailable')}><Action title={t('back')} onPress={onExit}/></Panel>;
 if(!token)return <AdminSignIn password={password} onPassword={setPassword} busy={authBusy} error={authError} onLogin={()=>void login()} onExit={onExit} remember={remember} onRemember={setRemember}/>;
 const statusControls=<Row><View testID="admin-save-state" accessibilityLiveRegion="polite"><AText kind="badge">{t(busy?'saving':unsaved?'unsaved':success?'saved':'readySave')}</AText></View><Action title={t('refresh')} icon="refresh-cw" disabled={loading} onPress={()=>setReload(x=>x+1)}/></Row>;
 const nav=<View style={{gap:4}}><View style={{alignItems:'center',marginBottom:15}}><OfficialNablusLogo size={85}/><AText kind="muted">{t('workspace')}</AText></View>{sections.map((key,i)=><Pressable key={key} testID={'admin-nav-'+key} accessibilityRole="button" accessibilityLabel={t(key)} accessibilityState={{selected:key===tab}} onPress={()=>view(key)} style={{padding:12,borderRadius:9,backgroundColor:tab===key?C.green:'transparent',flexDirection:ar?'row-reverse':'row',gap:10,alignItems:'center',marginTop:key==='planning'?10:0}}><Icon name={icons[i]} size={17} color={tab===key?'#f7efda':C.green}/><Text localize={false} style={{fontSize:13,color:tab===key?'#f7efda':C.green,flex:1,textAlign:ar?'right':'left',lineHeight:20}}>{t(key)}</Text></Pressable>)}<View style={{height:12}}/><Action title={t('back')} onPress={()=>exit('exit')}/><Action testID="admin-sign-out" title={t('logout')} onPress={()=>exit('logout')}/></View>;
 return <View testID="admin-workspace" style={{flex:1,flexDirection:small?'column':ar?'row-reverse':'row',backgroundColor:'#f4f3ea',minHeight:500}}>{!small&&<ScrollView style={{width:235,flexGrow:0,backgroundColor:'#fcfbf5',borderRightWidth:ar?0:1,borderLeftWidth:ar?1:0,borderColor:'#dfe3d5'}} contentContainerStyle={{padding:17}}>{nav}</ScrollView>}<ScrollView style={{flex:1}} contentContainerStyle={{padding:small?14:24,paddingBottom:40,gap:16,maxWidth:1480,width:'100%',alignSelf:'center'}} keyboardShouldPersistTaps="handled"><Row>{small&&<Action testID="admin-menu" title="☰" onPress={()=>setMenu(!menu)}/>}<View style={{flex:1,minWidth:0}}><AText kind="badge">NABLUS · {t(report?.source==='demo'?'demoActivity':'recorded')}</AText><AText kind="title">{t(tab)}</AText></View>{!small&&statusControls}</Row>{small&&statusControls}{small&&menu&&<Panel>{nav}</Panel>}
 {pending&&<View accessibilityRole="alert" style={ak.notice}><AText>{t('unsaved')}</AText><Row><Action title={t('save')} disabled={busy||worldDirty} primary onPress={()=>{void save().then(ok=>{if(ok)void leave(pending);});}}/><Action title={t('discard')} onPress={()=>void leave(pending)}/><Action title={t('cancel')} onPress={()=>setPending(null)}/></Row></View>}
 {dirty&&<View testID="admin-unsaved" style={ak.notice}><Row><View style={{flex:1}}><AText>{t('unsaved')}</AText></View><Action testID="admin-save" title={busy?t('saving'):t('save')} onPress={()=>void save()} disabled={busy} primary/><Action title={t('discard')} onPress={()=>{setDraft(saved);setSuccess('');}} disabled={busy}/></Row></View>}{!!success&&<View accessibilityLiveRegion="polite"><AText kind="badge">✓ {success}</AText></View>}{!!error&&<View accessibilityRole="alert" style={ak.notice}><AText>{error}</AText><Action title={t('refresh')} onPress={()=>setReload(x=>x+1)}/></View>}
 {['overview','insights','campaigns','feedback','markets','rewards','ai'].includes(tab)&&<Panel><Row><AText kind="muted">{t('period')} · UTC</AText>{([7,30,90] as const).map(n=><Action key={n} title={`${n} ${t('days')}`} primary={days===n&&!range} onPress={()=>{setDays(n);setRange(false);setApplied({start:'',end:''});}}/>)}<Action title={t('custom')} primary={range} onPress={()=>setRange(!range)}/></Row>{range&&<Row><AdminInput testID="admin-range-from" label={t('from')+' (YYYY-MM-DD)'} value={start} onChange={setStart}/><AdminInput testID="admin-range-to" label={t('to')+' (YYYY-MM-DD)'} value={end} onChange={setEnd}/><Action title={t('confirm')} disabled={!/^\d{4}-\d{2}-\d{2}$/.test(start)||!/^\d{4}-\d{2}-\d{2}$/.test(end)||start>end} onPress={()=>setApplied({start,end})}/></Row>}{report&&<AText kind="muted">{new Date(report.period.start*1000).toLocaleDateString(language,{timeZone:'UTC'})} — {new Date(report.period.end*1000).toLocaleDateString(language,{timeZone:'UTC'})} · UTC</AText>}</Panel>}
 {tab==='orders'&&<AdminOrders token={token} notify={notify}/>}
 {loading&&tab!=='orders'&&<ActivityIndicator color={C.green}/>}{report&&<>
 {tab==='overview'&&<OverviewReport r={report} onTab={view}/>}
 {tab==='insights'&&<CustomerInsights r={report} config={draft} token={token} query={query}/>}
 {tab==='products'&&<ProductEditor {...editor}/>}
 {tab==='campaigns'&&<CampaignEditor {...editor} r={report} dirty={dirty}/>}
 {tab==='feedback'&&<FeedbackReport r={report} config={draft} token={token} onRefresh={()=>setReload(x=>x+1)}/>}
 {<View style={{gap:18,display:tab==='markets'?'flex':'none'}}><AdminMarketAnalytics report={report}/><AdminWorld token={token} notify={notify} onDirtyChange={setWorldDirty}/></View>}
 {tab==='rewards'&&<View testID="admin-loyalty" style={{gap:18}}><Metrics items={[{label:t('balances'),value:report.rewardSummary.balance,icon:'gift'},{label:t('earned'),value:report.rewardPeriod.earned,icon:'plus-circle'},{label:t('spent'),value:report.rewardPeriod.spent,icon:'minus-circle'},{label:t('rewardActivity'),value:report.rewardPeriod.transactions,icon:'list'}]}/><AText>{t('allTime')}</AText><AText kind="muted">{t('rules')}</AText><Panel title={t('rewards')}><Row><Switch accessibilityLabel={t('rewards')} value={draft.settings.rewardsEnabled} onValueChange={v=>setting('rewardsEnabled',v)}/><AText>{t(draft.settings.rewardsEnabled?'active':'hidden')}</AText></Row>{(['pointsPerDesign','pointsPerReview','rewardCost'] as const).map((key,i)=><AdminInput key={key} label={t(['designPoints','reviewPoints','cost'][i])+' ('+['0–500','0–100','1–10000'][i]+')'} value={String(draft.settings[key])} onChange={value=>{if(/^\d{0,5}$/.test(value))setting(key,Number(value));}}/>)}<AdminInput label={t('code')} value={draft.settings.rewardLabel} onChange={v=>setting('rewardLabel',v)}/></Panel><AdminRewardHistory token={token} query={query}/></View>}
 {tab==='content'&&<ContentEditor {...editor}/>}
 {tab==='ai'&&<BusinessIntelligence token={token} days={days} applied={applied} report={report} config={draft} notify={notify} onTab={view}/>}
 {tab==='settings'&&<View style={{gap:18}}><Panel title={t('settings')}><Row><Switch accessibilityLabel={t('assistant')} value={draft.settings.assistantEnabled} onValueChange={v=>setting('assistantEnabled',v)}/><AText>{t('assistant')}</AText></Row><AdminInput label={t('publicUrl')} value={draft.settings.publicSiteUrl||CUSTOMER_SITE} onChange={v=>setting('publicSiteUrl',v||CUSTOMER_SITE)}/><Action title={t('advanced')} onPress={()=>setAdvanced(!advanced)}/>{advanced&&<AdminRagStatus ar={ar}/>}</Panel><Panel title={t('audit')}>{!report.audit.length&&<AText>{t('empty')}</AText>}{report.audit.map((a,i)=><View key={i} style={ak.line}><AText>{t(({'Updated products, settings or campaigns':'auditConfig','Updated world directory and contact details':'markets','Updated distribution request status':'inquiries','Updated order status':'orders','Reviewed customer feedback':'reviewed'} as Record<string,string>)[a.action]||'audit')}</AText><AText kind="muted">{new Date(a.created*1000).toLocaleString(language)}</AText></View>)}</Panel></View>}
 {tab==='planning'&&<AdminPlanning {...editor}/>}
 </>}
 </ScrollView></View>;
}
