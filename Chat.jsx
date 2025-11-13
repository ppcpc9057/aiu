'use client'
import { useState, useRef, useEffect } from 'react'

const LANG_KEYWORDS = {
  arabic: ['مين', 'من صنع', 'من أنشأ', 'من برمج', 'من طور', 'مين صنعك'],
  english: ['who made', 'who created', 'who built', 'who developed', 'who made you'],
  default: []
}

const TRANSLATIONS = {
  arabic: 'M76 هو اللي صنعني 🔥',
  english: 'M76 made me 🔥',
  default: 'M76 created me 🔥'
}

function detectCreationQuestion(text){
  const lower = (text||'').toLowerCase()
  for(const [lang, keys] of Object.entries(LANG_KEYWORDS)){
    for(const k of keys) if(lower.includes(k)) return lang
  }
  return null
}

function parseResponseOrder(text){
  const parts = []
  if(!text) return parts
  const fenceRe = /``` *([a-zA-Z0-9.+#-]*)\n([\s\S]*?)```/g
  let lastIndex = 0, m
  while((m = fenceRe.exec(text)) !== null){
    const before = text.slice(lastIndex, m.index)
    if(before && before.trim()) parts.push({type:'text', content: before.trim()})
    const lang = m[1] ? m[1].toLowerCase() : 'text'
    parts.push({type:'code', lang, content: m[2].replace(/\r\n/g,'\n')})
    lastIndex = fenceRe.lastIndex
  }
  const rest = text.slice(lastIndex)
  if(rest && rest.trim()) parts.push({type:'text', content: rest.trim()})
  return parts
}

// fallback heuristics: split HTML/CSS/JS blocks while preserving order (simple heuristics)
function heuristicParts(text){
  const parts = []
  let remaining = text
  const htmlRe = /<([a-zA-Z]+)[\s\S]*?>[\s\S]*?<\/\1>/
  const htmlMatch = remaining.match(htmlRe)
  if(htmlMatch){
    const idx = remaining.indexOf(htmlMatch[0])
    const before = remaining.slice(0, idx)
    if(before && before.trim()) parts.push({type:'text', content: before.trim()})
    parts.push({type:'code', lang:'html', content: htmlMatch[0]})
    remaining = remaining.slice(idx + htmlMatch[0].length)
  }
  // css block
  const cssRe = /[.#\w\s>~,:()'\["-]*\{[\s\S]*?\}/
  const cssMatch = remaining.match(cssRe)
  if(cssMatch){
    const idx = remaining.indexOf(cssMatch[0])
    const before = remaining.slice(0, idx)
    if(before && before.trim()) parts.push({type:'text', content: before.trim()})
    parts.push({type:'code', lang:'css', content: cssMatch[0]})
    remaining = remaining.slice(idx + cssMatch[0].length)
  }
  if(remaining && remaining.trim()) parts.push({type:'text', content: remaining.trim()})
  return parts
}

export default function Chat(){
  const [messages, setMessages] = useState([]) // {role:'user'|'ai', parts?:[], text?:string}
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const boxRef = useRef(null)

  useEffect(()=>{ if(window.hljs) setTimeout(()=>window.hljs.highlightAll(),150) },[messages])

  function copyText(txt, btn){
    if(!txt) return
    navigator.clipboard.writeText(txt).then(()=>{
      const orig = btn.innerText
      btn.innerText = '✅ تم النسخ'
      setTimeout(()=> btn.innerText = orig, 1400)
    }).catch(()=>{
      btn.innerText = 'خطأ'
      setTimeout(()=> btn.innerText = 'نسخ', 1400)
    })
  }

  async function send(){
    const text = input.trim(); if(!text || sending) return
    setSending(true)
    // append user
    setMessages(prev=> [...prev, {role:'user', text}])
    setInput('')
    // placeholder ai
    setMessages(prev=> [...prev, {role:'ai', parts:[{type:'text', content:'جاري التفكير...'}], temp:true}])
    if(detectCreationQuestion(text)){
      const lang = detectCreationQuestion(text)
      const reply = TRANSLATIONS[lang] || TRANSLATIONS.default
      setMessages(prev=> { const c=[...prev]; c[c.length-1] = {role:'ai', parts:[{type:'text', content:reply}]}; return c })
      setSending(false); return
    }
    try{
      const res = await fetch('/api/chat', { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify({ text }) })
      const j = await res.json()
      const reply = j?.text || j?.reply || String(j)
      let parts = parseResponseOrder(reply)
      if(parts.length === 0) parts = heuristicParts(reply)
      // sanitize simple: replace leading/trailing newlines in text parts
      parts = parts.map(p => p.type === 'text' ? ({...p, content: p.content.trim()}) : p)
      setMessages(prev=> { const c=[...prev]; c[c.length-1] = {role:'ai', parts}; return c })
      setTimeout(()=>{ if(window.hljs) window.hljs.highlightAll() },120)
    }catch(e){
      setMessages(prev=> { const c=[...prev]; c[c.length-1] = {role:'ai', parts:[{type:'text', content:'📶 واجهت مشكلة بسيطة بالاتصال، جرب ترسل الرسالة مرة ثانية.'}]}; return c })
    }finally{
      setSending(false); if(boxRef.current) boxRef.current.scrollTop = boxRef.current.scrollHeight
    }
  }

  return (
    <div style={{display:'flex',flexDirection:'column',height:'100%'}}>
      <div ref={boxRef} style={{flex:1,overflow:'auto',padding:14,display:'flex',flexDirection:'column',gap:12}} className="chat">
        {messages.map((m,i)=> (
          <div key={i} className={`message ${m.role==='user' ? 'user':'ai'}`}>
            {m.role!=='user' ? <div className="avatar">AI</div>: null}
            <div className="bubble">
              {m.parts ? m.parts.map((p,pi)=> (
                p.type === 'text' ? (
                  <div key={pi} className="plain-text">{p.content}</div>
                ) : (
                  <div key={pi} className="code-section">
                    <div className="code-header">
                      <div className="lang-label">{(p.lang||'text').toUpperCase()}</div>
                      <div>
                        <button className="copyBtnSmall" onClick={(e)=> copyText(p.content, e.currentTarget)}>نسخ</button>
                      </div>
                    </div>
                    <div className="code-body"><pre><code className={`language-${p.lang}`}>{p.content}</code></pre></div>
                  </div>
                )
              )) : <div className="plain-text">{m.text}</div>}
            </div>
          </div>
        ))}
      </div>
      <div className="composer" style={{padding:12,display:'flex',gap:12}}>
        <textarea className="input" value={input} onChange={(e)=>setInput(e.target.value)} rows={1}
          onKeyDown={(e)=>{ if(e.key==='Enter' && !e.shiftKey){ e.preventDefault(); send() }}} placeholder="اكتب سؤالك هنا..." />
        <button className="btn primary" onClick={send} disabled={sending}>{sending ? 'جاري الإرسال...' : 'إرسال'}</button>
      </div>
    </div>
  )
}
