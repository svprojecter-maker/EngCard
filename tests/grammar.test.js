import assert from 'node:assert/strict';
import test from 'node:test';
import {TENSES,PERIODS,FORMS,NUMBER_ROWS,grammarView} from '../js/grammar.js';
test('all twelve tense forms plus to be have three periods and three sentence types',()=>{
  assert.equal(PERIODS.length,3);assert.equal(FORMS.length,3);assert.deepEqual(TENSES.map(t=>t.id),['simple','be','continuous','perfect','perfect-continuous']);
  for(const tense of TENSES){
    assert.equal(tense.rows.length,3);
    for(const row of tense.rows){
      assert.equal(row.length,3);
      for(const cell of row) for(const field of ['formula','example','translation'])assert.ok(cell[field]);
    }
    assert(tense.rows[2].every(c=>c.formula.endsWith('?')&&c.example.endsWith('?')));
  }
});
test('grammar contains a numbers reference and all section jump targets',()=>{
  const html=grammarView();
  assert.equal(NUMBER_ROWS.length,9);
  assert(NUMBER_ROWS.some(r=>r[2].includes('forty')));
  assert(NUMBER_ROWS.some(r=>r[2].includes('twenty-first')));
  assert.equal((html.match(/<table /g)||[]).length,6);
  for(const group of [...TENSES,{id:'numbers'}]){
    assert(html.includes('id="grammar-'+group.id+'"'));
    assert(html.includes('data-grammar-jump="grammar-'+group.id+'"'));
  }
});
