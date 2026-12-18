import React,{useMemo,useRef,useState} from 'react';
import {PanResponder,Platform,View} from './localizedNative';
import Svg,{Circle,Line} from 'react-native-svg';
import {Point,SCENE} from './soapSimulation';

type Props={children:React.ReactNode;disabled:boolean;label:string;hint:Point|null;cursorStart:Point;onDown:(p:Point,time:number)=>void;onMove:(p:Point,time:number)=>void;onUp:(time:number)=>void};
export default function FactorySurface({children,disabled,label,hint,cursorStart,onDown,onMove,onUp}:Props){
 const size=useRef({width:800,height:680}),callbacks=useRef({onDown,onMove,onUp,disabled}),frame=useRef({left:0,top:0,width:800,height:680}),held=useRef(false),keyHeld=useRef(false),keyPoint=useRef(cursorStart);
 const [keyboard,setKeyboard]=useState(false),[cursor,setCursor]=useState(cursorStart);
 callbacks.current={onDown,onMove,onUp,disabled};
 const time=()=>typeof performance!=='undefined'?performance.now():Date.now();
 const pan=useMemo(()=>PanResponder.create({onStartShouldSetPanResponder:()=>!callbacks.current.disabled,onMoveShouldSetPanResponder:()=>!callbacks.current.disabled,onPanResponderTerminationRequest:()=>false,onPanResponderGrant:e=>{held.current=true;callbacks.current.onDown({x:e.nativeEvent.locationX/size.current.width*SCENE.width,y:e.nativeEvent.locationY/size.current.height*SCENE.height},time());},onPanResponderMove:e=>{if(held.current)callbacks.current.onMove({x:e.nativeEvent.locationX/size.current.width*SCENE.width,y:e.nativeEvent.locationY/size.current.height*SCENE.height},time());},onPanResponderRelease:()=>{held.current=false;callbacks.current.onUp(time());},onPanResponderTerminate:()=>{held.current=false;callbacks.current.onUp(time());}}),[]);
 // React Native Web forwards the bubbling Pointer Events; capture variants are filtered.
 const web=Platform.OS==='web'?{
  onPointerDown:(event:any)=>{if(callbacks.current.disabled||event.button>0)return;event.preventDefault();event.stopPropagation();setKeyboard(false);const rect=event.currentTarget.getBoundingClientRect();frame.current=rect;event.currentTarget.setPointerCapture?.(event.pointerId);held.current=true;callbacks.current.onDown({x:(event.clientX-rect.left)/rect.width*800,y:(event.clientY-rect.top)/rect.height*680},time());},
  onPointerMove:(event:any)=>{if(!held.current)return;event.preventDefault();const rect=frame.current;callbacks.current.onMove({x:(event.clientX-rect.left)/rect.width*800,y:(event.clientY-rect.top)/rect.height*680},time());},
  onPointerUp:(event:any)=>{if(!held.current)return;event.preventDefault();const rect=frame.current;callbacks.current.onMove({x:(event.clientX-rect.left)/rect.width*800,y:(event.clientY-rect.top)/rect.height*680},time());held.current=false;callbacks.current.onUp(time());event.currentTarget.releasePointerCapture?.(event.pointerId);},
  onPointerCancel:()=>{if(held.current){held.current=false;callbacks.current.onUp(time());}},
  onFocus:()=>{keyPoint.current=cursorStart;setCursor(cursorStart);setKeyboard(true);},
  onKeyDownCapture:(event:any)=>{if(callbacks.current.disabled)return;const offsets:Record<string,Point>={ArrowLeft:{x:-1,y:0},ArrowRight:{x:1,y:0},ArrowUp:{x:0,y:-1},ArrowDown:{x:0,y:1}};if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();if(event.repeat)return;keyHeld.current=!keyHeld.current;if(keyHeld.current)callbacks.current.onDown(keyPoint.current,time());else callbacks.current.onUp(time());}else if(offsets[event.key]){event.preventDefault();event.stopPropagation();const delta=offsets[event.key],step=event.shiftKey?60:18;keyPoint.current={x:Math.max(5,Math.min(795,keyPoint.current.x+delta.x*step)),y:Math.max(5,Math.min(675,keyPoint.current.y+delta.y*step))};setCursor(keyPoint.current);setKeyboard(true);if(keyHeld.current)callbacks.current.onMove(keyPoint.current,time());}else if(event.key==='Escape'&&keyHeld.current){keyHeld.current=false;callbacks.current.onUp(time());}},
  onBlur:()=>{setKeyboard(false);if(keyHeld.current){keyHeld.current=false;callbacks.current.onUp(time());}},
 }:{};
 return <View testID="factory-surface" onLayout={e=>{size.current={width:e.nativeEvent.layout.width,height:e.nativeEvent.layout.height};}} style={{width:'100%',aspectRatio:800/680,position:'relative',overflow:'hidden',borderRadius:18}}>
  {children}
  {(hint||keyboard)&&<View pointerEvents="none" style={{position:'absolute',inset:0}}><Svg width="100%" height="100%" viewBox="0 0 800 680" accessible={false}>{hint&&<><Circle cx={hint.x} cy={hint.y} r="57" fill="#fff1b1" opacity=".18"/><Circle cx={hint.x} cy={hint.y} r="48" fill="none" stroke="#fff1bc" strokeWidth="5" strokeDasharray="9 9"/></>}{keyboard&&<><Circle cx={cursor.x} cy={cursor.y} r="17" fill="#fff9d9" stroke="#49694d" strokeWidth="3"/><Line x1={cursor.x-25} y1={cursor.y} x2={cursor.x+25} y2={cursor.y} stroke="#49694d" strokeWidth="2"/><Line x1={cursor.x} y1={cursor.y-25} x2={cursor.x} y2={cursor.y+25} stroke="#49694d" strokeWidth="2"/></>}</Svg></View>}
  <View pointerEvents={disabled?'none':'auto'} testID="factory-interaction-layer" accessible accessibilityRole="image" accessibilityLabel={label} focusable={!disabled} {...(Platform.OS==='web'?web:pan.panHandlers)} style={[{position:'absolute',inset:0},Platform.OS==='web'&&({touchAction:'none',userSelect:'none',outlineStyle:'none'} as any)]}/>
 </View>;
}
