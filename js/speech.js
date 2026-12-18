export const speechAvailable=()=>typeof window!=='undefined'&&'speechSynthesis' in window&&'SpeechSynthesisUtterance' in window;
export const englishVoices=()=>speechAvailable()?speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith('en')):[];
export function speak(text,settings,onError=()=>{}){
  if(!speechAvailable()){onError('Браузер не поддерживает синтез речи.');return false}
  if(!text)return false;
  try{
    speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);
    const voices=englishVoices();const voice=voices.find(v=>v.voiceURI===settings.voice)||voices.find(v=>v.lang==='en-GB')||voices[0];
    if(voice)u.voice=voice;u.lang=voice?.lang||'en-GB';u.rate=settings.speechRate;
    u.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))onError('Не удалось воспроизвести речь. Проверьте настройки браузера.')};speechSynthesis.speak(u);return true;
  }catch(e){onError('Не удалось воспроизвести речь: '+e.message);return false}
}
