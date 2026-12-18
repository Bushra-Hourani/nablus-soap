import React,{useEffect,useState} from 'react';
import {Text,View} from './localizedNative';
import {API,request} from './storage';
import {fs} from './factoryStyles';
type Status={provider:string;model:string;provider_configured:boolean;knowledge_passages:number;local?:boolean;model_loaded?:boolean;state?:string;last_error?:string|null};
export default function AdminRagStatus({ar}:{ar:boolean}){
  const [status,setStatus]=useState<Status|null>(null);
  useEffect(()=>{
    let live=true;
    const refresh=()=>{if(API)void request('/api/ai/assistant/status').then(value=>{if(live)setStatus(value);}).catch(()=>{});};
    refresh();const timer=setInterval(refresh,15000);
    return()=>{live=false;clearInterval(timer);};
  },[]);
  const t=(a:string,e:string)=>ar?a:e,align={textAlign:ar?'right':'left'} as const;
  const knowledge=status?.provider==='knowledge';
  return <View testID="admin-rag-status" style={[fs.panel,{marginBottom:20}]}>
    <Text style={[fs.sectionTitle,align]}>{t('مساعد الصابون والمصادر','Soap guide & knowledge sources')}</Text>
    <Text style={[fs.small,align]}>{knowledge?t('يجيب من مصادر المعرفة المعتمدة عن الصابون والمنتجات والهدايا وميزات الموقع، ويرفض المواضيع الأخرى. لا يُشغّل نموذجاً لغوياً في هذا الوضع.','Answers from approved knowledge sources about soap, products, gifts and website features, and declines unrelated topics. This mode does not run a language model.'):t('يجيب النموذج المحلي عن أسئلة الصابون، ويستخدم مصادر الموقع للمنتجات واللعبة والمكافآت.','The local model answers soap questions and uses website sources for products, the game and rewards.')}</Text>
    {status?<>
      <Text style={[fs.label,align]}>{knowledge?t('مساعد قاعدة المعرفة','Knowledge-base assistant'):status.local?'Ollama · '+status.model:t('المساعد غير متاح','Assistant unavailable')}</Text>
      <Text style={[fs.small,align]}>{knowledge?t('جاهز للاسترجاع من المصادر دون مفتاح API أو خدمة مدفوعة. يوضح عندما لا تتوفر المعلومة.','Ready to retrieve sources without an API key or paid service. Missing information is stated clearly.'):status.provider_configured?t('النموذج المحلي متاح دون حساب مدفوع.','Local model available without a paid account.'):t('النموذج المحلي غير متاح. شغّل Ollama على جهازك.','Local model unavailable. Start Ollama on your computer.')}</Text>
      {status.local&&<Text style={[fs.small,align]}>{status.model_loaded?t('النموذج محمّل وجاهز.','Model loaded and ready.'):t('سيتم تحميل النموذج عند إرسال السؤال.','The model loads when a question is sent.')}{status.last_error?t(' تعذّر آخر طلب.',' The last request failed.'):''}</Text>}
      <Text style={[fs.small,align]}>{status.knowledge_passages} {t('مقطعاً معرفياً متاحاً للاسترجاع','knowledge passages available for retrieval')}</Text>
      {__DEV__&&status.local&&<Text style={[fs.small,align]}>{t('لتشغيل النموذج المحلي: scripts/start-local-ai.ps1. الإعدادات في backend/.env.','Start the local model: scripts/start-local-ai.ps1. Configuration is in backend/.env.')}</Text>}
    </>:<Text style={[fs.small,align]}>{t('تعذّر تحميل حالة المساعد.','Guide status is unavailable.')}</Text>}
  </View>;
}
