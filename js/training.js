import {norm,shuffle} from './vocabulary.js';
import {statusOf,isProblem,problemScore} from './progress.js';
export function editDistance(a,b){
  const x=[...a],y=[...b],d=Array.from({length:x.length+1},(_,i)=>[i]);
  d[0]=Array.from({length:y.length+1},(_,i)=>i);
  for(let i=1;i<=x.length;i++)for(let j=1;j<=y.length;j++){
    d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(x[i-1]!==y[j-1]));
    if(i>1&&j>1&&x[i-1]===y[j-2]&&x[i-2]===y[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);
  }return d[x.length][y.length];
}
export function checkWritten(input,word){
  const answer=norm(input),valid=[word.english,...word.alternatives].map(norm).filter(Boolean);
  if(valid.includes(answer))return 'correct';
  if(answer&&valid.some(v=>v.length>=4&&Math.abs(answer.length-v.length)<=1&&editDistance(answer,v)===1))return 'typo';
  return 'wrong';
}
export function selectWords(words,progress,config){
  let list=words.filter(w=>(!config.categories?.length||config.categories.includes(w.category))&&(!config.level||w.level===config.level)&&
    (!config.status||config.status==='all'||(config.status==='favorite'?w.favorite:config.status==='review'?isProblem(progress[w.id]):statusOf(progress[w.id])===config.status)));
  if(config.mode==='problem') list=list.filter(w=>isProblem(progress[w.id])).sort((a,b)=>problemScore(progress[b.id])-problemScore(progress[a.id]));
  else if(config.shuffle)list=shuffle(list);
  return list.slice(0,Math.max(1,Math.min(words.length,Number(config.count)||10)));
}
const variants=s=>String(s).split(/[,;/()]/).map(norm).filter(Boolean);
const overlaps=(a,b)=>a.some(v=>b.includes(v));
export function makeChoices(word,words,direction='enru'){
  const target=direction==='enru'?'russian':'english';
  const source=direction==='enru'?'english':'russian';
  const good=word[target], chosen=[good], keys=[...variants(good)];
  if(target==='english')keys.push(...word.alternatives.map(norm));
  const sourceKeys=variants(word[source]);
  for(const w of shuffle(words)){
    if(w.id===word.id||overlaps(variants(w[source]),sourceKeys))continue;
    const v=variants(w[target]);
    if(overlaps(v,keys)||(target==='english'&&overlaps(w.alternatives.map(norm),keys))) continue;
    chosen.push(w[target]);keys.push(...v);
    if(chosen.length===4)break;
  }
  return chosen.length===4?shuffle(chosen):null;
}
export function createCards(selected,all,mode){
  return selected.map((word,index)=>{
    const direction=mode==='choice'?(index%2?'ruen':'enru'):mode==='problem'?'ruen':mode;
    const options=mode==='choice'?makeChoices(word,all,direction):null;
    return {word,direction,options,mode};
  }).filter(c=>mode!=='choice'||c.options);
}
