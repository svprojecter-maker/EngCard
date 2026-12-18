import {Store,LocalAdapter,defaultSettings,normalizeSettings} from './storage.js?v=3';
import {LEVELS,POS,FIELDS,LABELS,normalizeWord,duplicateKey,searchVocabulary,uid} from './vocabulary.js?v=3';
import {MODES,STATUSES,statusOf,updateProgress,dayKey,accuracy,isProblem} from './progress.js';
import {checkWritten,selectWords,createCards} from './training.js';
import {metrics,dailySeries,byCategory,byMode,hardest,formatDuration} from './statistics.js';
import {speak,speechAvailable,englishVoices} from './speech.js';
import {parseImport,previewImport,applyImport,toCSV,download} from './import-export.js?v=3';
import {grammarView} from './grammar.js?v=4';

const $=(s,root=document)=>root.querySelector(s);
const $$=(s,root=document)=>[...root.querySelectorAll(s)];
const main=$('#main'),dialog=$('#dialog');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const idAttr=v=>esc(v);
const selected=(a,b)=>a===b?' selected':'';
const checked=v=>v?' checked':'';
const pct=(n,d)=>Math.min(100,Math.max(0,d?n/d*100:0));
const meter=(n,d)=>`<div class="meter" role="progressbar" aria-valuenow="${Math.round(pct(n,d))}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct(n,d)}%"></span></div>`;
const dateFmt=d=>new Date(d).toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric'});
const statusBadge=p=>`<span class="badge ${statusOf(p)}">${STATUSES[statusOf(p)]}</span>`;
const option=(v,label,current)=>`<option value="${esc(v)}"${selected(v,current)}>${esc(label)}</option>`;
const options=(list,current,placeholder)=> (placeholder!==undefined?option('',placeholder,current):'')+list.map(x=>option(x,x,current)).join('');
const empty=(title,description,button='')=>`<div class="empty"><strong>${esc(title)}</strong><p>${esc(description)}</p>${button}</div>`;
const btn=(action,label,kind='',extra='')=>`<button type="button" class="btn ${kind}" data-action="${action}" ${extra}>${label}</button>`;
const speakBtn=(text,label='Озвучить')=>`<button type="button" class="btn small" data-action="speak" data-text="${esc(text)}" title="${esc(label)}" aria-label="${esc(label)}">♪ ${esc(label)}</button>`;
const titles={home:'Главная',training:'Тренировка',dictionary:'Словарь',grammar:'Грамматика',stats:'Статистика',settings:'Настройки'};
const modeInfo={enru:'Вспомните перевод и оцените себя.',ruen:'Вспомните английское слово.',write:'Введите слово и проверьте написание.',choice:'Выберите один из четырёх вариантов.',problem:'Повторите слова, которые даются сложнее.'};
let toastTimer;
function toast(message){const el=$('#toast');el.textContent=message;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,4500)}
function notice(message){const el=$('#notice');el.textContent=message;el.hidden=false}
let adapter;
try{adapter=new LocalAdapter()}catch(e){adapter={read(){throw e},write(){throw e},raw(){return null}}}
const store=new Store(adapter,notice);
const state=()=>store.state;
const save=()=>store.save();
let page='home',session=null,result=null,selectedIds=new Set(),importData=null;
let filters={q:'',category:'',pos:'',level:'',status:'',sort:'alphabet',favorite:false};
let config={mode:'enru',count:20,categories:[],level:'',status:'all',shuffle:true};
let settingsWasRendered=false;
function applyTheme(){
  document.documentElement.dataset.theme=state().settings.theme;
  $('meta[name="theme-color"]').content=state().settings.theme==='dark'?'#121a1a':'#f5f7f8';
  $('#theme-toggle').textContent=state().settings.theme==='dark'?'☀':'☾';
}
function toggleTheme(){state().settings.theme=state().settings.theme==='dark'?'light':'dark';save();applyTheme();if(page==='stats')drawLine();if(page==='settings')render()}
function sideGoal(){const m=metrics(state());$('#side-goal').textContent=m.counts.mastered+' / '+state().settings.targetWords+' слов';$('#side-meter').style.width=pct(m.counts.mastered,state().settings.targetWords)+'%'}
function navigate(next,opts={}){
  if(!titles[next])next='home';
  if(session&&next!==page&&!opts.force){
    confirmAction('Завершить тренировку?', 'Все уже отмеченные ответы будут сохранены.',()=>{finishSession(false,false);navigate(next,{force:true})},'Завершить');return;
  }
  if(next==='training'&&opts.reset){result=null;session=null}
  page=next;
  if(location.hash!=='#'+next)history.replaceState(null,'','#'+next);
  $$('.nav-item').forEach(b=>{const on=b.dataset.nav===page;b.classList.toggle('active',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  $('#breadcrumb').textContent=titles[page];
  render();window.scrollTo(0,0);
}
function render(){
  sideGoal();
  if(page==='home')main.innerHTML=homeView();
  if(page==='dictionary'){main.innerHTML=dictionaryView();renderDictionaryList()}
  if(page==='training'){main.innerHTML=session?sessionView():result?resultView():trainingView();if(!session&&!result)syncConfig()}
  if(page==='grammar')main.innerHTML=pageHead('Грамматика','Времена английского языка и числительные')+grammarView();
  if(page==='stats'){main.innerHTML=statsView();requestAnimationFrame(drawLine)}
  if(page==='settings'){main.innerHTML=settingsView();settingsWasRendered=true}
}
function metric(label,value,note='',accent=false){return `<div class="card metric"><div class="metric-label">${esc(label)}</div><strong class="metric-value ${accent?'accent':''}">${esc(value)}</strong>${note?'<div class="metric-note">'+esc(note)+'</div>':''}</div>`}
function pageHead(title,subtitle='',actions=''){return `<div class="page-head"><div><h1>${esc(title)}</h1>${subtitle?'<p>'+esc(subtitle)+'</p>':''}</div>${actions?'<div class="actions">'+actions+'</div>':''}</div>`}
function daysUntil(date){const today=dayKey();return Math.ceil((Date.parse(date)-Date.parse(today))/86400000)}
function homeView(){
  const s=state(),m=metrics(s),days=daysUntil(s.settings.targetDate);
  const greeting=`До цели ${days>0?days+' дн.':days===0?'остался сегодняшний день':'срок истёк'} · ${dateFmt(s.settings.targetDate+'T12:00:00')}`;
  return pageHead('Главная','Ваш личный тренажёр английского')+
    `<div class="hero"><section class="card hero-main"><div><div class="hero-date">${esc(greeting)}</div><h2>Небольшой шаг каждый день</h2><p>Вспоминайте слова, проверяйте себя и возвращайтесь к сложным карточкам.</p></div>${btn('home-start','Начать тренировку →','large')}</section>
    <section class="card hero-goal"><div class="section-head"><h2>Ежедневная цель</h2><span class="badge">${esc(dayKey().slice(8)+'.'+dayKey().slice(5,7))}</span></div>
      <div class="goal-number"><strong>${m.todayNew}</strong><span>из ${s.settings.dailyGoal} новых слов</span></div>${meter(m.todayNew,s.settings.dailyGoal)}
      <div class="goal-line"><span>Изучено сегодня</span><strong>${m.todayStudied} слов</strong></div><div class="divider"></div>
      <div class="goal-line"><span>Правильные ответы</span><strong>${m.totalAnswers?m.accuracy+'%':'—'}</strong></div>
      <div class="goal-line"><span>Освоено к цели</span><strong>${m.counts.mastered} / ${s.settings.targetWords}</strong></div>${meter(m.counts.mastered,s.settings.targetWords)}</section></div>
    <div class="grid metric-grid">${metric('В словаре',m.total,'слов всего')}${metric('Новые',m.counts.new,'ещё не изучались')}${metric('Изучаются',m.counts.learning,'в процессе')}${metric('Освоены',m.counts.mastered,'устойчивое знание',true)}${metric('Проблемные',m.problem,'нужно повторить')}</div>
    <div class="grid home-bottom"><section class="card"><div class="section-head"><h2>Быстрые действия</h2></div><div class="quick-actions">
      <button class="quick" data-action="add-word"><span><strong>Добавить слово</strong><small>Пополнить свой словарь</small></span><b>＋</b></button>
      <button class="quick" data-action="new-words"><span><strong>Изучить новые слова</strong><small>${m.counts.new} доступно</small></span><b>→</b></button>
      <button class="quick" data-action="problem-words"><span><strong>Повторить проблемные слова</strong><small>${m.problem} доступно</small></span><b>→</b></button>
    </div></section><section class="card"><div class="section-head"><h2>Недавние слова</h2>${btn('open-dictionary','Все слова','small')}</div>
      ${m.recent.length?m.recent.map(w=>`<div class="word-row"><div><strong>${esc(w.english)}</strong><small>${esc(w.russian)}</small></div>${statusBadge(s.progress[w.id])}</div>`).join(''):empty('Пока нет изученных слов','Начните первую тренировку, чтобы увидеть прогресс.')}
    </section></div>`;
}
function dictionaryView(){
  const s=state();
  return '<div class="dictionary">'+pageHead('Словарь',s.words.length+' слов и выражений',btn('import','Импорт')+btn('export-menu','Экспорт')+btn('add-word','＋ Добавить','primary'))+
    `<div class="card"><div class="filters">
      <label class="field search-field">Поиск<input id="dict-search" data-filter="q" type="search" placeholder="Слово или перевод" value="${esc(filters.q)}"></label>
      <label class="field">Категория<select data-filter="category">${options(s.categories,filters.category,'Все категории')}</select></label>
      <label class="field">Часть речи<select data-filter="pos">${options(POS,filters.pos,'Все части речи')}</select></label>
      <label class="field">Уровень<select data-filter="level">${options(LEVELS,filters.level,'Все уровни')}</select></label>
      <label class="field">Статус<select data-filter="status">${option('','Все статусы',filters.status)+Object.entries(STATUSES).map(([v,l])=>option(v,l,filters.status)).join('')}</select></label>
    </div><div class="toolbar"><div class="actions">
      <label class="checkline"><input type="checkbox" data-filter="favorite"${checked(filters.favorite)}> Избранное</label>
      ${btn('category','＋ Категория','small')}
    </div><div class="actions"><small id="dict-count"></small><select aria-label="Сортировка" data-filter="sort">${option('alphabet','По алфавиту',filters.sort)+option('recent','Сначала новые',filters.sort)+option('errors','По ошибкам',filters.sort)}</select></div></div>
    <div id="selection"></div><div id="dict-list"></div></div></div>`;
}
const filteredWords=()=>searchVocabulary(state().words,filters,state().progress,statusOf);
function wordActions(w){return `<div class="actions"><button class="icon-button favorite ${w.favorite?'on':''}" data-action="favorite" data-id="${idAttr(w.id)}" aria-label="${w.favorite?'Убрать из избранного':'В избранное'}" title="Избранное">${w.favorite?'★':'☆'}</button><button class="icon-button" data-action="speak" data-text="${esc(w.english)}" aria-label="Озвучить" title="Озвучить">♪</button><button class="icon-button" data-action="edit-word" data-id="${idAttr(w.id)}" aria-label="Редактировать" title="Редактировать">✎</button><button class="icon-button" data-action="delete-word" data-id="${idAttr(w.id)}" aria-label="Удалить" title="Удалить">×</button></div>`}
function renderDictionaryList(){
  const list=filteredWords(),s=state(),target=$('#dict-list');if(!target)return;
  $('#dict-count').textContent='Найдено: '+list.length;
  const ids=new Set(s.words.map(w=>w.id));selectedIds=new Set([...selectedIds].filter(id=>ids.has(id)));
  $('#selection').innerHTML=selectedIds.size?`<div class="selection-bar"><strong>Выбрано: ${selectedIds.size}</strong>${btn('bulk-favorite','В избранное','small')+btn('bulk-category','Категория','small')+btn('bulk-delete','Удалить','small danger')+btn('bulk-clear','Снять выбор','small')}</div>`:'';
  if(!list.length){target.innerHTML=empty(s.words.length?'Слова не найдены':'Словарь пуст',s.words.length?'Измените условия поиска.':'Добавьте слово или импортируйте словарь.',s.words.length?btn('clear-filters','Сбросить фильтры','soft'):btn('add-word','Добавить слово','primary'));return}
  const all=list.every(w=>selectedIds.has(w.id));
  const checkbox=w=>`<input type="checkbox" data-select-word="${idAttr(w.id)}" aria-label="Выбрать ${esc(w.english)}"${checked(selectedIds.has(w.id))}>`;
  target.innerHTML=`<div class="table-wrap dict-table"><table><thead><tr><th><input type="checkbox" data-select-all aria-label="Выбрать все видимые слова"${checked(all)}></th><th>Английский</th><th>Перевод</th><th>Категория</th><th>Уровень</th><th>Статус</th><th>Действия</th></tr></thead><tbody>${list.map(w=>`<tr><td>${checkbox(w)}</td><td><strong>${esc(w.english)}</strong>${w.ipa?'<small>'+esc(w.ipa)+'</small>':''}${s.settings.showPronunciation&&w.pronunciationRu?'<small>'+esc(w.pronunciationRu)+'</small>':''}</td><td>${esc(w.russian)}</td><td>${esc(w.category)}<small>${esc(w.pos)}</small></td><td>${esc(w.level)}</td><td>${statusBadge(s.progress[w.id])}</td><td>${wordActions(w)}</td></tr>`).join('')}</tbody></table></div>
  <div class="dict-mobile"><label class="checkline"><input type="checkbox" data-select-all${checked(all)}>Выбрать видимые</label>${list.map(w=>`<div class="word-row">${checkbox(w)}<div class="word-main"><strong>${esc(w.english)}</strong><small>${esc(w.ipa)}</small>${s.settings.showPronunciation&&w.pronunciationRu?'<small>'+esc(w.pronunciationRu)+'</small>':''}<div>${esc(w.russian)}</div><div class="word-meta">${statusBadge(s.progress[w.id])}<span class="badge">${esc(w.level)}</span></div>${wordActions(w)}</div></div>`).join('')}</div>`;
}
function openDialog(title,body){
  if(dialog.open)dialog.close();
  dialog.innerHTML=`<div class="dialog-title"><h2 id="dialog-title">${esc(title)}</h2><button class="icon-button" type="button" data-action="close-dialog" aria-label="Закрыть">×</button></div>${body}`;
  dialog.showModal();
}
function closeDialog(){if(dialog.open)dialog.close()}
function confirmAction(title,message,action,confirmLabel='Подтвердить'){
  openDialog(title,`<p>${esc(message)}</p><div class="dialog-footer">${btn('close-dialog','Отмена')}<button id="confirm-now" class="btn danger" type="button">${esc(confirmLabel)}</button></div>`);
  $('#confirm-now',dialog).onclick=()=>{closeDialog();try{action()}catch(e){toast(e.message)}};
}
function wordForm(word=null){
  const w=word||{english:'',russian:'',ipa:'',pronunciationRu:'',pronunciationNote:'',category:filters.category||state().categories[0]||'Без категории',pos:'Другое',level:'A1',example:'',exampleRu:'',alternatives:[],note:'',favorite:false};
  const field=(key,required=false,placeholder='',type='input')=>`<label class="field ${type==='textarea'?'full':''}">${LABELS[key]}${required?' *':''}${type==='textarea'?'<textarea name="'+key+'" placeholder="'+esc(placeholder)+'">'+esc(Array.isArray(w[key])?w[key].join('; '):w[key])+'</textarea>':'<input name="'+key+'" value="'+esc(w[key])+'" '+(required?'required':'')+' placeholder="'+esc(placeholder)+'">'}</label>`;
  openDialog(word?'Редактировать слово':'Добавить слово',`<form id="word-form" class="form-grid">
    ${field('english',true,'Например, water')}${field('russian',true,'вода')}${field('ipa',false,'/ˈwɔːtə/')}${field('pronunciationRu',false,'уо́тэ')}${field('pronunciationNote',false,'Как произнести непривычный звук','textarea')}
    <label class="field">Часть речи<select name="pos">${options(POS,w.pos)}</select></label>
    <label class="field">Категория<input name="category" list="category-suggestions" value="${esc(w.category)}"><datalist id="category-suggestions">${state().categories.map(c=>'<option value="'+esc(c)+'">').join('')}</datalist></label>
    <label class="field">Уровень<select name="level">${options(LEVELS,w.level)}</select></label>
    ${field('example',false,'A glass of water, please.','textarea')}${field('exampleRu',false,'Стакан воды, пожалуйста.','textarea')}${field('alternatives',false,'Допустимые ответы через точку с запятой','textarea')}${field('note',false,'Ваши заметки','textarea')}
    <label class="checkline full"><input name="favorite" type="checkbox"${checked(w.favorite)}> Избранное</label><div id="word-error" class="form-error full" role="alert"></div>
    <div class="dialog-footer full">${btn('close-dialog','Отмена')}<button class="btn primary" type="submit">Сохранить</button></div></form>`);
  $('#word-form').onsubmit=e=>{
    e.preventDefault();const form=e.currentTarget,raw=Object.fromEntries(new FormData(form));raw.favorite=form.elements.favorite.checked;
    try{const next=normalizeWord(raw,word);if(state().words.some(other=>other.id!==next.id&&duplicateKey(other)===duplicateKey(next)))throw Error('Такая пара слово — перевод уже есть в словаре.');
      if(word)state().words=state().words.map(x=>x.id===word.id?next:x);else state().words.push(next);
      if(!state().categories.includes(next.category))state().categories.push(next.category);
      save();closeDialog();render();toast(word?'Слово обновлено':'Слово добавлено');
    }catch(err){$('#word-error').textContent=err.message}
  };
}
function categoryForm(bulk=false){
  openDialog(bulk?'Изменить категорию':'Новая категория',`<form id="category-form"><label class="field">Название категории<input name="category" list="categories" required autocomplete="off"><datalist id="categories">${state().categories.map(c=>'<option value="'+esc(c)+'">').join('')}</datalist></label><div class="dialog-footer">${btn('close-dialog','Отмена')}<button type="submit" class="btn primary">Сохранить</button></div></form>`);
  $('#category-form').onsubmit=e=>{e.preventDefault();const name=e.target.elements.category.value.trim();if(!name){toast('Введите название категории');return}if(!state().categories.includes(name))state().categories.push(name);if(bulk)state().words.forEach(w=>{if(selectedIds.has(w.id))w.category=name});save();closeDialog();render();toast(bulk?'Категория изменена':'Категория добавлена')};
}
function removeWords(ids){state().words=state().words.filter(w=>!ids.has(w.id));for(const id of ids){delete state().progress[id];selectedIds.delete(id)}save();render();toast('Слова удалены')}
function trainingView(){
  const s=state();
  return pageHead('Тренировка','Настройте занятие под свою цель')+
    `<form id="training-form" class="training-setup"><section class="card"><div class="section-head"><h2>Режим</h2></div><div class="mode-list">${Object.entries(MODES).map(([mode,label])=>`<label class="mode-option"><input name="mode" value="${mode}" type="radio"${checked(config.mode===mode)}><span><strong>${label}</strong><small>${modeInfo[mode]}</small></span></label>`).join('')}</div></section>
    <section class="card stack"><h2>Настройки занятия</h2><label class="field">Количество карточек<input type="number" min="1" max="10000" name="count" value="${config.count}" required></label>
    <div class="count-presets">${[10,20,30,50].map(n=>btn('count-preset',n,'small '+(n===Number(config.count)?'active':''),'data-count="'+n+'"')).join('')}</div>
    <label class="field">Уровень<select name="level">${options(LEVELS,config.level,'Все уровни')}</select></label>
    <label class="field">Какие слова<select name="status">${option('all','Все слова',config.status)+option('new','Новые',config.status)+option('learning','Изучаемые',config.status)+option('mastered','Освоенные',config.status)+option('review','Проблемные',config.status)+option('favorite','Избранные',config.status)}</select></label>
    <label class="field">Категории <small>Ничего не выбрано — все категории</small></label><div class="category-box">${s.categories.map(c=>`<label class="checkline"><input type="checkbox" name="categories" value="${esc(c)}"${checked(config.categories.includes(c))}> ${esc(c)}</label>`).join('')}</div>
    <label class="checkline"><input type="checkbox" name="shuffle"${checked(config.shuffle)}> Перемешивать карточки</label>
    <div id="train-error" class="form-error" role="alert"></div><div class="training-footer"><span id="train-available" class="muted"></span><button class="btn primary large" type="submit">Начать →</button></div></section></form>`;
}
function syncConfig(){
  const f=$('#training-form');if(!f)return;
  const data=new FormData(f);config={mode:data.get('mode'),count:Math.max(1,Math.min(10000,Number(data.get('count'))||1)),level:data.get('level'),status:data.get('status'),categories:data.getAll('categories'),shuffle:data.has('shuffle')};
  const n=selectWords(state().words,state().progress,{...config,count:100000,shuffle:false}).length;$('#train-available').textContent='Доступно: '+n;
  $$('.count-presets .btn').forEach(b=>b.classList.toggle('active',Number(b.dataset.count)===config.count));
}
function setupTraining(overrides={}){
  session=null;result=null;config={mode:'enru',count:state().settings.defaultCount,level:'',status:'all',categories:[],shuffle:true,...overrides};navigate('training',{force:true});syncConfig();
}
function startTraining(words=null,mode=config.mode){
  const selected=words||selectWords(state().words,state().progress,config);
  const cards=createCards(selected,state().words,mode);
  if(!cards.length){const msg=mode==='choice'?'Недостаточно однозначных слов для четырёх вариантов ответа. Добавьте слова или выберите другой режим.':'Нет слов, удовлетворяющих фильтрам. Измените настройки.';const el=$('#train-error');if(el)el.textContent=msg;else toast(msg);return}
  if(cards.length<selected.length)toast('Неоднозначные карточки исключены: '+(selected.length-cards.length));
  session={id:uid(),mode,cards,index:0,answers:[],startedAt:new Date().toISOString(),started:Date.now(),revealed:false,submitted:false,chosen:null,input:'',feedback:null};
  result=null;state().sessions.push({id:session.id,mode,startedAt:session.startedAt,endedAt:session.startedAt,planned:cards.length,answered:0,correct:0,hard:0,wrong:0,duration:0,finished:false});save();
  navigate('training',{force:true});autoSpeak();
}
const activeCard=()=>session?.cards[session.index];
const resultLabel={correct:'Верно',hard:'С затруднением',wrong:'Неверно',typo:'Незначительная опечатка'};
function summarize(answers){return {correct:answers.filter(a=>a.result==='correct').length,hard:answers.filter(a=>a.result==='hard').length,wrong:answers.filter(a=>a.result==='wrong'||a.result==='typo').length}}
function record(resultValue){
  if(!session||session.submitted)return;
  const c=activeCard(),at=new Date().toISOString(),a={wordId:c.word.id,mode:session.mode==='problem'?'ruen':session.mode,sessionMode:session.mode,result:resultValue,at,day:dayKey(at),sessionId:session.id};
  session.submitted=true;session.feedback=resultValue;session.answers.push(a);state().answers.push(a);state().progress[a.wordId]=updateProgress(state().progress[a.wordId],a);syncSessionRecord(false);save();sideGoal();
}
function syncSessionRecord(finished){
  const row=state().sessions.find(s=>s.id===session.id);if(row)Object.assign(row,{...summarize(session.answers),answered:session.answers.length,endedAt:new Date().toISOString(),duration:Date.now()-session.started,finished});
}
function nextCard(){
  if(!session?.submitted)return;
  if(session.index===session.cards.length-1){finishSession(true);return}
  session.index++;session.revealed=false;session.submitted=false;session.chosen=null;session.input='';session.feedback=null;render();autoSpeak();
}
function finishSession(finished=true,show=true){
  if(!session)return;
  syncSessionRecord(finished);
  if(!session.answers.length)state().sessions=state().sessions.filter(s=>s.id!==session.id);
  result={mode:session.mode,planned:session.cards.length,answers:[...session.answers],duration:Date.now()-session.started,finished,wordMap:new Map(session.cards.map(c=>[c.word.id,c.word]))};
  session=null;save();if(show)render();
}
function autoSpeak(){
  if(!state().settings.autoSpeech||!session)return;
  const c=activeCard();if(c.direction==='enru')speak(c.word.english,state().settings,toast);
}
function reveal(){
  if(!session||session.revealed||session.submitted||['write','choice'].includes(session.mode))return;
  session.revealed=true;render();if(activeCard().direction!=='enru'&&state().settings.autoSpeech)speak(activeCard().word.english,state().settings,toast);
}
function rate(value){
  if(!session?.revealed||session.submitted)return;record(value);nextCard();
}
function answerDetails(w){
  const opts=state().settings;
  return `<div class="translation">${esc(w.english)} · ${esc(w.russian)}</div>${opts.showIPA&&w.ipa?'<div class="ipa">'+esc(w.ipa)+'</div>':''}${opts.showPronunciation&&w.pronunciationRu?'<div class="ipa">'+esc(w.pronunciationRu)+'</div>':''}${opts.showPronunciation&&w.pronunciationNote?'<small>'+esc(w.pronunciationNote)+'</small>':''}${speakBtn(w.english)}${opts.showExamples&&w.example?`<div class="example"><strong>${esc(w.example)}</strong><small>${esc(w.exampleRu)}</small>${speakBtn(w.example,'Озвучить пример')}</div>`:''}`;
}
function sessionView(){
  const s=session,c=activeCard(),w=c.word,m=summarize(s.answers),isChoice=s.mode==='choice',isWrite=s.mode==='write',forward=c.direction==='enru',prompt=forward?w.english:w.russian,show=s.revealed||s.submitted;
  const flash=!isChoice&&!isWrite;
  let body=`<div class="card-label">${forward?'Вспомните перевод':'Вспомните английский'}</div><div class="prompt-word">${esc(prompt)}</div>${forward&&!show&&state().settings.showIPA&&w.ipa?'<div class="ipa">'+esc(w.ipa)+'</div>':''}${forward&&!show&&state().settings.showPronunciation&&w.pronunciationRu?'<div class="ipa">'+esc(w.pronunciationRu)+'</div>':''}${forward&&!show?speakBtn(w.english):''}`;
  if(isWrite&&!s.submitted)body+=`<form id="write-form" class="write-form"><input name="answer" autocomplete="off" autocapitalize="none" spellcheck="false" lang="en" placeholder="Введите английское слово" aria-label="Ваш ответ" required><button class="btn primary" type="submit">Проверить</button></form>`;
  if(isChoice){const correct=forward?w.russian:w.english;
    body+=`<div class="choices">${c.options.map((o,i)=>`<button class="btn choice ${s.submitted?(o===correct?'correct':s.chosen===o?'wrong':''):''}" data-action="choice" data-index="${i}"${s.submitted?' disabled':''}>${esc(o)}</button>`).join('')}</div>`;
  }
  if(show){if(s.submitted)body+=`<div class="feedback ${s.feedback}">${resultLabel[s.feedback]}${isWrite?' · Ваш ответ: '+esc(s.input):''}</div>`;body+=answerDetails(w)}
  if(flash&&!show)body+=`<small>Вспомните ответ, затем переверните карточку</small>`;
  return `<div class="training-shell"><div class="training-top"><h2>${MODES[s.mode]}</h2>${btn('finish-training','Завершить','small')}</div>
      <div class="train-progress">${meter(s.answers.length,s.cards.length)}</div><div class="train-scores"><strong>Карточка ${s.index+1} / ${s.cards.length}</strong><span><span class="score-good">✓ ${m.correct}</span> · <span class="score-bad">× ${m.wrong}</span> · затруднения ${m.hard}</span></div>
      <div class="card flashcard ${flash&&!show?'is-clickable':''}" ${flash&&!show?'data-action="reveal"':''}>${body}</div>
      ${flash&&!show?btn('reveal','Показать ответ','primary large train-next')+'<p class="keyboard-hint">Пробел — перевернуть карточку</p>':flash&&!s.submitted?`<div class="train-buttons">${btn('rate','Не знаю','danger','data-value="wrong"')}${btn('rate','Затрудняюсь','','data-value="hard"')}${btn('rate','Знаю','primary','data-value="correct"')}</div><p class="keyboard-hint">1 — не знаю · 2 — затрудняюсь · 3 — знаю</p>`:s.submitted?btn('next-card',s.index===s.cards.length-1?'Завершить →':'Следующая →','primary large train-next'):''}</div>`;
}
function resultView(){
  const r=result,m=summarize(r.answers),bad=r.answers.filter(a=>a.result!=='correct'),total=r.answers.length;
  return `<div class="training-shell">${pageHead(r.finished?'Тренировка завершена':'Тренировка остановлена',MODES[r.mode])}<section class="card result-card"><div><div class="result-score">${total?accuracy(m.correct,total)+'%':'—'}</div><p class="muted">Успешность · ${formatDuration(r.duration)}</p></div>
    <div class="grid result-metrics">${metric('Пройдено',total+' / '+r.planned)}${metric('Верно',m.correct,'',true)}${metric('Затруднения',m.hard)}${metric('Ошибки',m.wrong)}</div>
    <div class="actions">${bad.length?btn('retry-errors','Повторить ошибки','primary'):''}${btn('new-training','Новая тренировка',bad.length?'':'primary')}${btn('go-home','На главную')}</div></section>
    <section class="card" style="margin-top:16px"><div class="section-head"><h2>Слова для повторения</h2></div>${bad.length?bad.map(a=>{const w=r.wordMap.get(a.wordId);return `<div class="word-row"><div><strong>${esc(w.english)}</strong><small>${esc(w.russian)}</small></div><span class="badge ${a.result}">${resultLabel[a.result]}</span></div>`}).join(''):empty('Ошибок нет',total?'Отличная работа.':'Вы ещё не ответили на карточки.')}</section></div>`;
}
function statsView(){
  const s=state(),m=metrics(s),series=dailySeries(s.answers),max=Math.max(1,...series.map(x=>x.count)),cats=byCategory(s),modes=byMode(s.answers),hard=hardest(s);
  return pageHead('Статистика','Только ваши реальные результаты')+
    `<div class="grid stats-grid">${metric('Изучалось',m.studied,'уникальных слов')}${metric('Освоено',m.counts.mastered,'слов',true)}${metric('Тренировки',m.sessions)}${metric('Время',formatDuration(m.duration))}${metric('Правильные ответы',m.totalAnswers?m.accuracy+'%':'—')}${metric('Всего ответов',m.totalAnswers)}</div>
    <div class="grid stats-charts"><section class="card"><div class="section-head"><h2>Активность за 14 дней</h2><small>Ответов</small></div><div class="chart-bars" aria-label="Количество ответов по дням">${series.map(x=>`<div class="bar-slot" title="${x.label}: ${x.count} ответов"><span class="bar-value">${x.count}</span><span class="bar" style="height:${x.count?Math.max(2,x.count/max*81):0}%"></span><small>${x.label}</small></div>`).join('')}</div></section>
    <section class="card"><div class="section-head"><h2>Точность за 14 дней</h2><small>% верных</small></div><canvas class="line-chart" id="line-chart" role="img" aria-label="Динамика точности: ${series.filter(x=>x.count).map(x=>x.label+' — '+x.percent+'%').join(', ')||'нет занятий'}"></canvas>${!m.totalAnswers?'<p class="muted">Данные появятся после тренировки.</p>':''}</section></div>
    <div class="grid stats-detail"><section class="card"><h2>Прогресс по категориям</h2><p class="muted" style="margin-top:5px">Освоено из общего количества</p>${cats.length?cats.map(c=>`<div class="category-progress"><strong>${esc(c.category)}</strong><small>${c.mastered} / ${c.total}</small>${meter(c.mastered,c.total)}</div>`).join(''):empty('Нет категорий','Добавьте слова в словарь.')}</section>
    <section class="card"><h2>Статистика по режимам</h2><div class="table-wrap"><table><thead><tr><th>Режим</th><th>Ответы</th><th>Верно</th></tr></thead><tbody>${modes.map(x=>`<tr><td>${x.label}</td><td>${x.total}</td><td>${x.total?x.percent+'%':'—'}</td></tr>`).join('')}</tbody></table></div><div class="divider"></div><div class="section-head"><h2>Наиболее сложные слова</h2></div>${hard.length?hard.map(w=>`<div class="word-row"><div><strong>${esc(w.english)}</strong><small>${esc(w.russian)}</small></div><span class="badge review">${s.progress[w.id].wrong+s.progress[w.id].typo+s.progress[w.id].hard} сложн.</span></div>`).join(''):empty('Нет проблемных слов','Ошибки и затруднения будут отображаться здесь.')}</section></div>
    <section class="card" style="margin-top:16px"><div class="section-head"><h2>История занятий</h2></div>${s.sessions.some(x=>x.answered)?`<div class="table-wrap"><table><thead><tr><th>Дата</th><th>Режим</th><th>Карточек</th><th>Правильно</th><th>Время</th><th>Итог</th></tr></thead><tbody>${[...s.sessions].reverse().filter(x=>x.answered).map(x=>`<tr><td>${dateFmt(x.startedAt)}</td><td>${MODES[x.mode]}</td><td>${x.answered} / ${x.planned}</td><td>${accuracy(x.correct,x.answered)}%</td><td>${formatDuration(x.duration)}</td><td><span class="badge ${x.finished?'mastered':''}">${x.finished?'Завершена':'Прервана'}</span></td></tr>`).join('')}</tbody></table></div>`:empty('История пока пуста','Завершите первое занятие.')}</section>`;
}
function drawLine(){
  const canvas=$('#line-chart');if(!canvas)return;const ctx=canvas.getContext('2d');if(!ctx)return;
  const w=Math.max(250,canvas.clientWidth),h=200,ratio=window.devicePixelRatio||1;canvas.width=w*ratio;canvas.height=h*ratio;ctx.scale(ratio,ratio);
  const style=getComputedStyle(document.documentElement),muted=style.getPropertyValue('--muted'),border=style.getPropertyValue('--border'),accent=style.getPropertyValue('--accent'),series=dailySeries(state().answers),left=33,right=w-10,top=14,bottom=h-24;
  ctx.font='10px system-ui';ctx.fillStyle=muted;ctx.strokeStyle=border;ctx.lineWidth=1;
  [0,25,50,75,100].forEach(n=>{const y=bottom-(bottom-top)*n/100;ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();ctx.fillText(n+'%',1,y+3)});
  ctx.fillText(series[0].label,left,bottom+17);ctx.textAlign='right';ctx.fillText(series.at(-1).label,right,bottom+17);ctx.textAlign='left';
  ctx.strokeStyle=accent;ctx.fillStyle=accent;ctx.lineWidth=2.3;ctx.beginPath();let active=false;
  series.forEach((x,i)=>{if(!x.count){active=false;return}const xx=left+(right-left)*i/13,yy=bottom-(bottom-top)*x.percent/100;if(active)ctx.lineTo(xx,yy);else ctx.moveTo(xx,yy);active=true});ctx.stroke();
  series.forEach((x,i)=>{if(!x.count)return;const xx=left+(right-left)*i/13,yy=bottom-(bottom-top)*x.percent/100;ctx.beginPath();ctx.arc(xx,yy,4,0,Math.PI*2);ctx.fill()});
}
function settingsView(){
  const s=state().settings,voices=englishVoices();
  const number=(key,label,min,max)=>`<label class="field">${label}<input type="number" min="${min}" max="${max}" value="${s[key]}" data-setting="${key}"></label>`;
  const toggle=(key,title,desc='')=>`<label class="setting-line"><span><strong>${title}</strong>${desc?'<small>'+desc+'</small>':''}</span><input type="checkbox" data-setting="${key}"${checked(s[key])}></label>`;
  return pageHead('Настройки','Персонализируйте занятия и хранение данных')+
    `<div class="grid settings-grid"><section class="card"><h2>Цели обучения</h2>${number('dailyGoal','Новых слов в день',1,1000)}${number('defaultCount','Карточек за тренировку',1,10000)}${number('targetWords','Целевое количество освоенных слов',1,100000)}<label class="field">Целевая дата<input type="date" data-setting="targetDate" value="${esc(s.targetDate)}"></label></section>
    <section class="card"><h2>Внешний вид и карточки</h2><label class="field">Тема<select data-setting="theme">${option('light','Светлая',s.theme)+option('dark','Тёмная',s.theme)}</select></label>${toggle('showIPA','Транскрипция IPA','Показывать на карточках')}${toggle('showPronunciation','Произношение русскими буквами','Приближённая подсказка с ударением; фонетически точнее IPA и озвучивание')}${toggle('showExamples','Примеры употребления','Показывать при раскрытии ответа')}</section>
    <section class="card"><h2>Произношение</h2>${speechAvailable()?'':'<p class="form-error">Синтез речи недоступен в вашем браузере.</p>'}${toggle('autoSpeech','Автоматическое озвучивание','При показе английского слова')}
      <label class="field">Английский голос<select id="voice-select" data-setting="voice">${option('','По умолчанию (британский, если доступен)',s.voice)}${voices.map(v=>option(v.voiceURI,v.name+' · '+v.lang,s.voice)).join('')}${s.voice&&!voices.some(v=>v.voiceURI===s.voice)?option(s.voice,'Сохранённый голос (недоступен)',s.voice):''}</select></label><label class="field">Скорость<select data-setting="speechRate">${option('1','Обычная (1×)',String(s.speechRate))+option('0.7','Замедленная (0,7×)',String(s.speechRate))}</select></label>${btn('speak','♪ Проверить произношение','','data-text="Hello! I would like to book a trip."')}</section>
    <section class="card"><h2>Данные и резервные копии</h2><p class="muted">Данные хранятся только в этом браузере. Используйте резервную копию для переноса на другой компьютер или телефон.</p><div class="actions">${btn('backup','Скачать резервную копию','primary')}${btn('restore','Восстановить')}${btn('import','Импорт словаря')}${btn('export-menu','Экспорт словаря')}</div>${!store.canSave?btn('raw-backup','Скачать исходные повреждённые данные','danger'):''}<div class="divider"></div><h3>Очистка</h3><div class="actions">${btn('reset-stats','Сбросить статистику','danger')}${btn('reset-all','Очистить все данные','danger')}</div></section>
    <section class="card full"><h2>Как определяется освоение</h2><p class="muted">Новое — ещё не проверялось. Изучается — есть попытки. Освоено — успешные ответы без вариантов в три разных дня, включая оба направления, и два последних самостоятельных ответа верны. Ошибки, опечатки и затруднения переводят слово в повторение. Для восстановления нужны два успешных самостоятельных ответа после последней ошибки. Выбор ответа не даёт самостоятельного зачёта освоения.</p></section></div>`;
}
function importDialog(){
  importData=null;openDialog('Импорт словаря',`<div class="stack"><p class="muted">CSV, JSON или скопированный диапазон из Excel / Google Sheets. Обязательны английский и перевод.</p>
    <label class="field">Выберите файл<input type="file" id="import-file" accept=".csv,.json,.tsv,.txt,text/csv,application/json"></label><label class="field">Или вставьте табличный текст<textarea id="import-text" rows="5" placeholder="english   russian&#10;hello     привет"></textarea></label><div class="form-error" id="import-error" role="alert"></div><div class="dialog-footer">${btn('close-dialog','Отмена')}${btn('parse-import','Продолжить →','primary')}</div></div>`);
  $('#import-file').onchange=async e=>{const f=e.target.files[0];if(f){try{if(f.size>10_000_000)throw Error('Файл слишком большой (максимум 10 МБ).');$('#import-text').value=await f.text()}catch(err){$('#import-error').textContent=err.message}}};
}
function importMapping(text,forceHeader=null){
  const parsed=parseImport(text,forceHeader);importData={text,parsed,mapping:parsed.mapping,policy:'skip',entries:[]};
  openDialog('Сопоставление столбцов',`<div class="stack"><p class="muted">Загружено строк: ${parsed.rows.length}. Укажите столбцы для полей словаря.</p>
    ${!parsed.isJson?`<label class="checkline"><input type="checkbox" id="import-header"${checked(parsed.hasHeader)}> Первая строка содержит названия столбцов</label>`:''}
    <div class="form-grid">${FIELDS.map(k=>`<label class="field">${LABELS[k]}${['english','russian'].includes(k)?' *':''}<select data-map="${k}">${option('-1','Не импортировать',String(parsed.mapping[k]??-1))+` `+parsed.headers.map((h,i)=>option(String(i),h,String(parsed.mapping[k]??-1))).join('')}</select></label>`).join('')}</div>
    <label class="field">Дубликаты (совпадают слово и перевод)<select id="import-policy"><option value="skip">Пропустить существующие</option><option value="update">Обновить существующие</option></select></label>
    <div id="preview-info" class="muted"></div><div class="import-preview" id="preview-table"></div><div class="form-error" id="import-error" role="alert"></div><div class="dialog-footer">${btn('import','Назад')}${btn('commit-import','Импортировать','primary','id="commit-import"')}</div></div>`);
  if($('#import-header'))$('#import-header').onchange=e=>{try{importMapping(text,e.target.checked)}catch(err){$('#import-error').textContent=err.message}};
  updatePreview();
}
function updatePreview(){
  const d=importData;try{
    d.mapping=Object.fromEntries($$('[data-map]',dialog).map(el=>[el.dataset.map,Number(el.value)]));d.policy=$('#import-policy').value;
    d.entries=previewImport(d.parsed,d.mapping,state().words,d.policy);
    const counts=Object.fromEntries(['add','update','skip','invalid'].map(x=>[x,d.entries.filter(e=>e.action===x).length]));
    $('#preview-info').textContent=`Добавить: ${counts.add} · Обновить: ${counts.update} · Пропустить: ${counts.skip} · Ошибки: ${counts.invalid}`;
    const labels={add:'Добавить',update:'Обновить',skip:'Пропустить',invalid:'Ошибка'};
    $('#preview-table').innerHTML=`<table><thead><tr><th>Строка</th><th>Английский</th><th>Перевод</th><th>Действие</th></tr></thead><tbody>${d.entries.slice(0,100).map(x=>`<tr><td>${x.index}</td><td>${esc(x.word?.english||'—')}</td><td>${esc(x.word?.russian||'—')}</td><td>${labels[x.action]}${x.error?' · '+esc(x.error):''}</td></tr>`).join('')}</tbody></table>${d.entries.length>100?'<p class="muted" style="padding:10px">Показаны первые 100 строк. Импорт включает все проверенные строки.</p>':''}`;
    $('#import-error').textContent='';$('#commit-import').disabled=counts.add+counts.update===0;
  }catch(e){$('#import-error').textContent=e.message;$('#preview-info').textContent='';$('#preview-table').innerHTML='';$('#commit-import').disabled=true;d.entries=[]}
}
function restoreDialog(){
  openDialog('Восстановить из резервной копии',`<p class="muted">Внимание: восстановление заменит текущий словарь, настройки и историю. Сначала сохраните резервную копию текущих данных.</p><div class="stack" style="margin-top:15px">${btn('backup','Скачать текущую копию','soft')}<label class="field">Файл резервной копии JSON<input type="file" id="restore-file" accept=".json,application/json"></label><div id="restore-error" class="form-error"></div><label class="checkline"><input type="checkbox" id="restore-confirm"> Я понимаю, что текущие данные будут заменены.</label><div class="dialog-footer">${btn('close-dialog','Отмена')}<button id="restore-now" type="button" class="btn danger">Восстановить</button></div></div>`);
  $('#restore-now').onclick=async()=>{try{
    if(!$('#restore-confirm').checked)throw Error('Подтвердите замену текущих данных.');
    const file=$('#restore-file').files[0];if(!file)throw Error('Выберите резервную копию.');
    store.replace(JSON.parse(await file.text()));session=null;result=null;selectedIds.clear();filters={q:'',category:'',pos:'',level:'',status:'',sort:'alphabet',favorite:false};$('#notice').hidden=true;applyTheme();closeDialog();render();toast('Резервная копия восстановлена');
  }catch(e){$('#restore-error').textContent=e.message}};
}
function exportMenu(){openDialog('Экспорт словаря',`<p class="muted">CSV для таблиц или JSON для переноса словаря. История и прогресс входят только в полную резервную копию.</p><div class="dialog-footer">${btn('export-csv','Словарь CSV','primary')}${btn('export-json','Словарь JSON')}${btn('backup','Полная копия')}</div>`)}
function actionHandler(action,el){
  const w=state().words.find(x=>x.id===el.dataset.id);
  switch(action){
    case 'theme':toggleTheme();break;
    case 'go-home':result=null;navigate('home');break;
    case 'home-start':setupTraining();break;
    case 'new-words':setupTraining({status:'new',count:state().settings.dailyGoal});break;
    case 'problem-words':setupTraining({mode:'problem',status:'review'});break;
    case 'open-dictionary':navigate('dictionary');break;
    case 'add-word':wordForm();break;
    case 'edit-word':if(w)wordForm(w);break;
    case 'delete-word':if(w)confirmAction('Удалить слово?',w.english+' — '+w.russian,()=>removeWords(new Set([w.id])),'Удалить');break;
    case 'favorite':if(w){w.favorite=!w.favorite;save();renderDictionaryList()}break;
    case 'bulk-favorite':state().words.forEach(w=>{if(selectedIds.has(w.id))w.favorite=true});save();renderDictionaryList();toast('Слова добавлены в избранное');break;
    case 'bulk-category':categoryForm(true);break;
    case 'bulk-delete':confirmAction('Удалить выбранные слова?','Количество: '+selectedIds.size,()=>removeWords(new Set(selectedIds)),'Удалить');break;
    case 'bulk-clear':selectedIds.clear();renderDictionaryList();break;
    case 'clear-filters':filters={q:'',category:'',pos:'',level:'',status:'',sort:'alphabet',favorite:false};render();break;
    case 'category':categoryForm();break;
    case 'close-dialog':closeDialog();break;
    case 'speak':speak(el.dataset.text,state().settings,toast);break;
    case 'count-preset':$('#training-form').elements.count.value=el.dataset.count;syncConfig();break;
    case 'reveal':reveal();break;
    case 'rate':rate(el.dataset.value);break;
    case 'choice':{
      if(!session||session.submitted)return;
      const c=activeCard(),chosen=c.options[Number(el.dataset.index)],correct=c.direction==='enru'?c.word.russian:c.word.english;
      if(chosen===undefined)return;session.chosen=chosen;record(chosen===correct?'correct':'wrong');render();
      if(state().settings.autoSpeech&&c.direction==='ruen')speak(c.word.english,state().settings,toast);break;
    }
    case 'next-card':nextCard();break;
    case 'finish-training':confirmAction('Завершить тренировку?','Все отмеченные ответы будут сохранены.',()=>finishSession(false),'Завершить');break;
    case 'new-training':setupTraining();break;
    case 'retry-errors':{
      const ids=new Set(result.answers.filter(a=>a.result!=='correct').map(a=>a.wordId));const words=state().words.filter(w=>ids.has(w.id));startTraining(words,result.mode==='choice'?'ruen':result.mode);break;
    }
    case 'import':importDialog();break;
    case 'parse-import':try{importMapping($('#import-text').value)}catch(e){$('#import-error').textContent=e.message}break;
    case 'commit-import':{
      if(!importData?.entries.length)return;const n=importData.entries.filter(x=>x.action==='add'||x.action==='update').length;applyImport(importData.entries,state());save();closeDialog();render();toast('Импортировано записей: '+n);break;
    }
    case 'export-menu':exportMenu();break;
    case 'export-csv':download('my-english-vocabulary.csv',toCSV(state().words),'text/csv;charset=utf-8');toast('Словарь экспортирован');break;
    case 'export-json':download('my-english-vocabulary.json',JSON.stringify(state().words,null,2));toast('Словарь экспортирован');break;
    case 'backup':download('my-english-backup-'+dayKey()+'.json',JSON.stringify(state(),null,2));toast('Резервная копия создана');break;
    case 'restore':restoreDialog();break;
    case 'raw-backup':{const raw=store.raw();if(raw===null)toast('Исходные данные недоступны');else download('my-english-recovery.json',raw);break}
    case 'reset-stats':confirmAction('Сбросить статистику?','Все результаты, прогресс и история занятий будут удалены, словарь сохранится.',()=>{store.resetStats();result=null;render();toast('Статистика сброшена')},'Сбросить');break;
    case 'reset-all':confirmAction('Полностью очистить данные?','Словарь, настройки и история будут удалены. Стартовый словарь не загрузится повторно. Это действие нельзя отменить без резервной копии.',()=>{store.replace({version:1,words:[],categories:[],settings:defaultSettings(),answers:[],sessions:[],progress:{}});result=null;selectedIds.clear();$('#notice').hidden=true;applyTheme();render();toast('Данные очищены')},'Удалить всё');break;
  }
}
document.addEventListener('click',e=>{
  const nav=e.target.closest('[data-nav]');if(nav){e.preventDefault();navigate(nav.dataset.nav);return}
  const jump=e.target.closest('[data-grammar-jump]');if(jump){document.getElementById(jump.dataset.grammarJump)?.scrollIntoView({block:'start'});return}
  const action=e.target.closest('[data-action]');if(action){try{actionHandler(action.dataset.action,action)}catch(err){notice('Ошибка: '+err.message)}}
});
document.addEventListener('input',e=>{
  const el=e.target;
  if(el.dataset.filter==='q'){filters.q=el.value;renderDictionaryList()}
  if(el.closest('#training-form'))syncConfig();
});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.dataset.filter&&el.dataset.filter!=='q'){filters[el.dataset.filter]=el.type==='checkbox'?el.checked:el.value;renderDictionaryList()}
  if(el.hasAttribute('data-select-word')){if(el.checked)selectedIds.add(el.dataset.selectWord);else selectedIds.delete(el.dataset.selectWord);renderDictionaryList()}
  if(el.hasAttribute('data-select-all')){for(const w of filteredWords())if(el.checked)selectedIds.add(w.id);else selectedIds.delete(w.id);renderDictionaryList()}
  if(el.closest('#training-form'))syncConfig();
  if(el.dataset.map||el.id==='import-policy')updatePreview();
  if(el.dataset.setting){const key=el.dataset.setting,value=el.type==='checkbox'?el.checked:el.type==='number'||key==='speechRate'?Number(el.value):el.value;
    if(el.type==='number'&&!el.checkValidity()){toast('Введите число в допустимом диапазоне');el.value=state().settings[key];return}
    state().settings=normalizeSettings({...state().settings,[key]:value});save();applyTheme();sideGoal();el.value=el.type==='checkbox'?el.value:state().settings[key];toast('Настройки сохранены');
  }
});
document.addEventListener('submit',e=>{
  if(e.target.id==='training-form'){e.preventDefault();syncConfig();startTraining()}
  if(e.target.id==='write-form'){
    e.preventDefault();if(!session||session.submitted)return;
    const text=e.target.elements.answer.value.trim();if(!text)return;
    session.input=text;record(checkWritten(text,activeCard().word));render();
    if(state().settings.autoSpeech)speak(activeCard().word.english,state().settings,toast);
  }
});
document.addEventListener('keydown',e=>{
  if(page!=='training'||!session||dialog.open||e.ctrlKey||e.metaKey||e.altKey||e.repeat||/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.target.tagName))return;
  if(e.code==='Space'&&!session.revealed&&!session.submitted&&!['write','choice'].includes(session.mode)){e.preventDefault();reveal()}
  else if(session.revealed&&['1','2','3'].includes(e.key)){e.preventDefault();rate({1:'wrong',2:'hard',3:'correct'}[e.key])}
  else if(session.mode==='choice'&&!session.submitted&&['1','2','3','4'].includes(e.key)){e.preventDefault();actionHandler('choice',{dataset:{index:Number(e.key)-1}})}
  else if(e.key==='Enter'&&session.submitted){e.preventDefault();nextCard()}
});
window.addEventListener('resize',()=>{if(page==='stats')drawLine()});
window.addEventListener('hashchange',()=>{const next=location.hash.slice(1);if(titles[next]&&next!==page)navigate(next)});
if(speechAvailable())speechSynthesis.addEventListener?.('voiceschanged',()=>{const el=$('#voice-select');if(el&&settingsWasRendered){const val=state().settings.voice,vs=englishVoices();el.innerHTML=option('','По умолчанию (британский, если доступен)',val)+vs.map(v=>option(v.voiceURI,v.name+' · '+v.lang,val)).join('')+(val&&!vs.some(v=>v.voiceURI===val)?option(val,'Сохранённый голос (недоступен)',val):'')}});
async function init(){
  await store.init(async()=>{const res=await fetch(new URL('../data/vocabulary.json',import.meta.url),{cache:'no-store'});if(!res.ok)throw Error('HTTP '+res.status);const json=await res.json();if(!Array.isArray(json))throw Error('Некорректный стартовый словарь');return json});
  config.count=state().settings.defaultCount;applyTheme();navigate(titles[location.hash.slice(1)]?location.hash.slice(1):'home',{force:true});if(page==='training')syncConfig();
}
init().catch(e=>{notice('Ошибка запуска: '+e.message);render()});
