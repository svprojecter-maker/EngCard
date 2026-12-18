import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {normalizeWord,searchVocabulary,duplicateKey,CATEGORIES} from '../js/vocabulary.js';
import {checkWritten,selectWords,createCards,makeChoices} from '../js/training.js';
import {updateProgress,statusOf,dayKey,isProblem} from '../js/progress.js';
import {Store,LocalAdapter,emptyState,validateBackup,STORAGE_KEY} from '../js/storage.js';
import {parseImport,previewImport,applyImport,toCSV,parseDelimited} from '../js/import-export.js';
import {metrics,dailySeries,byCategory,byMode} from '../js/statistics.js';
const seed=JSON.parse(readFileSync(new URL('../data/vocabulary.json',import.meta.url),'utf8'));
const words=seed.map(w=>normalizeWord(w));
const memory=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}};
const answer=(mode,result,day,wordId=words[0].id)=>({mode,result,day,at:day+'T10:00:00',wordId,sessionMode:mode,sessionId:'test'});
test('916 distinct complete starter records in 29 categories',()=>{
  assert.equal(seed.length,916);assert.equal(new Set(words.map(duplicateKey)).size,916);assert.equal(new Set(words.map(w=>w.id)).size,916);
  assert.deepEqual([...new Set(words.map(w=>w.category))].sort(),[...CATEGORIES].sort());
  for(const w of words)for(const k of ['english','russian','ipa','pronunciationRu','pos','category','level','example','exampleRu'])assert.ok(w[k]);
});
test('normalization, variants, spacing and typo are distinct',()=>{
  const w=normalizeWord({english:'hand luggage',russian:'ручная кладь',alternatives:'carry-on baggage; cabin bag'});
  assert.equal(checkWritten('  HAND    LUGGAGE ',w),'correct');assert.equal(checkWritten('cabin bag',w),'correct');
  assert.equal(checkWritten('hand lugage',w),'typo');assert.equal(checkWritten('hand lugggae',w),'typo');assert.equal(checkWritten('passport',w),'wrong');
  assert.throws(()=>normalizeWord({english:'   ',russian:'тест'}));assert.notEqual(normalizeWord({english:'test',russian:'тест',id:'__proto__'}).id,'__proto__');
});
test('all modes construct playable cards and problem mode prioritizes failures',()=>{
  const p={[words[0].id]:updateProgress(null,answer('write','typo','2027-01-01'))};
  for(const mode of ['enru','ruen','write','choice','problem']){
    const picked=selectWords(words,p,{mode,count:10,shuffle:true});
    const cards=createCards(picked,words,mode);assert.ok(cards.length);assert.equal(cards[0].mode,mode);
    if(mode==='choice')for(const c of cards){assert.equal(c.options.length,4);assert.equal(new Set(c.options).size,4);assert.ok(c.options.includes(c.word[c.direction==='enru'?'russian':'english']))}
    if(mode==='problem')assert.equal(cards[0].word.id,words[0].id);
  }
  assert.deepEqual(createCards(words.slice(0,1),words.slice(0,1),'choice'),[]);
  assert.deepEqual(selectWords([],{}, {mode:'enru',count:10}),[]);
});
test('choice excludes lexical ambiguities',()=>{
  const w=normalizeWord({english:'book',russian:'бронировать',alternatives:'reserve'});
  const pool=[w,normalizeWord({english:'reserve',russian:'бронировать; резервировать'}),...words.slice(10,30)];
  const choices=makeChoices(w,pool,'ruen');assert.equal(choices.length,4);assert.ok(!choices.includes('reserve'));assert.ok(choices.includes('book'));
});
test('mastery requires three different days and both active directions; failures trigger review',()=>{
  let p=null;
  for(let i=1;i<=4;i++)p=updateProgress(p,answer('choice','correct','2027-01-0'+i));
  assert.equal(statusOf(p),'learning');
  p=updateProgress(p,answer('enru','correct','2027-01-01'));
  p=updateProgress(p,answer('ruen','correct','2027-01-02'));
  assert.notEqual(statusOf(p),'mastered');
  p=updateProgress(p,answer('write','correct','2027-01-03'));assert.equal(statusOf(p),'mastered');
  p=updateProgress(p,answer('ruen','wrong','2027-01-04'));assert.equal(statusOf(p),'review');assert.ok(isProblem(p));
  p=updateProgress(p,answer('enru','correct','2027-01-05'));assert.equal(statusOf(p),'review');
  p=updateProgress(p,answer('ruen','correct','2027-01-06'));assert.equal(statusOf(p),'mastered');
});
test('reload preserves edits, learned progress and an intentionally empty dictionary',async()=>{
  const mem=memory(),adapter=new LocalAdapter(mem);let store=new Store(adapter);await store.init(async()=>seed);
  store.state.words[0].english='edited';store.state.answers.push(answer('write','wrong','2027-01-01'));store.state.progress[words[0].id]=updateProgress(null,store.state.answers[0]);store.save();
  store=new Store(adapter);await store.init(async()=>{throw Error('should not seed')});
  assert.equal(store.state.words[0].english,'edited');assert.equal(store.state.progress[words[0].id].wrong,1);
  store.state.words=[];store.save();store=new Store(adapter);await store.init(async()=>seed);assert.equal(store.state.words.length,0);
});
test('corrupt storage remains untouched and quota errors are reported',async()=>{
  const mem=memory(),messages=[];mem.setItem(STORAGE_KEY,'oops');const s=new Store(new LocalAdapter(mem),x=>messages.push(x));
  await s.init(async()=>seed);assert.equal(s.canSave,false);assert.equal(s.save(),false);assert.equal(mem.getItem(STORAGE_KEY),'oops');assert.ok(messages.length);
  const failing=new Store(new LocalAdapter({getItem:()=>null,setItem(){throw Error('quota')}}),x=>messages.push(x));await failing.init(async()=>seed);assert.equal(failing.state.words.length,916);assert.match(messages.at(-1),/сохранить/);
});
test('backup restore validates, preserves settings and reconstructs answer progress',()=>{
  const s=emptyState();s.words=words.slice(0,2);s.settings.theme='dark';s.answers=[answer('enru','correct','2027-01-01')];s.sessions=[{id:'test',mode:'enru',startedAt:'2027-01-01T10:00:00',duration:1000,finished:true}];
  const restore=validateBackup(JSON.parse(JSON.stringify(s)));assert.equal(restore.settings.theme,'dark');assert.equal(restore.sessions[0].correct,1);assert.equal(restore.progress[words[0].id].correct,1);
  assert.throws(()=>validateBackup({words:[]}));assert.throws(()=>validateBackup({...s,version:9}));assert.throws(()=>validateBackup({...s,words:[s.words[0],s.words[0]]}));
});
test('CSV quoting, TSV with no header, JSON and import skip/update',()=>{
  const w=normalizeWord({english:'a "test", yes',russian:'тест; да',example:'one\ntwo',alternatives:['test a','yes']});
  const parsed=parseImport(toCSV([w]));let entries=previewImport(parsed,parsed.mapping,[]);assert.equal(entries[0].word.example,'one\ntwo');assert.equal(entries[0].word.english,w.english);
  const tab=parseImport('hello\tпривет\nwater\tвода');assert.equal(tab.rows.length,2);assert.equal(tab.mapping.english,0);
  assert.equal(parseDelimited('a,"b,c"\n1,2',',')[0][1],'b,c');
  const json=parseImport(JSON.stringify([{english:w.english,russian:w.russian,note:'new'}]));assert.equal(previewImport(json,json.mapping,[w])[0].action,'skip');
  entries=previewImport(json,json.mapping,[w],'update');assert.equal(entries[0].word.id,w.id);assert.equal(entries[0].word.note,'new');
  const s=emptyState();s.words=[w];applyImport(entries,s);assert.equal(s.words.length,1);assert.equal(s.words[0].note,'new');
  assert.equal(previewImport(parseImport('english,russian\nhi,\n'),{english:0,russian:1},[])[0].action,'invalid');
});
test('search/filter/sort and statistics are computed from actual results',()=>{
  const s=emptyState();s.words=words;s.answers=[answer('enru','correct','2027-01-01'),answer('write','wrong','2027-01-01',words[1].id)];s.progress={[words[0].id]:updateProgress(null,s.answers[0]),[words[1].id]:updateProgress(null,s.answers[1])};
  const m=metrics(s,new Date('2027-01-01T12:00:00'));assert.equal(m.accuracy,50);assert.equal(m.todayStudied,2);assert.equal(m.todayNew,2);assert.equal(m.counts.new,914);
  assert.equal(dailySeries(s.answers,14,new Date('2027-01-01T12:00:00')).at(-1).count,2);assert.equal(byCategory(s).reduce((n,x)=>n+x.total,0),916);assert.equal(byMode(s.answers).find(x=>x.mode==='write').percent,0);
  const filtered=searchVocabulary(words,{q:'паспорт',category:'Аэропорт',sort:'alphabet'},s.progress,statusOf);assert.ok(filtered.some(w=>w.english==='passport'));assert.ok(filtered.some(w=>w.english==='immigration'));
});

