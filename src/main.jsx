import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Yazı tipleri projeyle birlikte paketlenir (Google Fonts yok): sayfa açılışında üçüncü taraf isteği yapılmaz
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource/jetbrains-mono/500.css'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
