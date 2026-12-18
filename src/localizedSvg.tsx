import React from 'react';
import {Text as SvgText,TextProps} from 'react-native-svg';
import {useLanguage,translateChildren} from './Localization';
export const Text=React.forwardRef<SvgText,TextProps&{localize?:boolean}>(({children,localize=true,...props},ref)=>{const language=useLanguage();return <SvgText {...props} ref={ref}>{localize?translateChildren(children,language):children}</SvgText>;});