test('the calendar, numbers and all modal constructions are present',()=>{
  assert.deepEqual(words.filter(w=>w.category==='Числительные').map(w=>w.english),['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty','hundred','second','third']);
  assert.equal(words.filter(w=>w.category==='Дни недели').length,7);
  assert.equal(words.filter(w=>w.category==='Месяцы').length,12);
  assert.equal(words.filter(w=>w.category==='Модальные глаголы и конструкции').length,14);
  assert.equal(words.filter(w=>w.english.toLowerCase()==='may').length,2);
});
test('old dictionary is upgraded once, preserving answers, custom words, edited words and deletions',async()=>{
  const mem=memory(), adapter=new LocalAdapter(mem), original=emptyState();
  delete original.seedEdition;
  original.words=seed.filter(w=>w.introducedIn===1&&w.english!=='be').map(({pronunciationRu,pronunciationNote,...w})=>normalizeWord(w));
  const have=original.words.find(w=>w.english==='have');have.note='Моя запись';
  original.answers=[answer('write','wrong','2027-01-01',have.id)];
  const custom=normalizeWord({english:'one',russian:'один; единица',note:'Моя карточка'});
  original.words.push(custom);adapter.write(original);
  let s=new Store(adapter);await s.init(async()=>seed);
  assert.equal(s.state.seedEdition,5);
  assert.ok(!s.state.words.some(w=>w.english==='be'));
  assert.equal(s.state.words.find(w=>w.id===have.id).note,'Моя запись');
  assert.ok(s.state.words.find(w=>w.id===have.id).pronunciationRu);
  assert.equal(s.state.answers.length,1);assert.equal(s.state.progress[have.id].wrong,1);
  assert.equal(s.state.words.filter(w=>w.english==='one').length,1);
  assert.ok(s.state.words.some(w=>w.id===custom.id));
  assert.equal(s.state.words.filter(w=>w.english.toLowerCase()==='may').length,2);
  assert.ok(s.state.words.some(w=>w.english==='twenty'));
  s.state.words=s.state.words.filter(w=>w.english!=='twenty');s.save();
  s=new Store(adapter);await s.init(async()=>{throw Error('already upgraded')});
  assert.ok(!s.state.words.some(w=>w.english==='twenty'));
});
test('a legacy intentionally empty dictionary is not repopulated',async()=>{
  const mem=memory(),adapter=new LocalAdapter(mem),legacy=emptyState();
  delete legacy.seedEdition;adapter.write(legacy);
  const s=new Store(adapter);await s.init(async()=>seed);
  assert.equal(s.state.words.length,0);assert.equal(s.state.seedEdition,5);
});
test('Cyrillic pronunciation survives CSV import and backup',()=>{
  const w=normalizeWord({english:'water',russian:'вода',ipa:'/ˈwɔːtə/',pronunciationRu:'уо́тэ',pronunciationNote:'Начальный /w/ не «в».'});
  const parsed=parseImport(toCSV([w]));const entry=previewImport(parsed,parsed.mapping,[])[0];
  assert.equal(entry.word.pronunciationRu,w.pronunciationRu);assert.equal(entry.word.pronunciationNote,w.pronunciationNote);
  const state=emptyState();state.words=[w];assert.equal(validateBackup(state).words[0].pronunciationRu,w.pronunciationRu);
  const fromLibrary=parseImport(JSON.stringify([{english:'two',translation:'два',pronunciationRu:'ту',exampleEn:'Two tickets, please.',exampleRu:'Два билета, пожалуйста.'}]));
  assert.equal(previewImport(fromLibrary,fromLibrary.mapping,[])[0].word.pronunciationRu,'ту');
});

