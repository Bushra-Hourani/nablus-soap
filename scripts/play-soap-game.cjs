// Play through the actual interface; this helper never edits the game's state.
module.exports=async function playSoapGame({evaluate,click,waitFor}){
 const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict'),box={exports:{}};
 new Function('exports',ts.transpile(fs.readFileSync('src/soapGameEngine.ts','utf8'),{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}))(box.exports);
 const game=box.exports,snapshot=()=>evaluate(`(()=>{const key=Object.keys(localStorage).find(k=>k.startsWith('nablus-soap-game-v1-'));return key?JSON.parse(localStorage.getItem(key)):null;})()`);
 await waitFor(`!!document.querySelector('[data-testid="soap-game"]')`,'soap challenge');
 let state=await snapshot();if(state.phase==='ready')await click('Start the challenge');
 for(let i=0,retries=0;i<180;i++){
  state=await snapshot();if(state.phase==='finished')return state;
  if(state.phase==='wonLevel'){await click('Next chapter');continue;}
  if(state.phase==='lost'){assert(++retries<=8,'Too many retries');await click('Retry this chapter');continue;}
  const goals=game.gameLevels(state.pool)[state.level].goals;
  const moves=game.legalMoves(state.board).map(([a,b])=>{const turn=game.resolveSwap(state.board,a,b,state.pool,state.seed,state.nextId);return {a,b,score:goals.reduce((sum,g)=>sum+Math.min(Math.max(0,g.target-(state.collected[g.kind]||0)),turn.collected[g.kind]||0),0)*100+turn.score*.05};}).sort((a,b)=>b.score-a.score);
  assert(moves.length);for(const index of [moves[0].a,moves[0].b]){await evaluate(`document.querySelector('[data-testid="game-tile-${index}"]').click()`);await new Promise(r=>setTimeout(r,60));}
  await waitFor(`(()=>{const key=Object.keys(localStorage).find(k=>k.startsWith('nablus-soap-game-v1-'));const s=JSON.parse(localStorage.getItem(key));return s.moves!==${state.moves}||s.phase!=='playing';})()`,'soap match settles');
 }
 throw Error('Campaign did not finish');
};
