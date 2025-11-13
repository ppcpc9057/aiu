import './globals.css'

export const metadata = {
  title: 'M76 AI Chat'
}

export default function RootLayout({ children }){
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.8.0/styles/github-dark.min.css" />
      </head>
      <body>
        {children}
        <script src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.8.0/highlight.min.js"></script>
      </body>
    </html>
  )
}
