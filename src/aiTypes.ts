export type CreativeBrief = {
 name:string;tagline:string;concept:string;image_prompt:string;ingredients:string[];gift_message?:string;
 palette:string[];shape:'rounded'|'square'|'round';wrap:'botanical'|'heritage'|'minimal';stamp:string;
};
export type AIDraftResult = {mode:'model'|'local_rules';provider_connected:boolean;draft:CreativeBrief;image_generated:false;run_id:string};
export type MatchResult = {mode:'catalog_rules';provider_connected:false;summary:string;run_id:string;items:Array<import('./catalog').Product & {reasons:string[];match_level:'direct'|'related'|'explore'}>};
export type MarketingResult = {
 mode:'model'|'local_rules';provider_connected:boolean;run_id:string;requires_review:true;published:false;
 draft:{title:string;summary:string;actions:string[];hooks:string[];captions:string[];cta:string;experiment:string};
 evidence:{period_days:number;qr_scans:number;workshop_starts:number;saved_designs:number;review_count:number;average_rating:number|null;ingredient_counts:Record<string,number>;wrap_counts:Record<string,number>;review_topics:Record<string,number>;stage_completions:Record<string,number>;limits:string};
 content_plan:Array<{slot:number;week:number;format:string;theme:string;interactive:boolean}>;
};
