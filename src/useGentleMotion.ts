import {useEffect,useRef} from 'react';
import {Animated,Easing,Platform} from 'react-native';
import {useReducedMotion} from './useReducedMotion';
export function useGentleMotion(){
 const value=useRef(new Animated.Value(0)).current,reduced=useReducedMotion();
 useEffect(()=>{if(reduced){value.setValue(0);return;}const motion=Animated.loop(Animated.sequence([Animated.timing(value,{toValue:1,duration:4200,easing:Easing.inOut(Easing.sin),useNativeDriver:Platform.OS!=='web'}),Animated.timing(value,{toValue:0,duration:4200,easing:Easing.inOut(Easing.sin),useNativeDriver:Platform.OS!=='web'})]));motion.start();return()=>motion.stop();},[reduced,value]);
 return {translateY:value.interpolate({inputRange:[0,1],outputRange:[0,-11]}),rotate:value.interpolate({inputRange:[0,1],outputRange:['-1deg','1deg']})};
}
