/** The production website and its API share one HTTPS origin. */
export function resolveApiBase(configured:string|undefined,browserOrigin?:string):string{
 const value=(configured||'').trim();
 if(value==='same-origin')return browserOrigin?.replace(/\/$/,'')||'';
 return value.replace(/\/$/,'');
}
