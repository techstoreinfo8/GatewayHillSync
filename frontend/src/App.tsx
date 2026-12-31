
import { useEffect, useState } from 'react'
import {
  checkBackendHealth,
  checkAdminSession,
  adminLogin,
  adminLogout,
} from './services/api'

import type { HealthResponse } from './services/api'
import VideoUpload from './components/VideoUpload'
import './App.css'

function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [error, setError] = useState('')
  const [authenticated, setAuthenticated] = useState(false)
  const [checkingSession, setCheckingSession] = useState(true)
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)

  useEffect(() => {
  checkBackendHealth()
    .then(setHealth)
    .catch(() => setError('Backend connection failed'))

  checkAdminSession()
    .then(setAuthenticated)
    .catch(() => setAuthenticated(false))
    .finally(() => setCheckingSession(false))
}, [])


  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoginError('')
    setLoggingIn(true)

    try {
      await adminLogin(password)
      setAuthenticated(true)
      setPassword('')
    } catch (error) {
      setLoginError(
        error instanceof Error ? error.message : 'Login failed.',
      )
    } finally {
      setLoggingIn(false)
    }
  }

  async function handleLogout() {
    try {
      await adminLogout()
      setAuthenticated(false)
      setPassword('')
      setLoginError('')
    } catch (error) {
      setLoginError(
        error instanceof Error ? error.message : 'Logout failed.',
      )
    }
  }

  const platforms = [
    { name: 'YouTube', type: 'Shorts', icon: '▶️' },
    { name: 'Instagram', type: 'Reels', icon: '📸' },
    { name: 'Facebook', type: 'Reels', icon: '🌐' },
    { name: 'Threads', type: 'Video Posts', icon: '🧵' },
  ]
if (checkingSession) {
  return (
    <main className="login-page">
      <div className="login-card">
        <h1>GatewayHillSync</h1>
        <p>Checking admin session...</p>
      </div>
    </main>
  )
}

if (!authenticated) {
  return (
    <main className="login-page">
      <form className="login-card" onSubmit={handleLogin}>
        <h1>GatewayHillSync</h1>
        <h2>Admin Login</h2>
        <p>Sign in to access your social media dashboard.</p>

        <input
          type="password"
          placeholder="Enter admin password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />

        {loginError && (
          <p className="login-error">{loginError}</p>
        )}

        <button type="submit" disabled={loggingIn}>
          {loggingIn ? 'Signing in...' : 'Sign In'}
        </button>
      </form>
    </main>
  )
}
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
        <button className="logout-button" onClick={handleLogout}>
  Logout
</button>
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
