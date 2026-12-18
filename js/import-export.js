import {FIELDS,LABELS,normalizeWord,duplicateKey,norm,uid} from './vocabulary.js?v=2';
export function parseDelimited(text,delimiter){
  text=text.replace(/^\uFEFF/,'');const rows=[];let row=[],field='',quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(c==='"'){
      if(quoted&&text[i+1]==='"'){field+='"';i++}
      else if(quoted)quoted=false;
      else if(!field)quoted=true;
      else field+=c;
    }else if(!quoted&&c===delimiter){row.push(field);field=''}
    else if(!quoted&&(c==='\r'||c==='\n')){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field);if(row.some(x=>x.trim()))rows.push(row);row=[];field=''}
    else field+=c;
  }
  if(quoted)throw Error('Не закрыта кавычка в CSV.');
  row.push(field);if(row.some(x=>x.trim()))rows.push(row);return rows;
}
const ALIASES={english:['english','en','word','английский','слово','английское слово'],russian:['russian','ru','translation','перевод','русский'],ipa:['ipa','transcription','транскрипция'],pronunciationRu:['pronunciationru','pronunciation ru','произношение','транслит','русская транскрипция'],pronunciationNote:['pronunciationnote','подсказка по произношению'],pos:['pos','partofspeech','part of speech','часть речи'],category:['category','категория'],level:['level','уровень'],example:['example','exampleen','пример'],exampleRu:['exampleru','example ru','перевод примера'],alternatives:['alternatives','acceptedanswers','альтернативы'],note:['note','notes','примечание']};
export function guessMapping(headers){
  return Object.fromEntries(FIELDS.map(k=>[k,headers.findIndex(h=>[...ALIASES[k],norm(LABELS[k])].includes(norm(h)))]));
}
export function parseImport(text,forceHeader=null){
  const t=text.trim().replace(/^\uFEFF/,'');
  if(!t)throw Error('Файл или текст пуст.');
  if(t[0]==='['||t[0]==='{'){
    const raw=JSON.parse(t);const list=Array.isArray(raw)?raw:Array.isArray(raw.words)?raw.words:null;
    if(!list||!list.length||!list.every(x=>x&&typeof x==='object'&&!Array.isArray(x)))throw Error('JSON должен содержать массив слов.');
    const headers=[...new Set(list.flatMap(Object.keys))];
    return {headers,rows:list.map(w=>headers.map(h=>Array.isArray(w[h])?w[h].join('; '):String(w[h]??''))),mapping:guessMapping(headers),isJson:true};
  }
  const separators=['\t',';',','];
  const parsed=separators.map(d=>{try{return parseDelimited(t,d)}catch{return []}});
  const score=rows=>rows.length&&rows[0].length>1?rows.filter(r=>r.length===rows[0].length).length/rows.length*10+Math.min(rows[0].length,20)/20:0;
  let rows=parsed.sort((a,b)=>score(b)-score(a))[0];
  if(!rows?.length||rows[0].length<2)throw Error('Нужны минимум два столбца: английский и перевод.');
  const first=guessMapping(rows[0]);const hasHeader=forceHeader??(first.english>=0||first.russian>=0);
  const width=Math.max(...rows.map(r=>r.length));
  const headers=hasHeader?Array.from({length:width},(_,i)=>rows[0][i]||'Столбец '+(i+1)):Array.from({length:width},(_,i)=>'Столбец '+(i+1));
  const mapping=hasHeader?guessMapping(headers):{...Object.fromEntries(FIELDS.map(k=>[k,-1])),english:0,russian:1};
  return {headers,rows:hasHeader?rows.slice(1):rows,mapping,hasHeader,isJson:false};
}
export function previewImport(parsed,mapping,existing,policy='skip'){
  if(mapping.english<0||mapping.russian<0||mapping.english===mapping.russian)throw Error('Сопоставьте разные столбцы для английского и перевода.');
  const result=[],map=new Map(existing.map(w=>[duplicateKey(w),w]));
  parsed.rows.forEach((row,index)=>{
    try{
      const raw=Object.fromEntries(FIELDS.filter(k=>mapping[k]>=0).map(k=>[k,row[mapping[k]]??'']));
      let w=normalizeWord(raw);const old=map.get(duplicateKey(w));
      let action=old?(policy==='update'?'update':'skip'):'add';
      if(old&&policy==='update')w=normalizeWord({...old,...raw},old);else if(!old)w.id=uid();
      if(action!=='skip')map.set(duplicateKey(w),w);
      result.push({index:index+1,word:w,action,error:''});
    }catch(e){result.push({index:index+1,action:'invalid',error:e.message,row})}
  });return result;
}
export function applyImport(entries,state){
  const map=new Map(state.words.map(w=>[w.id,w]));
  for(const e of entries)if(e.action==='add'||e.action==='update')map.set(e.word.id,e.word);
  state.words=[...map.values()];state.categories=[...new Set([...state.categories,...state.words.map(w=>w.category)])];
}
const csvCell=value=>'"'+String(Array.isArray(value)?value.join('; '):value??'').replace(/"/g,'""')+'"';
export function toCSV(words){return '\uFEFF'+FIELDS.map(csvCell).join(',')+'\r\n'+words.map(w=>FIELDS.map(k=>csvCell(w[k])).join(',')).join('\r\n')}
export function download(name,data,mime='application/json'){
  const url=URL.createObjectURL(new Blob([data],{type:mime}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
