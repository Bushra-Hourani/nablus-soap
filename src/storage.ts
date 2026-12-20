import {normalizeStorySettings} from './storyContent';
import { deviceStorage } from './deviceStorage';
import { initialState, StudioState } from './catalog';
import {resolveApiBase} from './apiConfig';
const KEY = 'nablus-studio-v2';
export function readState(): StudioState {
  try {
    const saved = deviceStorage.getItem(KEY);
    // Keep the existing offline library intact when reconnecting local admin services.
    try { if(saved&&!deviceStorage.getItem('nablus-offline-state-before-admin-restore'))deviceStorage.setItem('nablus-offline-state-before-admin-restore',saved); } catch {}
    if (saved) {
      const data = JSON.parse(saved);
      return {...initialState, ...data, settings: normalizeStorySettings({...initialState.settings, ...data.settings})};
    }
  } catch { /* Storage may be disabled. The current session remains usable. */ }
  return initialState;
}
export function persistState(state: StudioState) {
  try { deviceStorage.setItem(KEY, JSON.stringify(state)); } catch {}
}
export function uid() { return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`; }
export const API = resolveApiBase(process.env.EXPO_PUBLIC_API_URL,typeof window!=='undefined'?window.location.origin:undefined);
// The guide must settle even when a platform or proxy ignores fetch's abort signal.
export async function requestGuide(body: Record<string,unknown>,token: string,generate=false) {
  const limit=generate?200000:8000;
  let timer: ReturnType<typeof setTimeout>|undefined;
  const deadline=new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error('Guide request timed out')),limit);});
  try{return await Promise.race([request('/api/ai/assistant',{...body,generate},token,undefined,false,limit),deadline]);}
  finally{if(timer)clearTimeout(timer);}
}
export async function request(path: string, body?: unknown, token?: string, method?: string, keepalive=false, timeoutMs=25000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${API}${path}`, {
      method: method || (body === undefined ? 'GET' : 'POST'),
      headers: {'Content-Type': 'application/json', ...(token && token!=='@cookie' ? {Authorization: `Bearer ${token}`} : {})},
      ...(path.startsWith('/api/admin/') ? {credentials:'include' as const} : {}),
      ...(body === undefined ? {} : {body: JSON.stringify(body)}),
      signal: controller.signal,
      ...(keepalive ? {keepalive:true} : {}),
    });
    if (!response.ok) {
      let detail = `Request failed (${response.status})`;
      try { const result = await response.json(); if (typeof result.detail === 'string') detail = result.detail; } catch {}
      throw new Error(detail);
    }
    return await response.json();
  } catch(error) {
    // Stable public messages have bundled translations. Preserve server details
    // and status semantics used by session recovery and admin authentication.
    if(error instanceof TypeError)throw new Error('Connection unavailable. Check your connection and try again.');
    if(error instanceof Error&&error.name==='AbortError')throw new Error('The request timed out. Please try again.');
    throw error;
  } finally { clearTimeout(timeout); }
}

// Local API address is supplied by the launcher's EXPO_PUBLIC_API_URL.
