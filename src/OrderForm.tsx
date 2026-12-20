import React,{useRef,useState} from 'react';
import {View,Text,TextInput,Pressable,StyleSheet,Platform} from './localizedNative';
import {Product,photos} from './catalog';
import {Icon,ProductVisual} from './ui';
import {DISPLAY} from './displayFont';
import {API,request,uid} from './storage';

// Order request sent to the company. There are no prices or online payment:
// the company calls the customer to confirm price, availability and delivery.
const P={ink:'#22382B',olive:'#8A9849',grey:'#646E5A',cream:'#F3EFE3',card:'#FBF9F2',sand:'#EFE9DA',line:'#DCD5C1',red:'#9B3D2E'};
type Line={product:Product;quantity:number};
type Props={
 rtl:boolean;language:string;products:Product[];name:(p:Product)=>string;
 connected:boolean;token:()=>string;onClose?:()=>void;onDone?:(reference:string)=>void;testID?:string;
};
const PHONE=/^\+?[0-9][0-9 ()-]{5,22}[0-9]$/;

export default function OrderForm({rtl,language,products,name,connected,token,onClose,onDone,testID='order-form'}:Props){
 const t=(ar:string,en:string)=>rtl?ar:en;
 const row={flexDirection:rtl?'row-reverse':'row'} as const,align={textAlign:rtl?'right':'left'} as const;
 const [lines,setLines]=useState<Line[]>(()=>products.map(product=>({product,quantity:1})));
 const [form,setForm]=useState({name:'',phone:'',city:'',address:'',notes:''});
 const [consent,setConsent]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[done,setDone]=useState('');
 const [touched,setTouched]=useState(false);
 const attempt=useRef<{key:string;id:string}|null>(null);
 const set=(key:keyof typeof form)=>(value:string)=>setForm(f=>({...f,[key]:value}));
 const quantity=(id:string,delta:number)=>setLines(ls=>ls.map(l=>l.product.id===id?{...l,quantity:Math.min(50,Math.max(1,l.quantity+delta))}:l));
 const drop=(id:string)=>setLines(ls=>ls.filter(l=>l.product.id!==id));

 const problems={
  name:form.name.trim().length<2,
  phone:!PHONE.test(form.phone.trim()),
  city:form.city.trim().length<2,
  consent:!consent,
  items:!lines.length,
 };
 const invalid=Object.values(problems).some(Boolean);
 const offline=!API||!connected;

 const submit=async()=>{
  setTouched(true);setError('');
  if(invalid||busy)return;
  if(offline){setError(t('إرسال الطلب يحتاج اتصالاً بخادم الموقع. حاول بعد قليل.','Sending an order needs the site server. Please try again shortly.'));return;}
  const body={items:lines.map(l=>({productId:l.product.id,quantity:l.quantity})),name:form.name.trim(),phone:form.phone.trim(),city:form.city.trim(),address:form.address.trim(),notes:form.notes.trim(),consent:true as const,language};
  // Retrying the very same order reuses its reference, so a lost reply never creates a duplicate.
  const key=JSON.stringify(body);
  if(attempt.current?.key!==key)attempt.current={key,id:uid()};
  setBusy(true);
  try{
   const result=await request('/api/orders',{id:attempt.current.id,...body},token());
   const reference=String(result.id||attempt.current.id);
   attempt.current=null;setDone(reference);onDone?.(reference);
  }catch(e){
   const message=String(e instanceof Error?e.message:e);
   setError(/429|try again later/i.test(message)?t('أرسلت عدة طلبات خلال وقت قصير. حاول مرة أخرى بعد ساعة.','You sent several orders in a short time. Please try again in an hour.')
    :/unavailable/i.test(message)?t('أحد المنتجات لم يعد متاحاً. احذفه وحاول مجدداً.','One of the products is no longer available. Remove it and try again.')
    :/422/.test(message)?t('تأكد من الاسم ورقم الهاتف والمدينة.','Check your name, phone number and city.')
    :t('تعذّر إرسال الطلب. تحقق من الاتصال وحاول مجدداً.','The order could not be sent. Check your connection and try again.'));
  }finally{setBusy(false);}
 };

 if(done)return <View testID={`${testID}-success`} style={f.panel}>
  <View style={[row,{gap:14,alignItems:'center'}]}>
   <View style={f.okIcon}><Icon name="check" size={22} color={P.cream}/></View>
   <View style={{flex:1}}>
    <Text style={[f.title,align]}>{t('وصل طلبك','Your order was received')}</Text>
    <Text style={[f.note,align]}>{t('سيتصل بك فريق الشركة لتأكيد السعر والتوصيل.','The company team will call you to confirm price and delivery.')}</Text>
   </View>
  </View>
  <View style={[f.reference,row]}><Text style={f.label}>{t('رقم الطلب','Order reference')}</Text><Text localize={false} selectable style={f.referenceText}>{done.slice(-8).toUpperCase()}</Text></View>
  {onClose&&<Pressable testID={`${testID}-close`} accessibilityRole="button" onPress={onClose} style={[f.secondary,{alignSelf:rtl?'flex-end':'flex-start'}]}><Text style={f.secondaryText}>{t('تم','Done')}</Text></Pressable>}
 </View>;

 const field=(key:keyof typeof form,label:string,options:{required?:boolean;bad?:boolean;hint?:string;multiline?:boolean;keyboard?:'phone-pad';auto?:string}={})=><View style={{gap:7,flex:1,minWidth:200}}>
  <Text style={[f.label,align]}>{label}{options.required?' *':''}</Text>
  <TextInput testID={`${testID}-${key}`} accessibilityLabel={label} value={form[key]} onChangeText={set(key)} multiline={options.multiline} keyboardType={options.keyboard} maxLength={key==='notes'?1000:key==='address'?300:key==='phone'?25:100}
   {...(Platform.OS==='web'&&options.auto?{autoComplete:options.auto as any}:{})}
   style={[f.input,align,options.multiline&&{minHeight:84,textAlignVertical:'top',paddingTop:12},touched&&options.bad&&{borderColor:P.red}]}/>
  {touched&&options.bad&&!!options.hint&&<Text style={[f.error,align]}>{options.hint}</Text>}
 </View>;

 return <View testID={testID} style={f.panel}>
  <View style={[row,{justifyContent:'space-between',alignItems:'flex-start',gap:12}]}>
   <View style={{flex:1}}>
    <Text style={[f.kicker,align,rtl&&{letterSpacing:0}]}>{t('طلب من الموقع','ORDER REQUEST')}</Text>
    <Text style={[f.title,align]}>{t('اطلب صابونك','Order your soap')}</Text>
   </View>
   {onClose&&<Pressable testID={`${testID}-cancel`} accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={f.iconButton}><Icon name="x" size={18} color={P.ink}/></Pressable>}
  </View>

  <View style={{gap:10}}>
   {lines.map(l=><View key={l.product.id} testID={`${testID}-line-${l.product.id}`} style={[f.line,row]}>
    <View style={f.thumb}><ProductVisual product={l.product} size={52} fit={photos[l.product.id]||l.product.imageUrl?'contain':'cover'}/></View>
    <Text localize={false} numberOfLines={2} style={[f.lineName,align]}>{name(l.product)}</Text>
    <View style={[row,f.stepper]}>
     <Pressable testID={`${testID}-less-${l.product.id}`} accessibilityRole="button" accessibilityLabel="Decrease quantity" disabled={l.quantity<=1} onPress={()=>quantity(l.product.id,-1)} style={[f.step,l.quantity<=1&&{opacity:.35}]}><Icon name="minus" size={14} color={P.ink}/></Pressable>
     <Text localize={false} testID={`${testID}-qty-${l.product.id}`} style={f.qty}>{l.quantity}</Text>
     <Pressable testID={`${testID}-more-${l.product.id}`} accessibilityRole="button" accessibilityLabel="Increase quantity" disabled={l.quantity>=50} onPress={()=>quantity(l.product.id,1)} style={[f.step,l.quantity>=50&&{opacity:.35}]}><Icon name="plus" size={14} color={P.ink}/></Pressable>
    </View>
    {lines.length>1&&<Pressable accessibilityRole="button" accessibilityLabel="Remove from order" onPress={()=>drop(l.product.id)} style={f.iconButton}><Icon name="trash-2" size={15} color={P.grey}/></Pressable>}
   </View>)}
  </View>

  <View style={[row,{gap:14,flexWrap:'wrap'}]}>
   {field('name',t('الاسم','Name'),{required:true,bad:problems.name,hint:t('اكتب اسمك','Enter your name'),auto:'name'})}
   {field('phone',t('رقم الهاتف','Phone number'),{required:true,bad:problems.phone,hint:t('اكتب رقماً صحيحاً، مثل ‎+970 59 000 0000','Enter a valid number, e.g. +970 59 000 0000'),keyboard:'phone-pad',auto:'tel'})}
  </View>
  <View style={[row,{gap:14,flexWrap:'wrap'}]}>
   {field('city',t('المدينة','City'),{required:true,bad:problems.city,hint:t('اكتب مدينتك','Enter your city'),auto:'address-level2'})}
   {field('address',t('العنوان (اختياري)','Address (optional)'),{auto:'street-address'})}
  </View>
  {field('notes',t('ملاحظات (اختياري)','Notes (optional)'),{multiline:true})}

  <Pressable testID={`${testID}-consent`} accessibilityRole="checkbox" accessibilityState={{checked:consent}} onPress={()=>setConsent(c=>!c)} style={[row,{gap:11,alignItems:'flex-start'}]}>
   <View style={[f.box,consent&&f.boxOn,touched&&problems.consent&&{borderColor:P.red}]}>{consent&&<Icon name="check" size={13} color={P.cream}/>}</View>
   <Text style={[f.note,align,{flex:1}]}>{t('أوافق على أن تستخدم الشركة اسمي ورقمي للتواصل معي بخصوص هذا الطلب فقط.','I agree that the company may use my name and number to contact me about this order only.')}</Text>
  </Pressable>

  <View style={[f.honest,row]}><Icon name="info" size={16} color={P.olive}/><Text style={[f.note,align,{flex:1}]}>{t('لا يوجد دفع إلكتروني. بعد الإرسال يتصل بك فريق الشركة لتأكيد السعر والتوفر والتوصيل.','There is no online payment. After you send it, the company team calls you to confirm price, availability and delivery.')}</Text></View>
  {!!error&&<Text accessibilityRole="alert" testID={`${testID}-error`} style={[f.error,align]}>{error}</Text>}
  {touched&&invalid&&!error&&<Text style={[f.error,align]}>{problems.items?t('أضف منتجاً واحداً على الأقل.','Add at least one product.'):t('أكمل الحقول المطلوبة.','Complete the required fields.')}</Text>}

  <Pressable testID={`${testID}-submit`} accessibilityRole="button" accessibilityState={{busy,disabled:busy}} disabled={busy} onPress={submit} style={({pressed})=>[f.primary,row,(busy||pressed)&&{opacity:.75}]}>
   <Text style={f.primaryText}>{busy?t('جارٍ الإرسال…','Sending…'):t('أرسل الطلب','Send order')}</Text>
   <Icon name={rtl?'arrow-left':'arrow-right'} size={17} color={P.cream}/>
  </Pressable>
 </View>;
}

