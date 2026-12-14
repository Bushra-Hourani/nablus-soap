export const POUR_DURATION=12000;
export type PourFrame={phase:'ready'|'tilting'|'pouring'|'last-drop'|'empty'|'returning'|'reset';fill:number;tilt:number;streamStart:number;streamEnd:number;opacity:number;impact:number};
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
export function pourFrame(elapsed:number):PourFrame {
 const t=((elapsed%POUR_DURATION)+POUR_DURATION)%POUR_DURATION;
 const base={fill:1,tilt:0,streamStart:0,streamEnd:0,opacity:1,impact:0};
 if(t<900)return {...base,phase:'ready'};
 if(t<1600)return {...base,phase:'tilting',tilt:10*smooth((t-900)/700),streamEnd:clamp((t-1300)/300)*.2};
 if(t<7600){const fraction=clamp((t-1600)/6000);return {...base,phase:'pouring',fill:1-fraction,tilt:10+20*smooth(fraction),streamEnd:Math.min(1,.2+(t-1600)/450),impact:clamp((t-2000)/300)*(.8+.15*Math.sin(t/190))};}
 if(t<8250)return {...base,phase:'last-drop',fill:0,tilt:30,streamStart:clamp((t-7600)/650),streamEnd:1,impact:1-clamp((t-7600)/650)};
 if(t<9350)return {...base,phase:'empty',fill:0,tilt:30};
 if(t<10050)return {...base,phase:'returning',fill:0,tilt:30*(1-smooth((t-9350)/700))};
 if(t<10400)return {...base,phase:'reset',fill:0,opacity:1-smooth((t-10050)/350)};
 if(t<10950)return {...base,phase:'reset',opacity:smooth((t-10400)/550)};
 return {...base,phase:'ready'};
}
