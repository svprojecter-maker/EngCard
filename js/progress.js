export const MODES = {enru:'Английский → русский',ruen:'Русский → английский',write:'Письменная проверка',choice:'Выбор ответа',problem:'Проблемные слова'};
export const STATUSES = {new:'Новое',learning:'Изучается',mastered:'Освоено',review:'Требует повторения'};
export const SCORE = {correct:1,hard:0,wrong:0,typo:0};
export const dayKey = (value=new Date()) => {
  const d=new Date(value);
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
};
export const blankProgress = () => ({total:0,correct:0,hard:0,wrong:0,typo:0,modes:{},successDays:[],recent:[],lastAt:null,firstAt:null,wasMastered:false,status:'new'});
export const statusOf = p => p?.status || 'new';
export const accuracy = (correct,total) => total?Math.round(correct/total*100):0;
export function updateProgress(previous, answer) {
  const p=previous?JSON.parse(JSON.stringify(previous)):blankProgress();
  const mode=answer.mode==='problem'?'ruen':answer.mode;
  const result=answer.result;
  p.total++;p[result]++;p.lastAt=answer.at;p.firstAt ||= answer.at;
  const m=p.modes[mode] ||= {total:0,correct:0,hard:0,wrong:0,typo:0};
  m.total++;m[result]++;
  const strong = result==='correct' && mode!=='choice';
  if(strong && !p.successDays.includes(answer.day||dayKey(answer.at))) p.successDays.push(answer.day||dayKey(answer.at));
  p.recent.push({mode,result}); if(p.recent.length>5)p.recent.shift();
  const lastStrong=p.recent.filter(r=>r.mode!=='choice').slice(-2);
  const enough=p.successDays.length>=3&&(p.modes.enru?.correct||0)>=1&&((p.modes.ruen?.correct||0)+(p.modes.write?.correct||0))>=1;
  const repeatedErrors=p.recent.slice(-3).filter(r=>r.result!=='correct').length>=2;
  const lastFailure=p.recent.findLastIndex(r=>r.result!=='correct');
  const recovered=p.recent.slice(lastFailure+1).filter(r=>r.result==='correct'&&r.mode!=='choice').length>=2;
  if ((p.wasMastered&&repeatedErrors) || result==='wrong'||result==='typo'||(result==='hard'&&!recovered) || (p.status==='review'&&!recovered)) p.status='review';
  else if(enough&&lastStrong.length===2&&lastStrong.every(r=>r.result==='correct')) {p.status='mastered';p.wasMastered=true}
  else p.status='learning';
  return p;
}
export function problemScore(p) {
  if(!p?.total) return -1;
  return (p.wrong+p.typo+p.hard)/p.total*60 + (p.status==='review'?40:0) + p.recent.slice(-3).filter(r=>r.result!=='correct').length*8 - p.correct*.2;
}
export const isProblem=p=>Boolean(p?.total&&(p.status==='review'||p.recent.slice(-3).some(r=>r.result!=='correct')||(p.wrong+p.hard+p.typo)/p.total>=.35));
export function rebuildProgress(answers) {
  const progress={};for(const a of answers)progress[a.wordId]=updateProgress(progress[a.wordId],a);return progress;
}