test('editions 3, 4 and 5 add only missing cards to edition 2, ignoring manually imported equivalents',async()=>{
  const adapter=new LocalAdapter(memory()),legacy=emptyState();legacy.seedEdition=2;
  legacy.words=seed.filter(w=>w.introducedIn<=2&&w.english!=='twenty').map(w=>normalizeWord(w));
  const original=legacy.words.find(w=>w.english==='have');original.note='Моя правка';
  const manual=normalizeWord({english:'I',russian:'я',note:'Мой импорт'});
  legacy.words.push(manual);legacy.answers=[answer('write','wrong','2027-01-01',manual.id)];adapter.write(legacy);
  let s=new Store(adapter);await s.init(async()=>seed);
  assert.equal(s.state.seedEdition,5);
  assert.equal(s.state.words.length,915);
  assert.equal(s.state.words.filter(w=>w.english==='I').length,1);
  assert.equal(s.state.words.find(w=>w.english==='I').id,manual.id);
  assert.equal(s.state.words.find(w=>w.id===manual.id).note,'Мой импорт');
  assert.equal(s.state.progress[manual.id].wrong,1);
  assert.equal(s.state.words.find(w=>w.id===original.id).note,'Моя правка');
  assert.ok(!s.state.words.some(w=>w.english==='twenty'));
  assert.ok(s.state.words.some(w=>w.english==='myself'));
  assert.ok(s.state.categories.includes('Частотные фразы'));
  s=new Store(adapter);await s.init(async()=>{throw Error('already upgraded')});
  assert.equal(s.state.words.length,915);
});
test('a stale cached seed is rejected, then retried without losing the previous vocabulary',async()=>{
  const adapter=new LocalAdapter(memory()),legacy=emptyState();legacy.seedEdition=2;
  legacy.words=seed.filter(w=>w.introducedIn<=2).map(w=>normalizeWord(w));adapter.write(legacy);
  let s=new Store(adapter);await s.init(async()=>seed.filter(w=>w.introducedIn<=2));
  assert.equal(s.state.seedEdition,2);assert.equal(s.state.words.length,249);
  s=new Store(adapter);await s.init(async()=>seed);
  assert.equal(s.state.words.length,916);assert.equal(s.state.seedEdition,5);
});
test('edition 3 includes the 239 new cards in the requested blocks',()=>{
  const added=seed.filter(w=>w.introducedIn===3);
  assert.equal(added.length,239);
  assert.deepEqual(Object.fromEntries([...new Set(added.map(w=>w.category))].map(c=>[c,added.filter(w=>w.category===c).length])),{
    'Местоимения и определители':55,'Основные глаголы':70,'Вопросительные слова':15,'Частотные наречия':54,'Частотные фразы':45
  });
  assert.equal(new Set(added.map(w=>w.english.toLowerCase())).size,239);
});

