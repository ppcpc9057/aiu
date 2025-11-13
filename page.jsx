import Chat from './components/Chat'

export default function Page(){
  return (
    <main className="app">
      <header className="app-header">
        <div className="brand">
          <div className="logo">🤖</div>
          <div><h1>M76 AI</h1><p className="sub">محادثة ذكية — يفصل الأكواد ويضيف أزرار نسخ</p></div>
        </div>
      </header>
      <section className="chat"><Chat/></section>
      <footer style={{padding:12,textAlign:'center',color:'#94a3b8',borderTop:'1px solid rgba(255,255,255,0.02)'}}>M76 — Next.js</footer>
    </main>
  )
}
