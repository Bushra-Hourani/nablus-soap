import React from 'react';
import {StyleSheet,type StyleProp,type TextStyle} from 'react-native';
import {useFonts,isLoaded} from 'expo-font';

// Display faces shared with the web home page (HomeStory.web.tsx loads the woff2 subsets).
// The app loads the full TTF files: Rammetto One for Latin, Lalezar for Arabic.
const faces={
 NablusDisplay:require('../assets/fonts/rammetto-one.ttf'),
 NablusDisplayAr:require('../assets/fonts/lalezar.ttf'),
};

/** Put `fontFamily:DISPLAY` in a heading style. The localized Text picks the Latin or Arabic face from the text itself. */
export const DISPLAY='NablusDisplay';
// Rammetto One is much wider than the serif it replaces, so Latin headings are drawn a little smaller.
const LATIN_SCALE=.8;

/** Starts loading the display faces; call once near the root of the app. */
export function useDisplayFontLoader(){return useFonts(faces)[0];}

/** Text style for display headlines; falls back to the bold system face until the files load. */
export function useDisplayFont(ar:boolean){
 const [loaded]=useFonts(faces);
 return loaded?{fontFamily:ar?'NablusDisplayAr':'NablusDisplay',fontWeight:'normal' as const}:{fontWeight:'900' as const};
}

const arabic=/[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/;
const textOf=(node:React.ReactNode):string=>{
 if(node==null||typeof node==='boolean')return '';
 if(typeof node==='string'||typeof node==='number')return String(node);
 if(Array.isArray(node))return node.map(textOf).join('');
 if(React.isValidElement(node))return textOf((node.props as {children?:React.ReactNode}).children);
 return '';
};

/** Resolves the DISPLAY marker in a Text style to the right face for its content. */
export function resolveDisplay(style:StyleProp<TextStyle>,children:React.ReactNode):StyleProp<TextStyle>{
 if(!style)return style;
 const flat=StyleSheet.flatten(style);
 if(flat?.fontFamily!==DISPLAY)return style;
 const ar=arabic.test(textOf(children)),face=ar?'NablusDisplayAr':DISPLAY;
 if(!isLoaded(face))return [style,{fontFamily:undefined,fontWeight:'700'}];
 if(ar)return [style,{fontFamily:face,fontWeight:'normal'}];
 const scaled:TextStyle={fontFamily:face,fontWeight:'normal'};
 if(typeof flat.fontSize==='number')scaled.fontSize=flat.fontSize*LATIN_SCALE;
 if(typeof flat.lineHeight==='number')scaled.lineHeight=Math.max(flat.lineHeight*LATIN_SCALE,(scaled.fontSize||flat.lineHeight)*1.12);
 if(typeof flat.letterSpacing==='number'&&flat.letterSpacing<0)scaled.letterSpacing=0;
 return [style,scaled];
}