test('edition 4 contains 230 everyday cards; upgrades through edition 5 retain earlier cards',async()=>{
  const prior=seed.filter(w=>w.introducedIn<=3);
  const added=seed.filter(w=>w.introducedIn===4);
  assert.equal(prior.length,488);assert.equal(added.length,230);
  assert.equal(new Set(added.map(w=>w.english.toLowerCase())).size,230);
  assert(added.every(w=>!prior.some(x=>x.english.toLowerCase()===w.english.toLowerCase())));
  const counts=Object.fromEntries([...new Set(added.map(w=>w.category))].map(c=>[c,added.filter(w=>w.category===c).length]));
  assert.deepEqual(counts,{'Еда и напитки':35,'Ресторан и бар':15,'Бытовые предметы':30,'Базовые прилагательные':35,'Предлоги и союзы':25,'Время и направления':25,'Люди и семья':9,'Одежда и личные вещи':11,'Здоровье и безопасность':20,'Аэропорт':4,'Перелёт и багаж':8,'Пляж и развлечения':13});
  for (const word of ['wife','good','bread','because','toilet paper','baggage allowance','lifeguard','mosquito bite','sugar','behind']) assert(added.some(w=>w.english===word));
  const adapter=new LocalAdapter(memory()),legacy=emptyState();legacy.seedEdition=3;
  legacy.words=prior.filter(w=>w.english!=='myself').map(w=>normalizeWord(w));
  const manual=normalizeWord({english:'bread',russian:'хлеб',note:'Моя карточка'});
  legacy.words.push(manual);
  legacy.answers=[answer('write','wrong','2027-01-01',manual.id)];adapter.write(legacy);
  let s=new Store(adapter);await s.init(async()=>seed);
  assert.equal(s.state.seedEdition,5);assert.equal(s.state.words.length,915);
  assert.equal(s.state.words.filter(w=>w.english==='bread').length,1);
  assert.equal(s.state.words.find(w=>w.english==='bread').id,manual.id);
  assert.equal(s.state.progress[manual.id].wrong,1);
  assert(!s.state.words.some(w=>w.english==='myself'));
  assert(s.state.categories.includes('Еда и напитки'));
  s=new Store(adapter);await s.init(async()=>{throw Error('already upgraded')});assert.equal(s.state.words.length,915);
});

