import React, { useState, useEffect } from 'react'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useGoogleLogin } from '@react-oauth/google'
import { Check } from 'lucide-react'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

const Login = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [infoMessage, setInfoMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const { login, loginWithToken, isAuthenticated, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    if (location.state?.message) {
      setInfoMessage(location.state.message)
    }
  }, [location.state])

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate('/dashboard', { replace: true })
    }
  }, [authLoading, isAuthenticated, navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setInfoMessage('')
    setLoading(true)
    const result = await login(email.trim(), password, rememberMe)
    if (result.success) {
      navigate('/dashboard', { replace: true })
    } else {
      setError(result.error || 'Login failed. Please check your credentials.')
    }
    setLoading(false)
  }

  const handleGoogleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setGoogleLoading(true)
      setError('')
      setInfoMessage('')
      try {
        const res = await axios.post(`${API_URL}/auth/google`, {
          access_token: tokenResponse.access_token,
        })
        if (res.data.success) {
          loginWithToken(res.data.token, res.data.user)
          navigate('/dashboard', { replace: true })
        } else {
          setError(res.data.error || 'Google login failed.')
        }
      } catch (err) {
        setError(err.response?.data?.error || 'Google login failed. Please try again.')
      }
      setGoogleLoading(false)
    },
    onError: () => {
      setError('Google sign-in was cancelled or failed.')
      setGoogleLoading(false)
    },
  })

  return (
    <>
      <style>{`
        /* ── Global Reset ────────────────────────────────────── */
        *, *::before, *::after {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        /* ── CSS Variables / Design Tokens ───────────────────── */
        :root {
          --primary:        #1a56db;
          --primary-hover:  #1e429f;
          --primary-light:  #ebf5ff;

          --bg:             #f1f5f9;
          --card:           #ffffff;

          --text:           #0f172a;
          --text-sub:       #475569;
          --text-muted:     #94a3b8;

          --border:         #e2e8f0;
          --border-focus:   #1a56db;

          --error-bg:       #fff1f2;
          --error-border:   #fecdd3;
          --error-text:     #be123c;

          --radius:         10px;
          --radius-lg:      16px;
          --shadow:         0 4px 24px rgba(0,0,0,0.07);
          --transition:     0.2s ease;
        }

        /* ── Body & Font ─────────────────────────────────────── */
        body {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          background: var(--bg);
          color: var(--text);
          line-height: 1.6;
          min-height: 100vh;
          -webkit-font-smoothing: antialiased;
        }

        /* ── Page wrapper — full-height flex ─────────────────── */
        .lp-page {
          min-height: 100vh;
          display: flex;
          align-items: stretch;
        }

        /* ── Left panel — brand/hero ─────────────────────────── */
        .lp-left {
          flex: 1;
          background: linear-gradient(150deg, #1e3a8a 0%, #1a56db 60%, #2563eb 100%);
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: flex-start;
          padding: 4rem 3rem;
          position: relative;
          overflow: hidden;
          /* hide on small screens */
        }

        /* Decorative circles */
        .lp-left::before {
          content: '';
          position: absolute;
          width: 420px;
          height: 420px;
          border-radius: 50%;
          background: rgba(255,255,255,0.06);
          top: -100px;
          right: -120px;
        }
        .lp-left::after {
          content: '';
          position: absolute;
          width: 260px;
          height: 260px;
          border-radius: 50%;
          background: rgba(255,255,255,0.05);
          bottom: -80px;
          left: -60px;
        }

        .lp-logo {
          font-size: 1.15rem;
          font-weight: 700;
          color: #ffffff;
          letter-spacing: -0.02em;
          margin-bottom: 3rem;
          position: relative;
          z-index: 1;
        }

        .lp-hero-title {
          font-size: clamp(1.8rem, 3vw, 2.6rem);
          font-weight: 700;
          color: #ffffff;
          line-height: 1.2;
          letter-spacing: -0.03em;
          margin-bottom: 1rem;
          position: relative;
          z-index: 1;
        }

        .lp-hero-sub {
          font-size: 1rem;
          color: rgba(255,255,255,0.72);
          line-height: 1.7;
          max-width: 360px;
          position: relative;
          z-index: 1;
          margin-bottom: 2.5rem;
        }

        /* Feature list */
        .lp-features {
          list-style: none;
          position: relative;
          z-index: 1;
        }

        .lp-features li {
          display: flex;
          align-items: center;
          gap: 10px;
          color: rgba(255,255,255,0.88);
          font-size: 0.9rem;
          margin-bottom: 0.75rem;
        }

        .lp-feature-check {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 20px;
          height: 20px;
          background: rgba(255,255,255,0.2);
          border-radius: 50%;
          flex-shrink: 0;
        }

        /* Car image at bottom of left panel */
        .lp-car {
          position: absolute;
          bottom: 1.5rem;
          right: -20px;
          width: 78%;
          max-width: 420px;
          opacity: 0.18;
          pointer-events: none;
          z-index: 0;
        }

        /* ── Right panel — form ───────────────────────────────── */
        .lp-right {
          width: 480px;
          flex-shrink: 0;
          background: var(--card);
          display: flex;
          flex-direction: column;
          justify-content: center;
          padding: 3rem 2.5rem;
          overflow-y: auto;
        }

        /* ── Form heading ─────────────────────────────────────── */
        .lp-eyebrow {
          font-size: 0.72rem;
          font-weight: 600;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--primary);
          margin-bottom: 0.5rem;
        }

        .lp-form-title {
          font-size: 1.75rem;
          font-weight: 700;
          letter-spacing: -0.03em;
          color: var(--text);
          margin-bottom: 0.4rem;
          line-height: 1.2;
        }

        .lp-form-sub {
          font-size: 0.9rem;
          color: var(--text-sub);
          margin-bottom: 2rem;
        }

        /* ── Error alert ──────────────────────────────────────── */
        .lp-alert {
          background: var(--error-bg);
          border: 1px solid var(--error-border);
          color: var(--error-text);
          border-radius: var(--radius);
          padding: 0.75rem 1rem;
          font-size: 0.875rem;
          margin-bottom: 1.25rem;
          animation: lp-slide-down 0.2s ease;
        }

        @keyframes lp-slide-down {
          from { opacity: 0; transform: translateY(-6px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        /* ── Form fields ──────────────────────────────────────── */
        .lp-group {
          margin-bottom: 1.1rem;
        }

        .lp-label {
          display: block;
          font-size: 0.85rem;
          font-weight: 500;
          color: var(--text);
          margin-bottom: 0.4rem;
        }

        .lp-input {
          width: 100%;
          padding: 0.75rem 1rem;
          font-size: 0.95rem;
          font-family: inherit;
          border: 1.5px solid var(--border);
          border-radius: var(--radius);
          background: #f8fafc;
          color: var(--text);
          outline: none;
          transition: border-color var(--transition), box-shadow var(--transition), background var(--transition);
        }

        .lp-input::placeholder {
          color: var(--text-muted);
        }

        .lp-input:hover {
          border-color: #cbd5e1;
        }

        .lp-input:focus {
          border-color: var(--border-focus);
          background: #ffffff;
          box-shadow: 0 0 0 3px rgba(26,86,219,0.12);
        }

        /* Show/hide password button */
        .lp-toggle-pw {
          background: none;
          border: none;
          color: var(--primary);
          font-size: 0.78rem;
          font-weight: 600;
          cursor: pointer;
          padding: 0;
          margin-top: 0.35rem;
          display: inline-block;
          transition: opacity var(--transition);
        }

        .lp-toggle-pw:hover { opacity: 0.75; }

        /* ── Remember / Forgot row ────────────────────────────── */
        .lp-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin: 1rem 0 1.5rem;
          font-size: 0.85rem;
          gap: 0.5rem;
          flex-wrap: wrap;
        }

        .lp-check {
          display: flex;
          align-items: center;
          gap: 7px;
          cursor: pointer;
          color: var(--text-sub);
          user-select: none;
        }

        .lp-check input { accent-color: var(--primary); cursor: pointer; }

        .lp-forgot {
          color: var(--primary);
          text-decoration: none;
          font-weight: 500;
          transition: color var(--transition);
        }

        .lp-forgot:hover { color: var(--primary-hover); text-decoration: underline; }

        /* ── Primary button ───────────────────────────────────── */
        .lp-btn {
          width: 100%;
          padding: 0.8rem 1rem;
          font-size: 0.95rem;
          font-weight: 600;
          font-family: inherit;
          border: none;
          border-radius: var(--radius);
          cursor: pointer;
          transition: background var(--transition), transform var(--transition), box-shadow var(--transition);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }

        .lp-btn-primary {
          background: var(--primary);
          color: #ffffff;
        }

        .lp-btn-primary:hover:not(:disabled) {
          background: var(--primary-hover);
          transform: translateY(-1px);
          box-shadow: 0 6px 20px rgba(26,86,219,0.3);
        }

        .lp-btn-primary:active:not(:disabled) { transform: translateY(0); }

        .lp-btn:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        /* ── Divider ──────────────────────────────────────────── */
        .lp-divider {
          display: flex;
          align-items: center;
          gap: 12px;
          margin: 1.5rem 0;
        }

        .lp-divider-line {
          flex: 1;
          height: 1px;
          background: var(--border);
        }

        .lp-divider-text {
          font-size: 0.75rem;
          font-weight: 500;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.06em;
        }

        /* ── Google button ────────────────────────────────────── */
        .lp-btn-google {
          background: #ffffff;
          color: var(--text);
          border: 1.5px solid var(--border);
        }

        .lp-btn-google:hover:not(:disabled) {
          background: #f8fafc;
          border-color: #cbd5e1;
          transform: translateY(-1px);
        }

        /* ── Sign up prompt ───────────────────────────────────── */
        .lp-signup {
          margin-top: 1.75rem;
          text-align: center;
          font-size: 0.85rem;
          color: var(--text-sub);
        }

        .lp-signup a {
          color: var(--primary);
          text-decoration: none;
          font-weight: 600;
          transition: color var(--transition);
        }

        .lp-signup a:hover { color: var(--primary-hover); text-decoration: underline; }

        /* ── Spinner ──────────────────────────────────────────── */
        .lp-spin {
          width: 16px;
          height: 16px;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: #fff;
          border-radius: 50%;
          animation: spin 0.65s linear infinite;
          flex-shrink: 0;
        }

        .lp-spin-dark {
          border-color: rgba(0,0,0,0.12);
          border-top-color: var(--text-sub);
        }

        @keyframes spin { to { transform: rotate(360deg); } }

        /* ── Responsive: stack on mobile ─────────────────────── */
        @media (max-width: 860px) {
          .lp-left { display: none; }
          .lp-right {
            width: 100%;
            padding: 2rem 1.5rem;
            min-height: 100vh;
            justify-content: center;
          }
        }

        @media (max-width: 480px) {
          .lp-right { padding: 1.5rem 1.25rem; }
          .lp-form-title { font-size: 1.5rem; }
        }
      `}</style>

      <div className="lp-page">

        {/* ── LEFT HERO PANEL ── */}
        <div className="lp-left">
          <div className="lp-logo">Injibara University Transport</div>

          <h1 className="lp-hero-title">
            Smarter campus<br />transport, daily.
          </h1>

          <p className="lp-hero-sub">
            Book rides, track routes, and manage university staff
            trips — all from one intelligent platform.
          </p>

          <ul className="lp-features">
            <li><span className="lp-feature-check"><Check size={12} strokeWidth={3} /></span>Smart route planning & scheduling</li>
            <li><span className="lp-feature-check"><Check size={12} strokeWidth={3} /></span>Real-time vehicle tracking</li>
            <li><span className="lp-feature-check"><Check size={12} strokeWidth={3} /></span>Automated trip management</li>
            <li><span className="lp-feature-check"><Check size={12} strokeWidth={3} /></span>Staff & fleet administration</li>
          </ul>

          {/* Subtle car watermark */}
          <img src="/car_shadow.png" alt="" className="lp-car" />
        </div>

        {/* ── RIGHT FORM PANEL ── */}
        <div className="lp-right">

          <p className="lp-eyebrow">Staff Portal</p>
          <h2 className="lp-form-title">Sign in</h2>
          <p className="lp-form-sub">Welcome back — enter your credentials to continue.</p>

          {/* Info / Error message */}
          {infoMessage && <div className="lp-alert" style={{ background: '#ecfdf5', borderColor: '#a7f3d0', color: '#065f46' }}>{infoMessage}</div>}
          {error && <div className="lp-alert">{error}</div>}

          {/* Login form */}
          <form onSubmit={handleSubmit}>

            {/* Email */}
            <div className="lp-group">
              <label className="lp-label" htmlFor="email">Email or University ID</label>
              <input
                id="email"
                type="email"
                className="lp-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@university.edu"
                autoComplete="email"
              />
            </div>

            {/* Password */}
            <div className="lp-group">
              <label className="lp-label" htmlFor="password">Password</label>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                className="lp-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Enter your password"
                autoComplete="current-password"
              />
              <button
                type="button"
                className="lp-toggle-pw"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? 'Hide password' : 'Show password'}
              </button>
            </div>

            {/* Remember / Forgot */}
            <div className="lp-row">
              <label className="lp-check">
                <input
                  type="checkbox"
                  id="remember-me"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                Remember me
              </label>
              <Link to="/reset-password" className="lp-forgot">Forgot password?</Link>
            </div>

            {/* Submit */}
            <button
              id="sign-in-btn"
              type="submit"
              className="lp-btn lp-btn-primary"
              disabled={loading || googleLoading}
            >
              {loading ? (
                <><span className="lp-spin" /> Signing in…</>
              ) : 'Sign In'}
            </button>
          </form>

          {/* Divider */}
          <div className="lp-divider">
            <div className="lp-divider-line" />
            <span className="lp-divider-text">or</span>
            <div className="lp-divider-line" />
          </div>

          {/* Google login */}
          <button
            id="google-login-btn"
            type="button"
            className="lp-btn lp-btn-google"
            onClick={() => handleGoogleLogin()}
            disabled={googleLoading || loading}
          >
            {googleLoading ? (
              <span className="lp-spin lp-spin-dark" />
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
            )}
            {googleLoading ? 'Signing in…' : 'Continue with Google'}
          </button>

          {/* Sign up link */}
          <div className="lp-signup">
            Don't have an account?{' '}
            <Link to="/register">Create yours now</Link>
          </div>

        </div>
      </div>
    </>
  )
}

export default Login