const f=StyleSheet.create({
 panel:{backgroundColor:P.card,borderRadius:20,borderWidth:1,borderColor:P.line,padding:22,gap:18},
 kicker:{fontSize:11,letterSpacing:2,color:P.olive,fontWeight:'700'},
 title:{fontFamily:DISPLAY,fontSize:26,lineHeight:36,color:P.ink,marginTop:4},
 note:{fontSize:13,lineHeight:21,color:P.grey},
 label:{fontSize:12,color:P.ink,fontWeight:'600'},
 input:{borderWidth:1,borderColor:P.line,borderRadius:12,backgroundColor:'#fff',paddingHorizontal:14,paddingVertical:11,fontSize:15,color:P.ink},
 error:{fontSize:12,lineHeight:18,color:P.red},
 line:{alignItems:'center',gap:12,padding:10,borderRadius:14,backgroundColor:P.cream},
 thumb:{width:52,height:52,borderRadius:10,overflow:'hidden',backgroundColor:P.sand},
 lineName:{flex:1,fontSize:15,lineHeight:21,color:P.ink,fontWeight:'600'},
 stepper:{alignItems:'center',borderWidth:1,borderColor:P.line,borderRadius:99,backgroundColor:'#fff'},
 step:{width:34,height:34,alignItems:'center',justifyContent:'center'},
 qty:{minWidth:26,textAlign:'center',fontSize:15,fontWeight:'700',color:P.ink},
 iconButton:{width:36,height:36,borderRadius:18,alignItems:'center',justifyContent:'center'},
 box:{width:22,height:22,borderRadius:6,borderWidth:1.5,borderColor:P.ink,alignItems:'center',justifyContent:'center',marginTop:1},
 boxOn:{backgroundColor:P.ink},
 honest:{gap:10,alignItems:'flex-start',padding:14,borderRadius:12,backgroundColor:'#EEF0DF'},
 primary:{alignItems:'center',justifyContent:'center',gap:10,backgroundColor:P.ink,borderRadius:99,paddingVertical:15,paddingHorizontal:26},
 primaryText:{color:P.cream,fontSize:15,fontWeight:'700'},
 secondary:{borderWidth:1.4,borderColor:P.ink,borderRadius:99,paddingVertical:11,paddingHorizontal:24},
 secondaryText:{color:P.ink,fontSize:14,fontWeight:'700'},
 okIcon:{width:46,height:46,borderRadius:23,backgroundColor:P.olive,alignItems:'center',justifyContent:'center'},
 reference:{justifyContent:'space-between',alignItems:'center',padding:14,borderRadius:12,backgroundColor:P.cream},
 referenceText:{fontSize:16,letterSpacing:2,fontWeight:'700',color:P.ink},
});
