import React,{createContext,useContext,useEffect} from 'react';
import {Platform} from 'react-native';
import {translateText,setActiveLanguage} from './translations';
import {languageDirection,isLanguage} from './languageConfig';

const LocaleContext=createContext('en');
export function LocaleProvider({language,children}:{language:string;children:React.ReactNode}){
 // Keep imperative exports and error formatting in sync with this render too.
 // No input, stored record or user-authored text is rewritten.
 if(isLanguage(language))setActiveLanguage(language);
 useEffect(()=>{if(Platform.OS==='web'){
  document.documentElement.lang=language;document.documentElement.dir=languageDirection(language);
  // Existing React Native layouts already reverse Arabic rows explicitly.
  // Keep their coordinate system stable, including portaled dialogs.
  document.body.style.direction='ltr';
 }},[language]);
 return <LocaleContext.Provider value={language}>{children}</LocaleContext.Provider>;
}
export const useLanguage=()=>useContext(LocaleContext);
export const useTranslate=()=>{const language=useLanguage();return (text:string)=>translateText(text,language);};
export function translateChildren(children:React.ReactNode,language:string):React.ReactNode{
 if(typeof children==='string')return translateText(children,language);
 if(Array.isArray(children)){
  const result:React.ReactNode[]=[];let text='';
  const flush=()=>{if(text){result.push(translateText(text,language));text='';}};
  for(const child of children){if(typeof child==='string'||typeof child==='number')text+=String(child);else{flush();result.push(translateChildren(child,language));}}flush();return result;
 }
 return children;
}
