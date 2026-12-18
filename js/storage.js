import {CATEGORIES,normalizeWord,norm,uid} from './vocabulary.js?v=6';
import {rebuildProgress,dayKey,MODES} from './progress.js';
export const VERSION=1;
export const SEED_EDITION=5;
export const STORAGE_KEY='my-english:state';
export const defaultSettings=()=>({theme:'light',dailyGoal:10,defaultCount:20,showIPA:true,showPronunciation:true,showExamples:true,autoSpeech:false,speechRate:1,voice:'',targetDate:'2027-03-16',targetWords:500});
const int=(v,f,min,max)=>Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):f;
export function normalizeSettings(raw={}){
  const d=defaultSettings();
  return {theme:raw.theme==='dark'?'dark':'light',dailyGoal:int(raw.dailyGoal,10,1,1000),defaultCount:int(raw.defaultCount,20,1,10000),showIPA:raw.showIPA!==false,showPronunciation:raw.showPronunciation!==false,showExamples:raw.showExamples!==false,autoSpeech:raw.autoSpeech===true,speechRate:raw.speechRate===0.7?0.7:1,voice:typeof raw.voice==='string'?raw.voice:'',targetDate:typeof raw.targetDate==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(raw.targetDate)&&!Number.isNaN(Date.parse(raw.targetDate))?raw.targetDate:d.targetDate,targetWords:int(raw.targetWords,500,1,100000)};
}
export const emptyState=()=>({version:VERSION,seedEdition:SEED_EDITION,words:[],categories:[...CATEGORIES],settings:defaultSettings(),answers:[],progress:{},sessions:[]});
function migrate(raw){
  if(!raw||typeof raw!=='object')throw Error('Некорректная структура данных.');
  const version=raw.version??0;
  if(version>VERSION||version<0)throw Error('Версия резервной копии не поддерживается.');
  return {...raw,version:VERSION};
}
export function validateBackup(raw){
  raw=migrate(raw);
  if(!Array.isArray(raw.words)||!Array.isArray(raw.categories)||!Array.isArray(raw.answers)||!Array.isArray(raw.sessions)||!raw.settings||typeof raw.settings!=='object')throw Error('Это не полная резервная копия My English.');
  const words=raw.words.map(w=>{
    if(!w||typeof w.id!=='string'||typeof w.english!=='string'||typeof w.russian!=='string')throw Error('В резервной копии повреждена словарная запись.');
    const normalized=normalizeWord(w);if(normalized.id!==w.id)throw Error('Некорректный ID слова.');return normalized;
  });
  if(new Set(words.map(w=>w.id)).size!==words.length)throw Error('В резервной копии обнаружены повторяющиеся ID.');
  const answers=raw.answers.map(a=>{
    if(!a||typeof a.wordId!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(a.wordId)||Object.hasOwn(Object.prototype,a.wordId)||!Object.hasOwn(MODES,a.mode)||!['correct','hard','wrong','typo'].includes(a.result)||!a.at||Number.isNaN(Date.parse(a.at)))throw Error('В резервной копии повреждена история ответов.');
    return {wordId:a.wordId,mode:a.mode,sessionMode:Object.hasOwn(MODES,a.sessionMode)?a.sessionMode:a.mode,result:a.result,at:a.at,day:/^\d{4}-\d{2}-\d{2}$/.test(a.day)?a.day:dayKey(a.at),sessionId:String(a.sessionId||'')};
  });
  const sessions=raw.sessions.map(s=>{
    if(!s||typeof s.id!=='string'||!s.startedAt||Number.isNaN(Date.parse(s.startedAt))||!Object.hasOwn(MODES,s.mode))throw Error('В резервной копии повреждена история занятий.');
    const stats=answers.filter(a=>a.sessionId===s.id);
    return {id:s.id,mode:s.mode,startedAt:s.startedAt,endedAt:s.endedAt||s.startedAt,planned:int(s.planned,stats.length,0,1000000),answered:stats.length,correct:stats.filter(a=>a.result==='correct').length,hard:stats.filter(a=>a.result==='hard').length,wrong:stats.filter(a=>a.result==='wrong'||a.result==='typo').length,duration:Number.isFinite(s.duration)&&s.duration>=0?s.duration:0,finished:s.finished===true};
  });
  return {version:VERSION,seedEdition:int(raw.seedEdition,1,1,SEED_EDITION),words,categories:[...new Set([...raw.categories.filter(c=>typeof c==='string'&&c.trim()).map(c=>c.trim()),...words.map(w=>w.category)])],settings:normalizeSettings(raw.settings),answers,progress:rebuildProgress(answers),sessions};
}
// English homographs can have distinct lexical entries, notably modal may vs month May.
const seedKey=word=>{
  const english=norm(word.english);
  if(english==='may')return english+(word.category==='Месяцы'||norm(word.russian).split(/[;,]/).some(v=>v.trim()==='май')?'|month':'|modal');
  return english;
};
export function mergeStarterEdition(state,rawSeed){
  if(state.seedEdition>=SEED_EDITION)return;
  if(!Array.isArray(rawSeed)||!rawSeed.some(w=>w.introducedIn===SEED_EDITION))throw Error('Новая версия словаря ещё не загружена');
  const catalog=new Map(rawSeed.map(w=>[seedKey(w),w]));
  const usedIds=new Set(state.words.map(w=>w.id));
  const present=new Set(state.words.map(seedKey));
  // Only backfill missing pronunciation; existing text, IDs and history stay unchanged.
  for(const w of state.words){
    const starter=catalog.get(seedKey(w));
    if(starter&&(!w.ipa||w.ipa===starter.ipa)){
      if(!w.pronunciationRu)w.pronunciationRu=String(starter.pronunciationRu||'');
      if(!w.pronunciationNote)w.pronunciationNote=String(starter.pronunciationNote||'');
    }
  }
  for(const starter of rawSeed){
    if(!(starter.introducedIn>state.seedEdition&&starter.introducedIn<=SEED_EDITION)||present.has(seedKey(starter)))continue;
    // Import every missed edition, never resurrect cards deleted from an already installed edition.
    const w=normalizeWord({...starter,id:usedIds.has(starter.id)?uid():starter.id});
    state.words.push(w);usedIds.add(w.id);present.add(seedKey(w));
  }
  state.categories=[...new Set([...state.categories,...state.words.map(w=>w.category)])];
  state.seedEdition=SEED_EDITION;
}
// One atomic snapshot prevents separate collections from falling out of sync.
// A future adapter can expose exactly the same read/write interface.
export class LocalAdapter{
  constructor(storage=globalThis.localStorage){this.storage=storage}
  read(){const raw=this.storage.getItem(STORAGE_KEY);return raw===null?null:JSON.parse(raw)}
  write(state){this.storage.setItem(STORAGE_KEY,JSON.stringify(state))}
  raw(){return this.storage.getItem(STORAGE_KEY)}
}
export class Store{
  constructor(adapter,onError=()=>{}){this.adapter=adapter;this.onError=onError;this.state=emptyState();this.canSave=true}
  async init(seedLoader){
    let saved;
    try{saved=this.adapter.read();if(saved!==null)this.state=validateBackup(saved)}
    catch(e){this.canSave=false;this.onError('Сохранённые данные не удалось прочитать. Они не перезаписаны. Экспортируйте исходную копию в настройках или восстановите резервную копию. '+e.message);return this.state}
    if(saved!==null){
      if(this.state.seedEdition<SEED_EDITION){
        try{
          // Respect an intentionally emptied legacy dictionary.
          if(this.state.words.length)mergeStarterEdition(this.state,await seedLoader());
          else this.state.seedEdition=SEED_EDITION;
          this.save();
        }catch(e){this.onError('Обновление словаря пока недоступно. Ваши слова и прогресс сохранены; обновите страницу позже. '+e.message)}
      }
      return this.state;
    }
    try{
      this.state.words=(await seedLoader()).map(w=>normalizeWord(w));
      this.state.categories=[...new Set([...this.state.categories,...this.state.words.map(w=>w.category)])];
      this.save();
    }catch(e){this.onError('Стартовый словарь не загружен. Перезагрузите страницу или импортируйте словарь. '+e.message)}
    return this.state;
  }
  save(){
    if(!this.canSave){this.onError('Автосохранение отключено во избежание потери повреждённых данных.');return false}
    try{this.adapter.write(this.state);return true}catch(e){this.onError('Не удалось сохранить изменения в браузере. Экспортируйте резервную копию перед закрытием страницы. '+e.message);return false}
  }
  replace(raw){const next=validateBackup(raw);this.adapter.write(next);this.state=next;this.canSave=true;return next}
  raw(){try{return this.adapter.raw()}catch{return null}}
  clear(){return this.replace({...emptyState(),settings:this.state.settings})}
  resetStats(){this.state.answers=[];this.state.progress={};this.state.sessions=[];return this.save()}
}
