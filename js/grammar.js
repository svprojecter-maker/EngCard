// A static grammar reference; no learning data is written or modified.
const cell=(formula,example,translation)=>({formula,example,translation});
export const PERIODS=['Прошлое (Past)','Настоящее (Present)','Будущее (Future)'];
export const FORMS=['Утверждение','Отрицание','Вопрос'];
export const TENSES=[
  {
    id:'simple',title:'Simple',subtitle:'Факты, привычки, завершённые действия и прогнозы',
    rows:[
      [
        cell('S + V2 (-ed или 2-я форма)','I booked a room.','Я забронировал номер.'),
        cell('S + V1 (he/she/it: V1 + -s/-es)','She books a room.','Она бронирует номер.'),
        cell('S + will + V1','I will book a room.','Я забронирую номер.')
      ],
      [
        cell('S + did not + V1','I did not book a room.','Я не забронировал номер.'),
        cell('S + do/does not + V1','She does not book a room.','Она не бронирует номер.'),
        cell('S + will not + V1','I will not book a room.','Я не забронирую номер.')
      ],
      [
        cell('Did + S + V1?','Did you book a room?','Ты забронировал номер?'),
        cell('Do/Does + S + V1?','Does she book a room?','Она бронирует номер?'),
        cell('Will + S + V1?','Will you book a room?','Ты забронируешь номер?')
      ]
    ],
    note:'do — I/you/we/they; does — he/she/it. После do, does, did и will — V1 без −s и −ed.'
  },
  {
    id:'be',title:'To be',subtitle:'Быть, находиться, являться — особый случай Simple',
    rows:[
      [
        cell('S + was/were','I was at the hotel.','Я был в отеле.'),
        cell('S + am/is/are','I am at the hotel.','Я в отеле.'),
        cell('S + will be','I will be at the hotel.','Я буду в отеле.')
      ],
      [
        cell('S + was/were + not','I was not at the hotel.','Я не был в отеле.'),
        cell('S + am/is/are + not','I am not at the hotel.','Я не в отеле.'),
        cell('S + will not be','I will not be at the hotel.','Я не буду в отеле.')
      ],
      [
        cell('Was/Were + S?','Were you at the hotel?','Ты был в отеле?'),
        cell('Am/Is/Are + S?','Are you at the hotel?','Ты в отеле?'),
        cell('Will + S + be?','Will you be at the hotel?','Ты будешь в отеле?')
      ]
    ],
    note:'am — I; is — he/she/it; are — you/we/they. was — I/he/she/it; were — you/we/they. Do/does/did здесь не нужны.'
  },
  {
    id:'continuous',title:'Continuous',subtitle:'Действие в процессе в определённый момент',
    rows:[
      [
        cell('S + was/were + V-ing','I was waiting at 10.','Я ждал в 10 часов.'),
        cell('S + am/is/are + V-ing','I am waiting now.','Я сейчас жду.'),
        cell('S + will be + V-ing','I will be waiting at 10.','Я буду ждать в 10 часов.')
      ],
      [
        cell('S + was/were + not + V-ing','I was not waiting at 10.','Я не ждал в 10 часов.'),
        cell('S + am/is/are + not + V-ing','I am not waiting now.','Я сейчас не жду.'),
        cell('S + will not be + V-ing','I will not be waiting at 10.','Я не буду ждать в 10 часов.')
      ],
      [
        cell('Was/Were + S + V-ing?','Were you waiting at 10?','Ты ждал в 10 часов?'),
        cell('Am/Is/Are + S + V-ing?','Are you waiting now?','Ты сейчас ждёшь?'),
        cell('Will + S + be + V-ing?','Will you be waiting at 10?','Ты будешь ждать в 10 часов?')
      ]
    ],
    note:'was/were + V-ing — Past Continuous. Не was + V-ed. Глаголы состояния (know, want, need) обычно не употребляются в Continuous в своём основном значении.'
  },
  {
    id:'perfect',title:'Perfect',subtitle:'Результат, опыт или действие к определённому моменту',
    rows:[
      [
        cell('S + had + V3','I had packed before we left.','Я собрал вещи до нашего отъезда.'),
        cell('S + have/has + V3','I have packed my bag.','Я уже собрал сумку.'),
        cell('S + will have + V3','I will have packed by noon.','К полудню я соберу вещи.')
      ],
      [
        cell('S + had not + V3','I had not packed before we left.','Я не собрал вещи до нашего отъезда.'),
        cell('S + have/has not + V3','I have not packed my bag yet.','Я ещё не собрал сумку.'),
        cell('S + will not have + V3','I will not have packed by noon.','К полудню я не соберу вещи.')
      ],
      [
        cell('Had + S + V3?','Had you packed before we left?','Ты собрал вещи до нашего отъезда?'),
        cell('Have/Has + S + V3?','Have you packed your bag?','Ты уже собрал сумку?'),
        cell('Will + S + have + V3?','Will you have packed by noon?','Ты соберёшь вещи к полудню?')
      ]
    ],
    note:'have — I/you/we/they; has — he/she/it. Present Perfect связан с настоящим; при указании завершённого времени (yesterday, last week) обычно используется Past Simple.'
  },
  {
    id:'perfect-continuous',title:'Perfect Continuous',subtitle:'Длительность процесса к определённому моменту',
    rows:[
      [
        cell('S + had been + V-ing','I had been waiting for an hour before the bus came.','Я ждал час до приезда автобуса.'),
        cell('S + have/has been + V-ing','I have been waiting for an hour.','Я жду уже час.'),
        cell('S + will have been + V-ing','By noon I will have been waiting for an hour.','К полудню я буду ждать уже час.')
      ],
      [
        cell('S + had not been + V-ing','I had not been waiting long.','Я ждал недолго (к тому моменту).'),
        cell('S + have/has not been + V-ing','I have not been waiting long.','Я жду недолго.'),
        cell('S + will not have been + V-ing','By noon I will not have been waiting long.','К полудню я ещё не буду ждать долго.')
      ],
      [
        cell('Had + S + been + V-ing?','Had you been waiting long?','Ты долго ждал к тому моменту?'),
        cell('Have/Has + S + been + V-ing?','Have you been waiting long?','Ты давно ждёшь?'),
        cell('Will + S + have been + V-ing?','Will you have been waiting long by noon?','К полудню ты уже долго будешь ждать?')
      ]
    ],
    note:'for + период (for two hours), since + начало (since Monday). Эта группа нужна реже в туристическом общении; Future Perfect Continuous особенно редко.'
  }
];
export const NUMBER_ROWS=[
  ['0–12','Учить отдельно.','zero, one, two, three, four, five, six, seven, eight, nine, ten, eleven, twelve'],
  ['13–19','Окончание −teen. Несколько основ меняются.','13 thirteen, 14 fourteen, 15 fifteen, 16 sixteen, 17 seventeen, 18 eighteen, 19 nineteen'],
  ['20–90','Круглые десятки: окончание −ty.','20 twenty, 30 thirty, 40 forty, 50 fifty, 60 sixty, 70 seventy, 80 eighty, 90 ninety'],
  ['21–99','Десятки + дефис + единицы.','21 twenty-one; 48 forty-eight; 99 ninety-nine'],
  ['100–999','Число + hundred; перед остатком в британском английском — and.','100 one hundred / a hundred; 105 one hundred and five; 325 three hundred and twenty-five'],
  ['1,000–999,999','Число тысяч + thousand + остаток.','1,005 one thousand and five; 2,350 two thousand three hundred and fifty'],
  ['1,000,000 и больше','Число + million / billion, затем остаток.','2,000,000 two million; 1,000,000,000 one billion'],
  ['Дроби и цены','point + цифры по отдельности; цены можно назвать с dollars/cents.','3.75 three point seven five; $85.50 eighty-five dollars and fifty cents'],
  ['Порядковые (какой по счёту?)','first, second, third; обычно −th. В составных меняется последнее слово.','1st first; 2nd second; 3rd third; 5th fifth; 9th ninth; 12th twelfth; 20th twentieth; 21st twenty-first']
];
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function tenseTable(group){
  const heading='grammar-'+group.id;
  return `<section class="card grammar-section" id="${heading}" aria-labelledby="${heading}-title"><div class="grammar-section-head"><h2 id="${heading}-title">${esc(group.title)}</h2><p>${esc(group.subtitle)}</p></div>
    <div class="grammar-wrap grammar-tense-wrap" role="region" aria-labelledby="${heading}-title" tabindex="0"><table class="grammar-table tense-table">
      <thead><tr><th scope="col">Тип фразы</th>${PERIODS.map(p=>`<th scope="col">${esc(p)}</th>`).join('')}</tr></thead>
      <tbody>${group.rows.map((row,i)=>`<tr><th scope="row">${FORMS[i]}</th>${row.map(c=>`<td><div class="grammar-formula">${esc(c.formula)}</div><div class="grammar-example">${esc(c.example)}</div><small>${esc(c.translation)}</small></td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="grammar-note">${esc(group.note)}</div></section>`;
}
function numbersTable(){
  return `<section class="card grammar-section" id="grammar-numbers" aria-labelledby="grammar-numbers-title"><div class="grammar-section-head"><h2 id="grammar-numbers-title">Числительные</h2><p>Количество, цены и порядковые номера</p></div>
   <div class="grammar-wrap grammar-number-wrap" role="region" aria-labelledby="grammar-numbers-title" tabindex="0"><table class="grammar-table number-table"><thead><tr><th scope="col">Числа</th><th scope="col">Правило</th><th scope="col">Примеры</th></tr></thead>
   <tbody>${NUMBER_ROWS.map(([label,rule,example])=>`<tr><th scope="row">${esc(label)}</th><td>${esc(rule)}</td><td class="grammar-number-example">${esc(example)}</td></tr>`).join('')}</tbody></table></div>
   <div class="grammar-note">После конкретного числа hundred, thousand, million и billion не получают −s: two hundred, five thousand. В американском английском and в целых числах часто опускают.</div></section>`;
}
export function grammarView(){
 return `<div class="grammar-page stack">
  <div class="grammar-intro card">
    <p>Для путешествия начни с <strong>Simple</strong>, <strong>to be</strong> и <strong>Continuous</strong>. Остальные формы можно осваивать постепенно.</p>
    <div class="grammar-jumps" aria-label="Разделы памятки">${[...TENSES,{id:'numbers',title:'Числительные'}].map(g=>`<button type="button" class="btn small" data-grammar-jump="grammar-${g.id}">${esc(g.title)}</button>`).join('')}</div>
    <div class="grammar-legend"><div><strong>S</strong> — подлежащее: I, you, he, she, it, we, they.</div><div><strong>V1</strong> — начальная форма: go, work.</div><div><strong>V2</strong> — прошедшая: went, worked.</div><div><strong>V3</strong> — причастие: gone, worked.</div><div><strong>V-ing</strong> — форма с −ing: going, working.</div></div>
    <div class="grammar-note"><strong>Окончания:</strong> −s/−es с he/she/it в Present Simple (works, watches, studies; has); −ed у правильных V2/V3 (worked, studied, stopped); −ing (working, making, swimming). Неправильные формы учат отдельно (go → went → gone).</div>
    <div class="grammar-note"><strong>Вопросительное слово:</strong> обычно перед формулой вопроса: Where are you going? What did you order? Исключение — вопрос к подлежащему: Who called? <strong>Сокращения:</strong> don't, doesn't, didn't, isn't, aren't, wasn't, weren't, won't, haven't, hasn't, hadn't.</div>
    <p class="grammar-mobile-hint">На телефоне сдвигай таблицы влево или вправо, чтобы увидеть остальные столбцы.</p>
  </div>
  ${TENSES.map(tenseTable).join('')}
  <section class="card grammar-section grammar-extra"><h2>Ещё одна полезная форма будущего</h2><p><strong>be going to + V1</strong> — намерение или план.</p><p>We are going to swim. — Мы собираемся плавать.</p><p>We are not going to swim. — Мы не собираемся плавать.</p><p>Are you going to swim? — Ты собираешься плавать?</p></section>
  ${numbersTable()}
 </div>`;
}
