import QRCode from 'qrcode-terminal/vendor/QRCode';
import {downloadText} from './export';
export const CUSTOMER_SITE='https://nablus-soap.onrender.com';
export function publicBase(value:string){try{const u=new URL(value),h=u.hostname.toLowerCase();if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||!h.includes('.')||h.endsWith('.local')||h.endsWith('.localhost')||h==='localhost'||h==='[::1]'||/^(127\.|10\.|0\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)||h.startsWith('['))return null;return u.href.replace(/\/$/,'');}catch{return null;}}
export function campaignLink(base:string,product:string,campaign:string){const valid=publicBase(base);if(!valid)throw Error('invalidUrl');return `${valid}/?product=${encodeURIComponent(product)}&campaign=${encodeURIComponent(campaign)}`;}
export function qrSvg(value:string){const qr=new QRCode(-1,1);qr.addData(value);qr.make();const n=qr.getModuleCount();let path='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))path+=`M${x+4} ${y+4}h1v1h-1z`;return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 ${n+8} ${n+8}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="${path}" fill="#10271b"/></svg>`;}
export async function downloadQr(id:string,value:string,format:'svg'|'png'){
 const svg=qrSvg(value);if(format==='svg'){downloadText(`nablus-qr-${id}.svg`,svg,'image/svg+xml');return;}
 if(typeof document==='undefined')throw Error('PNG export is available on the website');
 const image=new Image(),url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
 try{await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(Error('Image export failed'));image.src=url;});const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Image export failed');ctx.drawImage(image,0,0);const a=document.createElement('a');a.download=`nablus-qr-${id}.png`;a.href=canvas.toDataURL('image/png');document.body.appendChild(a);a.click();a.remove();}finally{URL.revokeObjectURL(url);}
}
