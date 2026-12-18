import {accuracy, dayKey, statusOf, isProblem, problemScore, MODES} from './progress.js';
export function metrics(state, now=new Date()){
  const {words,progress,answers,sessions}=state;
  const counts={new:0,learning:0,mastered:0,review:0};
  for(const w of words)counts[statusOf(progress[w.id])]++;
  const today=dayKey(now);
  const recent=[...words].filter(w=>progress[w.id]?.lastAt).sort((a,b)=>progress[b.id].lastAt.localeCompare(progress[a.id].lastAt)).slice(0,5);
  const correct=answers.filter(a=>a.result==='correct').length;
  return {counts,total:words.length,studied:words.length-counts.new,problem:words.filter(w=>isProblem(progress[w.id])).length,
    todayStudied:new Set(answers.filter(a=>a.day===today).map(a=>a.wordId)).size,
    todayNew:words.filter(w=>progress[w.id]?.firstAt&&dayKey(progress[w.id].firstAt)===today).length,
    recent,totalAnswers:answers.length,correct,accuracy:accuracy(correct,answers.length),
    sessions:sessions.filter(s=>s.answered>0).length,duration:sessions.reduce((n,s)=>n+(s.duration||0),0)};
}
export function dailySeries(answers,days=14,now=new Date()){
  return Array.from({length:days},(_,i)=>{
    const day=new Date(now);day.setDate(day.getDate()-(days-1-i));const key=dayKey(day);
    const a=answers.filter(x=>x.day===key);
    return {day:key,label:key.slice(8)+'.'+key.slice(5,7),count:a.length,correct:a.filter(x=>x.result==='correct').length,percent:accuracy(a.filter(x=>x.result==='correct').length,a.length)};
  });
}
export function byCategory(state){
  return state.categories.map(category=>{
    const words=state.words.filter(w=>w.category===category);
    return {category,total:words.length,mastered:words.filter(w=>statusOf(state.progress[w.id])==='mastered').length,studied:words.filter(w=>statusOf(state.progress[w.id])!=='new').length};
  }).filter(x=>x.total);
}
export function byMode(answers){
  return Object.entries(MODES).map(([mode,label])=>{const a=answers.filter(x=>(x.sessionMode||x.mode)===mode);const correct=a.filter(x=>x.result==='correct').length;return {mode,label,total:a.length,correct,percent:accuracy(correct,a.length)}});
}
export const hardest=state=>state.words.filter(w=>isProblem(state.progress[w.id])).sort((a,b)=>problemScore(state.progress[b.id])-problemScore(state.progress[a.id])).slice(0,10);
export const formatDuration=ms=>{const seconds=Math.floor((ms||0)/1000);return seconds>=3600?Math.floor(seconds/3600)+' ч '+Math.floor(seconds%3600/60)+' мин':seconds>=60?Math.floor(seconds/60)+' мин '+seconds%60+' с':seconds+' с'};
