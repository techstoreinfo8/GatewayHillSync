
import { useEffect, useState } from 'react'
import { checkBackendHealth } from './services/api'
import type { HealthResponse } from './services/api'
import VideoUpload from './components/VideoUpload'
import './App.css'

function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    checkBackendHealth()
      .then(setHealth)
      .catch(() => setError('Backend connection failed'))
  }, [])

  const platforms = [
    { name: 'YouTube', type: 'Shorts', icon: '▶️' },
    { name: 'Instagram', type: 'Reels', icon: '📸' },
    { name: 'Facebook', type: 'Reels', icon: '🌐' },
    { name: 'Threads', type: 'Video Posts', icon: '🧵' },
  ]

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <div>
          <h1>GatewayHillSync</h1>
          <p>One upload. Four platforms. One click.</p>
        </div>

        <div className="connection-status">
          <span className={health ? 'status-dot online' : 'status-dot offline'} />
          {health ? 'Backend Connected' : error || 'Connecting...'}
        </div>
      </header>

      <section className="welcome-section">
        <h2>Social Media Dashboard</h2>
        <p>Manage your social media publishing from one place.</p>
      </section>

      <section className="platform-section">
        <h2>Connected Platforms</h2>

        <div className="platform-grid">
          {platforms.map((platform) => (
            <article className="platform-card" key={platform.name}>
              <span className="platform-icon">{platform.icon}</span>
              <h3>{platform.name}</h3>
              <p>{platform.type}</p>
              <span className="platform-status">Not connected</span>
            </article>
          ))}
        </div>
      </section>

      <VideoUpload />
    </main>
  )
}

export default App
