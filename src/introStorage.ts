import {deviceStorage} from './deviceStorage';
// Keep the legacy viewing record without using it to suppress future openings.
export const INTRO_SEEN_KEY='nablus-cinematic-intro-seen-v2';
export type IntroCloseReason='completed'|'skipped'|'unavailable';
/** Every app opening/reload starts the welcome film, including returning visitors. */
export function shouldShowIntro(){return true;}
export function markIntroSeen(){try{deviceStorage.setItem(INTRO_SEEN_KEY,'1');}catch{/* Playback still works when storage is unavailable. */}}
