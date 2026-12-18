import {writeFileSync} from 'node:fs';
const pos={v:'Глагол',n:'Существительное',a:'Прилагательное',d:'Наречие',q:'Вопросительное слово',e:'Выражение'};
const groups=[
['Основные глаголы','A1',`
be|быть|biː|v|I want to be here.|Я хочу быть здесь.
have|иметь; у меня есть|hæv|v|I have a reservation.|У меня есть бронь.
do|делать|duː|v|What can we do today?|Что мы можем сделать сегодня?
go|идти; ехать|ɡəʊ|v|Let's go to the beach.|Пойдём на пляж.
come|приходить; приезжать|kʌm|v|Can you come here?|Можете подойти сюда?
get|получать; добираться|ɡet|v|How do we get there?|Как нам туда добраться?
want|хотеть|wɒnt|v|I want some water.|Я хочу воды.
need|нуждаться; нужно|niːd|v|We need two towels.|Нам нужны два полотенца.
like|нравиться|laɪk|v|I like this hotel.|Мне нравится этот отель.
know|знать|nəʊ|v|Do you know the way?|Вы знаете дорогу?
understand|понимать|ˌʌndəˈstænd|v|I don't understand.|Я не понимаю.
speak|говорить|spiːk|v|Do you speak English?|Вы говорите по-английски?
say|сказать|seɪ|v|Can you say that again?|Можете сказать это ещё раз?
ask|спрашивать|ɑːsk|v|Can I ask a question?|Могу я задать вопрос?
tell|рассказывать; сообщать|tel|v|Please tell me the price.|Пожалуйста, скажите мне цену.
take|брать; взять|teɪk|v|Can I take this bag?|Могу я взять эту сумку?
give|давать|ɡɪv|v|Please give me the menu.|Дайте мне меню, пожалуйста.
make|делать; создавать|meɪk|v|Can you make a cocktail?|Можете приготовить коктейль?
buy|покупать|baɪ|v|Where can I buy tickets?|Где купить билеты?
pay|платить|peɪ|v|Can I pay by card?|Могу оплатить картой?
wait|ждать|weɪt|v|We can wait here.|Мы можем подождать здесь.
find|находить|faɪnd|v|I can't find my passport.|Я не могу найти паспорт.
help|помогать|help|v|Can you help me?|Можете мне помочь?
book|бронировать|bʊk|v|I'd like to book a trip.|Я хотел бы забронировать поездку.|reserve
order|заказывать|ˈɔːdə|v|Can we order now?|Можем мы сейчас заказать?
`],
['Вопросительные слова','A1',`
what|что; какой|wɒt|q|What is this?|Что это?
where|где; куда|weə|q|Where is the restaurant?|Где ресторан?
when|когда|wen|q|When does it start?|Когда это начинается?
who|кто|huː|q|Who can help us?|Кто может нам помочь?
why|почему|waɪ|q|Why is it closed?|Почему закрыто?
how|как|haʊ|q|How does it work?|Как это работает?
how much|сколько (о цене или количестве)|haʊ mʌtʃ|q|How much is this?|Сколько это стоит?
how many|сколько (исчисляемое количество)|haʊ ˈmeni|q|How many people are there?|Сколько там человек?
`],
['Общение и вежливость','A1',`
hello|здравствуйте; привет|həˈləʊ|e|Hello, how are you?|Здравствуйте, как дела?
good morning|доброе утро|ɡʊd ˈmɔːnɪŋ|e|Good morning, can we check in?|Доброе утро, можем заселиться?
please|пожалуйста (просьба)|pliːz|d|Two coffees, please.|Два кофе, пожалуйста.
thank you|спасибо|ˈθæŋk juː|e|Thank you for your help.|Спасибо за помощь.|thanks
you're welcome|пожалуйста (в ответ на спасибо)|jɔː ˈwelkəm|e|You're welcome!|Пожалуйста!
excuse me|извините (обращение)|ɪkˈskjuːz miː|e|Excuse me, where is the lift?|Извините, где лифт?
sorry|извините; простите|ˈsɒri|e|Sorry, I'm late.|Извините, я опоздал.
yes|да|jes|e|Yes, that's right.|Да, всё верно.
no|нет|nəʊ|e|No, thank you.|Нет, спасибо.
of course|конечно|əv ˈkɔːs|e|Of course, no problem.|Конечно, без проблем.
could you repeat that?|не могли бы вы повторить?|kʊd juː rɪˈpiːt ðæt|e|Could you repeat that, please?|Не могли бы вы повторить, пожалуйста?
I don't know|я не знаю|aɪ dəʊnt nəʊ|e|I'm sorry, I don't know.|Извините, я не знаю.
`],
['Аэропорт','A2',`
airport|аэропорт|ˈeəpɔːt|n|We are at the airport.|Мы в аэропорту.
passport|паспорт|ˈpɑːspɔːt|n|Here is my passport.|Вот мой паспорт.
boarding pass|посадочный талон|ˈbɔːdɪŋ pɑːs|n|Where is my boarding pass?|Где мой посадочный талон?
check-in desk|стойка регистрации|ˈtʃek ɪn desk|n|Where is the check-in desk?|Где стойка регистрации?
departure|вылет; отправление|dɪˈpɑːtʃə|n|What time is departure?|Во сколько вылет?
arrival|прибытие|əˈraɪvəl|n|Where is the arrivals hall?|Где зал прилёта?
gate|выход на посадку|ɡeɪt|n|Which gate do we need?|Какой выход нам нужен?
security check|досмотр безопасности|sɪˈkjʊərəti tʃek|n|We need to go through security.|Нам нужно пройти досмотр.
transfer|пересадка; трансфер|ˈtrænsfɜː|n|Where is the transfer desk?|Где стойка трансфера?
delay|задержка|dɪˈleɪ|n|There is a two-hour delay.|Задержка на два часа.
`],
['Перелёт и багаж','A2',`
flight|рейс; перелёт|flaɪt|n|Our flight is to Malé.|Наш рейс в Мале.
plane|самолёт|pleɪn|n|The plane is ready.|Самолёт готов.
seat|место; сиденье|siːt|n|Can I change my seat?|Могу я поменять место?
window seat|место у окна|ˈwɪndəʊ siːt|n|I'd like a window seat.|Я хотел бы место у окна.
aisle seat|место у прохода|aɪl siːt|n|Is there an aisle seat?|Есть место у прохода?
luggage|багаж|ˈlʌɡɪdʒ|n|Where is my luggage?|Где мой багаж?|baggage
suitcase|чемодан|ˈsuːtkeɪs|n|This is my suitcase.|Это мой чемодан.
hand luggage|ручная кладь|hænd ˈlʌɡɪdʒ|n|Is hand luggage included?|Ручная кладь включена?|carry-on baggage
connecting flight|стыковочный рейс|kəˈnektɪŋ flaɪt|n|We have a connecting flight.|У нас стыковочный рейс.
baggage claim|выдача багажа|ˈbæɡɪdʒ kleɪm|n|Where is baggage claim?|Где выдача багажа?
`],
['Отель','A2',`
hotel|отель|həʊˈtel|n|We are going to the hotel.|Мы едем в отель.
reservation|бронирование; бронь|ˌrezəˈveɪʃən|n|I have a reservation.|У меня есть бронь.|booking
room|номер; комната|ruːm|n|Is our room ready?|Наш номер готов?
villa|вилла|ˈvɪlə|n|We booked a beach villa.|Мы забронировали пляжную виллу.
reception|стойка регистрации отеля|rɪˈsepʃən|n|Please call reception.|Позвоните на ресепшен, пожалуйста.
check in|заселиться; зарегистрироваться|tʃek ɪn|v|Can we check in now?|Можем заселиться сейчас?
check out|выселиться|tʃek aʊt|v|When do we check out?|Когда нам выселяться?
key|ключ|kiː|n|Here is your room key.|Вот ключ от вашего номера.
towel|полотенце|ˈtaʊəl|n|Can we have fresh towels?|Можно нам чистые полотенца?
air conditioning|кондиционер|ˈeə kənˌdɪʃənɪŋ|n|The air conditioning isn't working.|Кондиционер не работает.
swimming pool|бассейн|ˈswɪmɪŋ puːl|n|Where is the swimming pool?|Где бассейн?
all inclusive|всё включено|ɔːl ɪnˈkluːsɪv|e|Is it all inclusive?|Это входит в «всё включено»?
housekeeping|уборка номера|ˈhaʊskiːpɪŋ|n|Can we call housekeeping?|Можно вызвать уборку?
`],
['Ресторан и бар','A1',`
menu|меню|ˈmenjuː|n|May I see the menu?|Можно посмотреть меню?
breakfast|завтрак|ˈbrekfəst|n|What time is breakfast?|Во сколько завтрак?
lunch|обед|lʌntʃ|n|Let's have lunch.|Давай пообедаем.
dinner|ужин|ˈdɪnə|n|We booked dinner for two.|Мы забронировали ужин на двоих.
water|вода|ˈwɔːtə|n|Still water, please.|Воду без газа, пожалуйста.
drink|напиток|drɪŋk|n|Would you like a drink?|Хотите напиток?
cocktail|коктейль|ˈkɒkteɪl|n|Can you recommend a cocktail?|Можете порекомендовать коктейль?
ice|лёд|aɪs|n|No ice, please.|Без льда, пожалуйста.
sweet|сладкий|swiːt|a|Is this drink sweet?|Этот напиток сладкий?
spicy|острый (о еде)|ˈspaɪsi|a|Is this dish spicy?|Это блюдо острое?
fish|рыба|fɪʃ|n|I'd like the fish.|Я хотел бы рыбу.
chicken|курица|ˈtʃɪkɪn|n|Do you have chicken?|У вас есть курица?
vegetables|овощи|ˈvedʒtəbəlz|n|Can I have some vegetables?|Можно мне овощей?
bill|счёт (в ресторане)|bɪl|n|Could we have the bill, please?|Можно нам счёт, пожалуйста?|check
included|включено|ɪnˈkluːdɪd|a|Is this drink included?|Этот напиток включён?
`],
['Деньги и оплата','A2',`
money|деньги|ˈmʌni|n|I need some money.|Мне нужны деньги.
cash|наличные|kæʃ|n|Can I pay in cash?|Могу оплатить наличными?
card|карта (банковская)|kɑːd|n|Do you accept cards?|Вы принимаете карты?
price|цена|praɪs|n|What is the price?|Какая цена?
cost|стоить; стоимость|kɒst|v|How much does it cost?|Сколько это стоит?
receipt|чек; квитанция|rɪˈsiːt|n|Can I have a receipt?|Можно чек?
change|сдача|tʃeɪndʒ|n|Keep the change.|Оставьте сдачу себе.
refund|возврат денег|ˈriːfʌnd|n|Can I get a refund?|Могу получить возврат?
exchange rate|обменный курс|ɪksˈtʃeɪndʒ reɪt|n|What is the exchange rate?|Какой обменный курс?
`],
['Время и направления','A1',`
today|сегодня|təˈdeɪ|d|Can we go today?|Можем поехать сегодня?
tomorrow|завтра|təˈmɒrəʊ|d|See you tomorrow.|До завтра.
now|сейчас|naʊ|d|Can we leave now?|Можем отправиться сейчас?
later|позже|ˈleɪtə|d|I'll come back later.|Я вернусь позже.
hour|час|aʊə|n|It takes one hour.|Это занимает один час.
minute|минута|ˈmɪnɪt|n|Wait a minute, please.|Подождите минуту, пожалуйста.
left|налево; левый|left|d|Turn left here.|Поверните здесь налево.
right|направо; правый|raɪt|d|Turn right at the bar.|Поверните направо у бара.
straight ahead|прямо|streɪt əˈhed|e|Go straight ahead.|Идите прямо.
near|рядом; близко|nɪə|d|Is the beach near?|Пляж рядом?
`],
['Транспорт','A1',`
taxi|такси|ˈtæksi|n|Can you call a taxi?|Можете вызвать такси?
bus|автобус|bʌs|n|Where is the bus stop?|Где автобусная остановка?
boat|лодка; катер|bəʊt|n|The boat leaves at nine.|Катер отправляется в девять.
speedboat|скоростной катер|ˈspiːdbəʊt|n|We are taking a speedboat.|Мы едем на скоростном катере.
ticket|билет|ˈtɪkɪt|n|Two tickets, please.|Два билета, пожалуйста.
station|станция; вокзал|ˈsteɪʃən|n|Where is the station?|Где вокзал?
driver|водитель|ˈdraɪvə|n|Our driver is waiting.|Наш водитель ждёт.
stop|остановка; остановиться|stɒp|n|Is this our stop?|Это наша остановка?
destination|место назначения|ˌdestɪˈneɪʃən|n|What is your destination?|Куда вы направляетесь?
`],
['Пляж и развлечения','A2',`
beach|пляж|biːtʃ|n|Let's go to the beach.|Пойдём на пляж.
sea|море|siː|n|Is the sea warm?|Море тёплое?
sand|песок|sænd|n|The sand is white.|Песок белый.
reef|риф|riːf|n|Is there a house reef?|Есть домашний риф?
snorkelling|снорклинг; плавание с маской|ˈsnɔːkəlɪŋ|n|We want to go snorkelling.|Мы хотим поплавать с маской.|snorkeling
diving|дайвинг|ˈdaɪvɪŋ|n|Do you offer diving?|У вас есть дайвинг?
mask|маска|mɑːsk|n|Can I rent a mask?|Можно арендовать маску?
fins|ласты|fɪnz|n|I need a pair of fins.|Мне нужны ласты.
sunset|закат|ˈsʌnset|n|What time is sunset?|Во сколько закат?
sun cream|солнцезащитный крем|sʌn kriːm|n|I need some sun cream.|Мне нужен солнцезащитный крем.|sunscreen
`],
['Экскурсии','A2',`
trip|поездка; экскурсия|trɪp|n|How long is the trip?|Сколько длится поездка?
tour|тур; экскурсия|tʊə|n|Is the tour available tomorrow?|Экскурсия доступна завтра?
guide|гид|ɡaɪd|n|Our guide speaks English.|Наш гид говорит по-английски.
fishing|рыбалка|ˈfɪʃɪŋ|n|Do you offer fishing trips?|Вы предлагаете рыбалку?
turtle|черепаха|ˈtɜːtəl|n|Can we see turtles here?|Здесь можно увидеть черепах?
equipment|оборудование; снаряжение|ɪˈkwɪpmənt|n|Is equipment included?|Снаряжение включено?
weather|погода|ˈweðə|n|What if the weather is bad?|А если погода будет плохой?
cancel|отменять|ˈkænsəl|v|Can we cancel the trip?|Можем отменить поездку?
available|доступный; свободный|əˈveɪləbəl|a|Is this tour available?|Эта экскурсия доступна?
`],
['Здоровье и безопасность','A2',`
doctor|врач|ˈdɒktə|n|I need a doctor.|Мне нужен врач.
pharmacy|аптека|ˈfɑːməsi|n|Where is the pharmacy?|Где аптека?
medicine|лекарство|ˈmedsən|n|I need my medicine.|Мне нужно моё лекарство.
pain|боль|peɪn|n|I have pain in my ear.|У меня болит ухо.
allergy|аллергия|ˈælədʒi|n|I have a food allergy.|У меня пищевая аллергия.
emergency|чрезвычайная ситуация|ɪˈmɜːdʒənsi|n|This is an emergency.|Это экстренная ситуация.
insurance|страховка|ɪnˈʃʊərəns|n|I have travel insurance.|У меня есть туристическая страховка.
safe|безопасный|seɪf|a|Is it safe to swim here?|Здесь безопасно плавать?
dangerous|опасный|ˈdeɪndʒərəs|a|Is this fish dangerous?|Эта рыба опасная?
feel sick|плохо себя чувствовать|fiːl sɪk|e|I feel sick.|Я плохо себя чувствую.
`]
];
const words=groups.flatMap(([category,level,lines])=>lines.trim().split('\n').map(line=>{
  const [english,russian,ipa,p,example,exampleRu,alt='']=line.split('|');
  return {english,russian,ipa:'/'+ipa+'/',pos:pos[p],category,level,example,exampleRu,alternatives:alt?alt.split(';'):[],note:''};
})).map((w,i)=>({id:'travel-'+String(i+1).padStart(3,'0'),...w,favorite:false}));
if(words.length!==150) throw Error('Expected 150, got '+words.length);
if(words.some(w=>!w.english||!w.russian||!w.ipa||!w.pos||!w.example||!w.exampleRu))throw Error('Missing data');
writeFileSync(new URL('./vocabulary.json',import.meta.url),JSON.stringify(words,null,2)+'\n','utf8');
console.log(words.length+' entries');
