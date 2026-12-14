import {deviceStorage} from './deviceStorage';
// v1 was written on mount, so it cannot prove the visitor saw or skipped the film.
export const INTRO_SEEN_KEY='nablus-cinematic-intro-seen-v2';
export type IntroCloseReason='completed'|'skipped'|'unavailable';
export function shouldShowIntro(){try{return deviceStorage.getItem(INTRO_SEEN_KEY)!=='1';}catch{return true;}}
export function markIntroSeen(){try{deviceStorage.setItem(INTRO_SEEN_KEY,'1');}catch{/* Playback still works when storage is unavailable. */}}
