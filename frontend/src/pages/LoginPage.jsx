import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { motion, AnimatePresence } from 'framer-motion'
import { User, Lock, Eye, EyeOff, AlertCircle, Loader2, BrainCircuit } from 'lucide-react'
import './LoginPage.css'

export default function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)

  const { login, user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (user) navigate('/dashboard')
  }, [user, navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!username.trim() || !password.trim()) {
      setError('Please enter both username and password.')
      return
    }
    setLoading(true)
    await new Promise(r => setTimeout(r, 800)) // simulate latency
    const result = await login(username, password)
    setLoading(false)
    if (result.success) navigate('/dashboard')
    else setError(result.error)
  }

  return (
    <div className="auth-page">
      <div className="auth-bg-mesh" />

      {/* Floating orbs */}
      <div className="auth-orb auth-orb-1" />
      <div className="auth-orb auth-orb-2" />
      <div className="auth-orb auth-orb-3" />

      <motion.div 
        className="auth-container"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      >
        {/* Brand */}
        <div className="auth-brand">
          <motion.div 
            className="auth-brand-icon-wrap"
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          >
            <BrainCircuit className="auth-brand-icon" strokeWidth={1.5} />
          </motion.div>
          <h1 className="auth-brand-name gradient-text">RAG Platform</h1>
          <p className="auth-brand-sub">Enterprise Intelligence at Scale</p>
        </div>

        {/* Card */}
        <div className="auth-card glass-panel">
          <div className="auth-card-header">
            <h2>Welcome back</h2>
            <p>Sign in to access your RAG pipelines</p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <div className="auth-field">
              <label htmlFor="login-username" className="auth-label">Username</label>
              <div className="auth-input-wrap">
                <User className="auth-input-icon" size={18} />
                <input
                  id="login-username"
                  type="text"
                  className="auth-input"
                  placeholder="Enter username"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  autoComplete="username"
                  autoFocus
                />
              </div>
            </div>

            <div className="auth-field">
              <label htmlFor="login-password" className="auth-label">Password</label>
              <div className="auth-input-wrap">
                <Lock className="auth-input-icon" size={18} />
                <input
                  id="login-password"
                  type={showPass ? 'text' : 'password'}
                  className="auth-input"
                  placeholder="Enter password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="auth-eye-btn"
                  onClick={() => setShowPass(s => !s)}
                  tabIndex={-1}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <AnimatePresence>
              {error && (
                <motion.div 
                  className="auth-error"
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginTop: 8 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                >
                  <AlertCircle size={16} className="auth-error-icon" />
                  <span>{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <button
              id="login-submit-btn"
              type="submit"
              className="auth-submit-btn"
              disabled={loading}
            >
              {loading ? (
                <><Loader2 className="auth-spinner" size={18} /> Authenticating...</>
              ) : (
                'Sign In'
              )}
            </button>

            <div className="auth-switch">
              <span>Don't have an account?</span>
              <Link to="/signup" className="auth-switch-link">Sign up</Link>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  )
}
