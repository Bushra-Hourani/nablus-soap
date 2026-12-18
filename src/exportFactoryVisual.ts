import {translateText,getActiveLanguage} from './translations';
import {Design} from './catalog';
/** Export the same layered artwork that the customer sees, including their actual choices. */
export function liveCraftSvg(design:Design,names:string):string|null{
 if(typeof document==='undefined'||!design.craft)return null;
 const source=document.getElementById(`craft-art-${design.id}`)?.querySelector('svg');
 if(!source)return null;
 const ns='http://www.w3.org/2000/svg',svg=source.cloneNode(true) as SVGSVGElement;
 svg.setAttribute('xmlns',ns);svg.setAttribute('width','1000');svg.setAttribute('height','950');svg.setAttribute('viewBox','0 0 600 570');svg.removeAttribute('class');svg.removeAttribute('style');
 const background=document.createElementNS(ns,'rect');background.setAttribute('width','600');background.setAttribute('height','570');background.setAttribute('fill','#f6f0df');svg.insertBefore(background,svg.firstChild);
 const title=document.createElementNS(ns,'title');title.textContent=`NABLUS / ${design.craft.personalName||names}`;svg.insertBefore(title,svg.firstChild);
 const addText=(text:string,y:number,size:number,color:string)=>{const el=document.createElementNS(ns,'text');el.setAttribute('x','300');el.setAttribute('y',String(y));el.setAttribute('text-anchor','middle');el.setAttribute('font-family','Arial,sans-serif');el.setAttribute('font-size',String(size));el.setAttribute('fill',color);el.setAttribute('style','unicode-bidi:plaintext');el.textContent=text;svg.appendChild(el);};
 addText(design.craft.personalName||names,485,23,'#35533c');
 addText(`${translateText('Master Soap Maker',getActiveLanguage())} · ${design.craft.skillPoints} ${translateText('craft points',getActiveLanguage())}`,521,18,'#8a713e');
 addText(translateText('NABLUS · Educational digital creation',getActiveLanguage()),553,12,'#74805e');
 return new XMLSerializer().serializeToString(svg);
}
