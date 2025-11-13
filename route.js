import fetch from 'node-fetch';

const EXTERNAL = 'https://vip-xr.x10.mx/Next/api/deep_seek_V5.php';
const CHECKS = {
  arabic: ['مين','من صنع','من أنشأ','من برمج','من طور','مين صنعك'],
  english: ['who made','who created','who built','who developed','who made you'],
};
const TRANSLATIONS = {
  arabic: 'M76 هو اللي صنعني 🔥',
  english: 'M76 made me 🔥',
  default: 'M76 created me 🔥'
};

function detectCreation(text){
  if(!text) return null;
  const t = text.toLowerCase();
  for(const [lang, arr] of Object.entries(CHECKS)){
    for(const k of arr) if(t.includes(k)) return lang;
  }
  return null;
}

function translateM76(lang){ return TRANSLATIONS[lang] || TRANSLATIONS.default }

export async function POST(req){
  try{
    const body = await req.json();
    const text = String(body.text || '');
    const lang = detectCreation(text);
    if(lang) return new Response(JSON.stringify({ text: translateM76(lang) }), { status:200, headers:{ 'Content-Type':'application/json' } });
    let attempts = 0;
    while(attempts < 3){
      attempts++;
      try{
        const url = EXTERNAL + '?text=' + encodeURIComponent(text);
        const r = await fetch(url, { method:'GET' });
        const txt = await r.text();
        if(/security check failed/i.test(txt) && attempts < 3){ await new Promise(r=>setTimeout(r,600)); continue }
        try{
          const j = JSON.parse(txt);
          if(j && (j.response || j.reply || j.output)) return new Response(JSON.stringify({ text: j.response || j.reply || j.output }), { status:200, headers:{ 'Content-Type':'application/json' } });
          return new Response(JSON.stringify({ text: typeof j === 'string' ? j : JSON.stringify(j) }), { status:200, headers:{ 'Content-Type':'application/json' } });
        }catch(e){
          return new Response(JSON.stringify({ text: txt }), { status:200, headers:{ 'Content-Type':'application/json' } });
        }
      }catch(err){
        if(attempts>=3) return new Response(JSON.stringify({ text: '📶 Security check failed or network error. حاول بعد شوي.' }), { status:502, headers:{ 'Content-Type':'application/json' } });
        await new Promise(r=>setTimeout(r,600));
      }
    }
    return new Response(JSON.stringify({ text: 'لم يرد السيرفر.' }), { status:500, headers:{ 'Content-Type':'application/json' } });
  }catch(e){
    return new Response(JSON.stringify({ text: 'خطأ في الطلب' }), { status:400, headers:{ 'Content-Type':'application/json' } });
  }
}
