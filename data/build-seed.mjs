import {readFileSync, writeFileSync} from 'node:fs';
const path = new URL('./vocabulary.json', import.meta.url);
const words = JSON.parse(readFileSync(path, 'utf8'));
if (!Array.isArray(words) || !words.length) throw Error('Empty starter vocabulary');
const keys = words.map(w=>JSON.stringify([w.english.toLowerCase(),w.russian.toLowerCase()]));
if (new Set(words.map(w=>w.id)).size !== words.length || new Set(keys).size !== words.length) throw Error('Duplicate starter card');
for (const w of words) for (const k of ['english','russian','ipa','pronunciationRu','category','example','exampleRu']) if (!w[k]) throw Error('Missing '+k+' for '+w.id);
writeFileSync(path, JSON.stringify(words,null,2)+'\n', 'utf8');
console.log(words.length+' entries validated; stable IDs preserved');
