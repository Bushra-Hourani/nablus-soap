import type {Product} from './catalog';
import type {Report} from './adminTypes';

/** Full-screen admin overview. The interactive version is web-only (AdminCommandCenter.web.tsx);
 * native apps keep the regular overview report. */
export type CommandCenterProps={token:string;report:Report|null;products:Product[];language:string;ar:boolean;reload:number;onTab:(key:string)=>void;onExit:()=>void;onLogout:()=>void};
export const commandCenterAvailable=false;
export default function AdminCommandCenter(_:CommandCenterProps){return null;}
