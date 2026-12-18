export const LEVELS = ['A1','A2','B1','B2','C1','C2'];
export const POS = ['Глагол','Существительное','Прилагательное','Наречие','Местоимение','Предлог','Союз','Числительное','Вопросительное слово','Выражение','Другое'];
export const CATEGORIES = ['Основные глаголы','Вопросительные слова','Общение и вежливость','Аэропорт','Перелёт и багаж','Отель','Ресторан и бар','Деньги и оплата','Время и направления','Транспорт','Пляж и развлечения','Экскурсии','Здоровье и безопасность','Модальные глаголы и конструкции','Числительные','Дни недели','Месяцы','Местоимения и определители','Частотные наречия','Частотные фразы','Еда и напитки','Бытовые предметы','Базовые прилагательные','Предлоги и союзы','Люди и семья','Одежда и личные вещи','Артикли','Цвета','Общение и ситуации'];
export const FIELDS = ['english','russian','ipa','pronunciationRu','pronunciationNote','pos','category','level','example','exampleRu','alternatives','note'];
export const LABELS = {english:'Английский',russian:'Перевод',ipa:'Транскрипция IPA',pronunciationRu:'Произношение русскими буквами',pronunciationNote:'Подсказка по произношению',pos:'Часть речи',category:'Категория',level:'Уровень',example:'Пример',exampleRu:'Перевод примера',alternatives:'Альтернативы',note:'Примечание'};
export const uid = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
export const norm = s => String(s ?? '').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase().replace(/[’‘]/g,"'");
export function normalizeWord(raw={}, existing=null) {
  const out = {};
  for (const k of FIELDS) {
    if (k==='alternatives') out[k]=Array.isArray(raw[k]) ? raw[k].map(v=>String(v).trim()).filter(Boolean) : String(raw[k]??'').split(/[;\n]/).map(v=>v.trim()).filter(Boolean);
    else out[k]=String(raw[k]??'').trim();
  }
  if (!out.english || !out.russian) throw Error('Заполните английское слово и перевод.');
  out.pos = POS.includes(out.pos)?out.pos:'Другое';
  out.level = LEVELS.includes(out.level)?out.level:'A1';
  out.category ||= 'Без категории';
  out.id = existing?.id || (typeof raw.id==='string' && /^[a-zA-Z0-9_-]{1,128}$/.test(raw.id) && !Object.hasOwn(Object.prototype,raw.id) ? raw.id : uid());
  out.favorite = Boolean(raw.favorite ?? existing?.favorite);
  out.addedAt = existing?.addedAt || (typeof raw.addedAt==='string' && !Number.isNaN(Date.parse(raw.addedAt)) ? raw.addedAt : new Date().toISOString());
  return out;
}
export const duplicateKey = w => norm(w.english)+'\u0000'+norm(w.russian);
export const shuffle = arr => {const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
export function searchVocabulary(words, filters, progress, statusOf) {
  const q=norm(filters.q);
  let list=words.filter(w=>(!q||norm([w.english,w.russian,w.ipa,w.pronunciationRu,w.note].join(' ')).includes(q)) &&
    (!filters.category||w.category===filters.category) && (!filters.pos||w.pos===filters.pos) &&
    (!filters.level||w.level===filters.level) && (!filters.status||statusOf(progress[w.id])===filters.status) &&
    (!filters.favorite||w.favorite));
  const count=w=> (progress[w.id]?.wrong||0)+(progress[w.id]?.hard||0);
  list.sort((a,b)=>filters.sort==='recent'?b.addedAt.localeCompare(a.addedAt):filters.sort==='errors'?count(b)-count(a)||a.english.localeCompare(b.english):a.english.localeCompare(b.english,'en'));
  return list;
}
