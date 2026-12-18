import settings from '../shared/languages.json';
export type LanguageCode=keyof typeof settings;
export const languageSettings=settings;
export const supportedLanguages=Object.keys(settings) as LanguageCode[];
export const isLanguage=(value:unknown):value is LanguageCode=>typeof value==='string'&&Object.prototype.hasOwnProperty.call(settings,value);
export const languageDirection=(value:string):'rtl'|'ltr'=>isLanguage(value)&&settings[value].direction==='rtl'?'rtl':'ltr';
export const languageLocale=(value:string)=>isLanguage(value)?settings[value].locale:settings.en.locale;
