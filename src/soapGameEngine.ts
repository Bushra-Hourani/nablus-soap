export const BOARD_SIZE=6;
export type Tile={id:number;kind:string;power?:'row'|'burst'};
export type Board=Tile[];
export type Goal={kind:string;target:number};
export type Level={moves:number;goals:Goal[]};
export type Frame={board:Board;hits:number[];combo:number;collected:Record<string,number>;score:number};
export type Turn={board:Board;frames:Frame[];collected:Record<string,number>;score:number;seed:number;nextId:number;shuffled:boolean};
type Random={seed:number;nextId:number};
function random(state:Random){state.seed=(Math.imul(1664525,state.seed)+1013904223)>>>0;return state.seed/4294967296;}
function tile(kind:string,state:Random):Tile{return {id:state.nextId++,kind};}
export function adjacent(a:number,b:number){return a>=0&&b>=0&&a<36&&b<36&&(Math.floor(a/6)===Math.floor(b/6)&&Math.abs(a-b)===1||Math.abs(a-b)===6);}
export function matchGroups(board:Board){
 const groups:number[][]=[];
 for(let axis=0;axis<2;axis++)for(let line=0;line<6;line++){
  let run:number[]=[];
  for(let pos=0;pos<=6;pos++){
   const i=axis?pos*6+line:line*6+pos;
   if(pos<6&&(!run.length||board[i].kind===board[run[0]].kind))run.push(i);
   else{if(run.length>=3)groups.push(run);run=pos<6?[i]:[];}
  }
 }
 return groups;
}
function swapped(board:Board,a:number,b:number){const next=board.slice();[next[a],next[b]]=[next[b],next[a]];return next;}
export function legalMoves(board:Board):Array<[number,number]>{
 const moves:Array<[number,number]>=[];
 for(let i=0;i<36;i++)for(const j of [i+1,i+6])if(adjacent(i,j)&&(board[i].power||board[j].power||matchGroups(swapped(board,i,j)).length))moves.push([i,j]);
 return moves;
}
function fresh(pool:string[],state:Random):Board{
 const board:Board=[];
 for(let i=0;i<36;i++){
  const choices=pool.filter(kind=>!(i%6>=2&&board[i-1].kind===kind&&board[i-2].kind===kind)&&!(i>=12&&board[i-6].kind===kind&&board[i-12].kind===kind));
  board.push(tile(choices[Math.floor(random(state)*choices.length)],state));
 }
 return board;
}
export function createBoard(pool:string[],seed:number,nextId=1){
 if(new Set(pool).size<3)throw Error('The soap game needs at least three ingredient colors.');
 const state={seed:seed>>>0,nextId};let board=fresh(pool,state);
 for(let n=0;n<100&&!legalMoves(board).length;n++)board=fresh(pool,state);
 if(!legalMoves(board).length)throw Error('Could not prepare a playable board.');
 return {board,seed:state.seed,nextId:state.nextId};
}
export function gameLevels(pool:string[]):Level[]{return [
 {moves:16,goals:[{kind:pool[0],target:6},{kind:pool[1],target:6}]},
 {moves:18,goals:[{kind:pool[2],target:9},{kind:pool[3%pool.length],target:6}]},
 {moves:22,goals:[{kind:pool[0],target:9},{kind:pool[1],target:6},{kind:pool[Math.min(4,pool.length-1)],target:6}]},
 ];}
export function goalsComplete(goals:Goal[],collected:Record<string,number>){return goals.every(goal=>(collected[goal.kind]||0)>=goal.target);}
export function resolveSwap(board:Board,a:number,b:number,pool:string[],seed:number,nextId:number):Turn|null{
 if(!adjacent(a,b))return null;
 let current=swapped(board,a,b),groups=matchGroups(current);
 const powers=[a,b].filter(i=>current[i].power);
 if(!groups.length&&!powers.length)return null;
 const state={seed,nextId},frames:Frame[]=[],total:Record<string,number>={};let score=0;
 for(let combo=1;combo<=12;combo++){
  const hits=new Set(groups.flat());if(combo===1)powers.forEach(i=>hits.add(i));
  if(!hits.size)break;
  const expanded=new Set<number>();
  while([...hits].some(i=>current[i].power&&!expanded.has(i))){
   for(const i of [...hits])if(current[i].power&&!expanded.has(i)){
    expanded.add(i);const row=Math.floor(i/6),col=i%6;
    if(current[i].power==='row')for(let x=0;x<6;x++)hits.add(row*6+x);
    else for(let y=Math.max(0,row-1);y<=Math.min(5,row+1);y++)for(let x=Math.max(0,col-1);x<=Math.min(5,col+1);x++)hits.add(y*6+x);
   }
  }
  const long=groups.find(group=>group.length>=4);let anchor=-1;
  if(long){anchor=long.includes(b)?b:long[Math.floor(long.length/2)];if(!current[anchor].power)hits.delete(anchor);else anchor=-1;}
  const collected:Record<string,number>={};for(const i of hits){const kind=current[i].kind;collected[kind]=(collected[kind]||0)+1;total[kind]=(total[kind]||0)+1;}
  const points=hits.size*20*combo;score+=points;frames.push({board:current,hits:[...hits],combo,collected,score:points});
  const cleared:Array<Tile|null>=current.map((value,i)=>hits.has(i)?null:value);
  if(anchor>=0)cleared[anchor]={...current[anchor],power:long!.length>=5?'burst':'row'};
  const next:Board=Array(36);
  for(let col=0;col<6;col++){
   const column=Array.from({length:6},(_,row)=>cleared[row*6+col]).filter((value):value is Tile=>!!value);
   for(let row=5;row>=0;row--)next[row*6+col]=column.pop()||tile(pool[Math.floor(random(state)*pool.length)],state);
  }
  current=next;groups=matchGroups(current);
 }
 let shuffled=false;
 if(matchGroups(current).length||!legalMoves(current).length){const fresh=createBoard(pool,state.seed,state.nextId);current=fresh.board;state.seed=fresh.seed;state.nextId=fresh.nextId;shuffled=true;}
 return {board:current,frames,collected:total,score,seed:state.seed,nextId:state.nextId,shuffled};
}
export function levelStars(movesLeft:number,totalMoves:number){return movesLeft>=totalMoves*.4?3:movesLeft>=totalMoves*.15?2:1;}
