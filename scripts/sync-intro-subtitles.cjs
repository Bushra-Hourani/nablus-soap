// WebVTT is the source of truth. Native playback uses this generated cue mirror.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const base=path.resolve(__dirname,'../assets/intro');
const languages=['ar','en','nl','de','zh','ko','es','id','ms','tr','ja','fi'];
const seconds=s=>s.split(':').reduce((total,n)=>total*60+Number(n),0);
const parse=language=>{
const input=fs.readFileSync(path.join(base,`subtitles.${language}.vtt`),'utf8').replace(/\r/g,'');
assert(input.startsWith('WEBVTT\n'),'Missing WebVTT header: '+language);
return input.trim().split(/\n\s*\n/).slice(1).map(block=>{
 const lines=block.split('\n'),line=lines.findIndex(x=>x.includes(' --> '));assert(line>=0);
 const [start,end]=lines[line].split(' --> ').map(seconds);const text=lines.slice(line+1).join('\n');
 assert(Number.isFinite(start)&&end>start&&end<=45.35&&text.length>0,'Invalid cue');
 return {start,end,text};
});};
const original=parse('en');
for(const language of languages){
const cues=parse(language);
assert.deepEqual(cues.map(({start,end})=>[start,end]),original.map(({start,end})=>[start,end]),'Original timings must be preserved: '+language);
for(let i=1;i<cues.length;i++)assert(cues[i].start>=cues[i-1].end,'Overlapping cues');
const output=JSON.stringify(cues,null,2)+'\n',target=path.join(base,`subtitles.${language}.json`);
if(process.argv.includes('--check'))assert.equal(fs.readFileSync(target,'utf8'),output,'Run node scripts/sync-intro-subtitles.cjs');
else fs.writeFileSync(target,output);
}
console.log(`${languages.length} language tracks, each with ${original.length} synchronized WebVTT cues ${process.argv.includes('--check')?'verified':'generated'}.`);
