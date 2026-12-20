import {useEffect,useReducer} from 'react';
import {deviceStorage} from './deviceStorage';

// Wishlist: product ids saved on this device only (no account, nothing sent to the server).
const KEY='nablus-wishlist';
// Remove only the retired variety from saved favorites; keep every other saved product.
const read=():string[]=>{try{const value=JSON.parse(deviceStorage.getItem(KEY)||'[]');const saved=Array.isArray(value)?value.filter(x=>typeof x==='string').slice(0,100):[];const visible=saved.filter(id=>id!=='dead-sea-mud');if(visible.length!==saved.length){try{deviceStorage.setItem(KEY,JSON.stringify(visible));}catch{}}return visible;}catch{return [];}};
let ids:string[]=read();
const listeners=new Set<()=>void>();
const commit=(next:string[])=>{ids=next;try{deviceStorage.setItem(KEY,JSON.stringify(ids));}catch{}listeners.forEach(l=>l());};

export const wishlist={
 ids:()=>ids,
 has:(id:string)=>ids.includes(id),
 toggle:(id:string)=>commit(ids.includes(id)?ids.filter(x=>x!==id):[id,...ids]),
 remove:(id:string)=>commit(ids.filter(x=>x!==id)),
};

/** Re-renders the caller whenever the wishlist changes anywhere in the app. */
export function useWishlist(){
 const [,refresh]=useReducer((x:number)=>x+1,0);
 useEffect(()=>{listeners.add(refresh);return()=>{listeners.delete(refresh);};},[]);
 return {ids,has:wishlist.has,toggle:wishlist.toggle,remove:wishlist.remove};
}
