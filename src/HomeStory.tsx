import type React from 'react';
import type {Product,StudioState} from './catalog';
import type {Language} from './i18n';
import type {SkinConcernId} from './skincare';

// The home page story is a web-only experience (see HomeStory.web.tsx).
// Native apps keep the existing Discover sections, so this stub renders nothing.
export type HomeStoryProps={
 state:StudioState;language:Language;headline:string;intro:string;
 /** React Native slot rendered inside the web page. */
 preview?:React.ReactNode;
 skin:SkinConcernId|null;onSkinConcern:(id:SkinConcernId|null)=>void;onAskGuide:(question:string)=>void;
 onWorkshop:()=>void;onStory:()=>void;onCollection:()=>void;onProduct:(p:Product)=>void;
 onGiftDesign:()=>void;onRewards:()=>void;onGlobalReach:()=>void;onFactory:()=>void;
};
export const homeStoryAvailable=false;
export default function HomeStory(_props:HomeStoryProps){return null;}
