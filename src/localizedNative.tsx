import React from 'react';
import * as Native from 'react-native';
import {translateText} from './translations';
import {useLanguage,translateChildren} from './Localization';
import {resolveDisplay} from './displayFont';
export * from 'react-native';

const labels=<P extends object>(props:P,language:string):P=>{
 const localized={...props} as Record<string,unknown>;
 for(const key of ['accessibilityLabel','accessibilityHint','aria-label','title','placeholder'])if(typeof localized[key]==='string')localized[key]=translateText(localized[key] as string,language);
 return localized as P;
};
export type Text=Native.Text;
export const Text=React.forwardRef<Native.Text,Native.TextProps&{localize?:boolean}>(({localize=true,children,...props},ref)=>{const language=useLanguage();const content=localize?translateChildren(children,language):children;const base=localize?labels(props,language):props;return <Native.Text {...base} style={resolveDisplay(base.style,content)} ref={ref}>{content}</Native.Text>;});
export type View=Native.View;
export const View=React.forwardRef<Native.View,Native.ViewProps>((props,ref)=>{const language=useLanguage();return <Native.View {...labels(props,language)} ref={ref}/>;});
export const Pressable=React.forwardRef<Native.View,Native.PressableProps>((props,ref)=>{const language=useLanguage();return <Native.Pressable {...labels(props,language)} ref={ref}/>;});
export type TextInput=Native.TextInput;
export const TextInput=React.forwardRef<Native.TextInput,Native.TextInputProps>((props,ref)=>{const language=useLanguage();return <Native.TextInput {...labels(props,language)} ref={ref}/>;});
export type Image=Native.Image;
export const Image=React.forwardRef<Native.Image,Native.ImageProps>((props,ref)=>{const language=useLanguage();return <Native.Image {...labels(props,language)} ref={ref}/>;});
export const Switch=React.forwardRef<Native.Switch,Native.SwitchProps>((props,ref)=>{const language=useLanguage();return <Native.Switch {...labels(props,language)} ref={ref}/>;});
export type ScrollView=Native.ScrollView;
export const ScrollView=React.forwardRef<Native.ScrollView,Native.ScrollViewProps>((props,ref)=>{const language=useLanguage();return <Native.ScrollView {...labels(props,language)} ref={ref}/>;});
export type ImageBackground=Native.ImageBackground;
export const ImageBackground=React.forwardRef<Native.ImageBackground,Native.ImageBackgroundProps>((props,ref)=>{const language=useLanguage();return <Native.ImageBackground {...labels(props,language)} ref={ref}/>;});
