import { createRoot } from 'react-dom/client'
import './styles/tokens.css'

function SetupScreen() {
  return (
    <main className="setup-screen">
      <h1>ともりGames</h1>
      <p>ゲームの準備中です。</p>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<SetupScreen />)
