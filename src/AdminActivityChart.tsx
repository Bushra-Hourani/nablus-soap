import React,{useState} from 'react';
import {View,Pressable,Platform} from './localizedNative';
import Svg,{Line,Rect,Text as SvgText} from 'react-native-svg';
import {useLanguage} from './Localization';
import {useAdminCopy} from './adminCopy';
import {Report} from './adminTypes';
import {AText,Row,EmptyState} from './AdminKit';
import {C} from './ui';
export default function AdminActivityChart({activity}: {activity:Report['activity']}){
 const t=useAdminCopy(),language=useLanguage(),[selected,setSelected]=useState<number|null>(null),[hidden,setHidden]=useState<string[]>([]),[width,setWidth]=useState(640);
 const keys=['scans','starts','completed'] as const,colors=[C.gold,C.green,C.olive];
 const size=Math.max(1,Math.ceil(activity.length/(width<440?7:14))),buckets=[] as (Report['activity'][number]&{end:string})[];
 for(let i=0;i<activity.length;i+=size){const part=activity.slice(i,i+size);buckets.push({date:part[0].date,end:part[part.length-1].date,scans:part.reduce((n,x)=>n+x.scans,0),starts:part.reduce((n,x)=>n+x.starts,0),completed:part.reduce((n,x)=>n+x.completed,0)});}
 const maximum=Math.max(1,...buckets.flatMap(d=>keys.filter(k=>!hidden.includes(k)).map(k=>d[k]))),step=Math.max(1,Math.ceil(maximum/4)),ceiling=step*4;
 const date=(value:string)=>new Date(value+'T00:00:00Z').toLocaleDateString(language,{month:'short',day:'numeric',timeZone:'UTC'});
 const index=Math.min(selected??Math.max(0,buckets.reduce((last,d,i)=>keys.some(k=>d[k])?i:last,0)),buckets.length-1),point=buckets[index];
 return <View testID="admin-activity-chart" onLayout={e=>setWidth(Math.max(240,e.nativeEvent.layout.width))} style={{gap:10}}><Row>{keys.map((key,i)=><Pressable key={key} testID={'admin-chart-series-'+key} accessibilityRole="button" accessibilityLabel={t(key)} accessibilityState={{selected:!hidden.includes(key)}} aria-pressed={!hidden.includes(key)} onPress={()=>setHidden(h=>h.includes(key)?h.filter(x=>x!==key):h.length<2?[...h,key]:h)} style={{flexDirection:language==='ar'?'row-reverse':'row',gap:6,alignItems:'center',opacity:hidden.includes(key)?.4:1,padding:5}}><View style={{width:10,height:10,borderRadius:3,backgroundColor:colors[i]}}/><AText kind="muted">{t(key)}</AText></Pressable>)}</Row>
 <Svg width="100%" height={225} viewBox={`0 0 ${width} 225`} accessibilityLabel={t('activity')+' · '+t('count')+' · UTC'}>
 {[0,1,2,3,4].map(i=><React.Fragment key={i}><Line x1={42} x2={width-12} y1={174-i*36} y2={174-i*36} stroke="#e1e6d6"/><SvgText fontFamily="Arial, sans-serif" x={35} y={178-i*36} fontSize={12} fill="#53604e" textAnchor="end">{(i*step).toLocaleString(language)}</SvgText></React.Fragment>)}
 <SvgText fontFamily="Arial, sans-serif" x={44} y={15} fontSize={12} fill="#53604e">{t('count')}</SvgText>
 {buckets.map((d,i)=>{const group=(width-60)/Math.max(1,buckets.length),x=45+i*group;return <React.Fragment key={d.date}>{keys.map((k,j)=>!hidden.includes(k)&&<Rect key={k} x={x+j*group*.25} y={174-d[k]/ceiling*144} width={group*.22} height={d[k]/ceiling*144} rx={2} fill={colors[j]}/>)}<Rect x={x} y={23} width={group} height={154} fill={i===selected?'#264b3e0c':'transparent'} {...(Platform.OS==='web'?{onClick:()=>setSelected(i),onMouseEnter:()=>setSelected(i),onFocus:()=>setSelected(i),tabIndex:0,role:'button','aria-label':`${date(d.date)}: ${keys.map(k=>`${t(k)} ${d[k]}`).join(', ')}`,onKeyDown:(e:any)=>{if(['Enter',' '].includes(e.key)){e.preventDefault();setSelected(i);}}}:{onPress:()=>setSelected(i)})}/>{(i===0||i===buckets.length-1||i%Math.max(1,Math.ceil(buckets.length/(width<440?3:5)))===0)&&<SvgText fontFamily="Arial, sans-serif" x={i===0?x:i===buckets.length-1?width-12:x+group/2} y={193} textAnchor={i===0?'start':i===buckets.length-1?'end':'middle'} fontSize={12} fill="#53604e">{date(d.date)}</SvgText>}</React.Fragment>;})}
 <SvgText fontFamily="Arial, sans-serif" x={width/2} y={216} textAnchor="middle" fontSize={12} fill="#53604e">{t('date')}</SvgText></Svg>
 {point&&<View testID="admin-chart-tooltip" accessibilityLiveRegion="polite" style={{backgroundColor:'#eef1e4',padding:10,borderRadius:8,gap:5}}><AText kind="muted">{date(point.date)}{point.end!==point.date?' — '+date(point.end):''}</AText><Row>{keys.map((key,i)=><AText key={key}>{t(key)}: {point[key].toLocaleString(language)}</AText>)}</Row></View>}
 <AText kind="muted">{t('hoverChart')}</AText>{!activity.some(x=>keys.some(k=>x[k]))&&<EmptyState title={t('noActivity')} body={t('emptyHelp')}/>}
 </View>;
}
