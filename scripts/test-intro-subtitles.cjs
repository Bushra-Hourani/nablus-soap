// Invariants for the original film, preserved copy and all supported subtitle tracks.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),ts=require('typescript');
require('node:child_process').execFileSync(process.execPath,[path.resolve(__dirname,'sync-intro-subtitles.cjs'),'--check'],{stdio:'inherit'});
require.extensions['.ts']=(module,file)=>module._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,file);
require.extensions['.vtt']=(module,file)=>{module.exports=file;};
const {introSubtitleTracks,getIntroCaption,getIntroSubtitleLanguage}=require('../src/introSubtitles.ts'),{languageOptions}=require('../src/i18n.ts');
const original=require('../assets/intro/subtitles.en.json'),reviewed=require('../shared/locales/reviewed.json'),languages=languageOptions.map(o=>o.code);
assert.deepEqual(Object.keys(introSubtitleTracks).sort(),[...languages].sort(),'Every website language needs its own subtitle track');
const timestamps=original.map(c=>[c.start,c.end]);let checks=0;
for(const language of languages){
 const track=introSubtitleTracks[language];assert.equal(path.basename(track.asset),`subtitles.${language}.vtt`);assert.equal(track.cues.length,12);
 assert.deepEqual(track.cues.map(c=>[c.start,c.end]),timestamps,language+' timing drift');
 const selectedLanguage=language==='ar'||language==='en'?'en':language;
 assert.equal(getIntroSubtitleLanguage(language),selectedLanguage,language+' website subtitle mapping');
 const selectedTrack=introSubtitleTracks[selectedLanguage];
 for(let i=0;i<track.cues.length;i++){
  const cue=track.cues[i],selectedCue=selectedTrack.cues[i];assert.equal(getIntroCaption(language,cue.start),selectedCue.text);
  assert.equal(getIntroCaption(language,(cue.start+cue.end)/2),selectedCue.text);
  assert.equal(getIntroCaption(language,cue.end),selectedTrack.cues[i+1]?.start===cue.end?selectedTrack.cues[i+1].text:'');
  if(language!=='en')assert.notEqual(cue.text,original[i].text,language+' must not fall back to English');
  if(['tr','ja','fi'].includes(language))assert.equal(cue.text,reviewed[original[i].text][language],'Preserve existing '+language+' wording');
  checks+=3;
 }
 for(const time of [-1,37.7,41.42,45.348])assert.equal(getIntroCaption(language,time),'','No text outside narration cues');
}
assert.equal(getIntroCaption('unsupported',10),'','No implicit English fallback');
const film=fs.readFileSync(path.resolve(__dirname,'../assets/intro/nablus-story-original.mp4'));
assert.equal(crypto.createHash('sha256').update(film).digest('hex'),'9d7cae32c64493a034362d551917cea0d0e5e81f6f124cde291b462fb4e346ec','Approved introductory video must remain byte-for-byte unchanged');
console.log(`PASS Arabic/English → English; other ${languages.length-2} website languages → matching subtitles; ${checks} cue boundary checks; all existing tracks and original MP4 preserved.`);