test('edition 5 adds the 197 selected words and a without losing prior learner data',async()=>{
  const prior=seed.filter(w=>w.introducedIn<=4);
  const added=seed.filter(w=>w.introducedIn===5);
  assert.equal(prior.length,718);assert.equal(added.length,198);
  assert.equal(new Set(added.map(w=>w.english.toLowerCase())).size,198);
  assert(added.every(w=>!prior.some(p=>p.english.toLowerCase()===w.english.toLowerCase())));
  assert.deepEqual(added.filter(w=>w.category==='Артикли').map(w=>w.english),['a','an','the']);
  assert.equal(added.filter(w=>w.category==='Цвета').length,8);
  for(const key of ['accept','sign','about','food','okay','hospital','share','hundred'])assert(added.some(w=>w.english===key));
  const adapter=new LocalAdapter(memory()),legacy=emptyState();legacy.seedEdition=4;
  legacy.words=prior.filter(w=>w.english!=='bread').map(w=>normalizeWord(w));
  const manual=normalizeWord({english:'okay',russian:'хорошо',note:'Моя карточка'});
  legacy.words.push(manual);legacy.answers=[answer('write','wrong','2027-01-01',manual.id)];adapter.write(legacy);
  let s=new Store(adapter);await s.init(async()=>seed);
  assert.equal(s.state.seedEdition,5);assert.equal(s.state.words.length,915);
  assert.equal(s.state.words.filter(w=>w.english==='okay').length,1);
  assert.equal(s.state.words.find(w=>w.english==='okay').id,manual.id);
  assert.equal(s.state.progress[manual.id].wrong,1);
  assert(!s.state.words.some(w=>w.english==='bread'));
  assert(s.state.categories.includes('Артикли'));
  s=new Store(adapter);await s.init(async()=>{throw Error('already upgraded')});assert.equal(s.state.words.length,915);
});
