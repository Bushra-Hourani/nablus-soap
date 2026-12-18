import {languageSettings,supportedLanguages,LanguageCode} from './languageConfig';
export const languageNames=Object.fromEntries(supportedLanguages.map(code=>[code,languageSettings[code].name])) as Record<LanguageCode,string>;
export const languageOptions=supportedLanguages.map(code=>({code,label:languageSettings[code].label}));
