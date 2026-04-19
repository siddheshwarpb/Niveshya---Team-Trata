import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { Shield, Eye, EyeOff, Mail, Lock, AlertCircle } from 'lucide-react'
import { springApi } from '../../lib/api'
import { setAuth } from '../../store/slices/authSlice'
import toast from 'react-hot-toast'

export default function Login() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.email || !form.password) {
      setError('Please enter both email and password.')
      return
    }
    setError('')
    setLoading(true)
    try {
      const response = await springApi.post('/auth/login', {
        email: form.email.trim(),
        password: form.password
      })

      const { token, email, role, name } = response.data

      const profile = { email, role, name }
      localStorage.setItem('token', token)
      localStorage.setItem('profile', JSON.stringify(profile))

      dispatch(setAuth({ token, profile }))

      toast.success('Welcome back!')
      const roleLower = (role || 'investor').toLowerCase()
      navigate(`/${roleLower}/dashboard`, { replace: true })
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleDemo = async (role) => {
    const demos = {
      investor: { email: 'demo.investor@trustseed.in', password: 'Demo@1234' },
      startup:  { email: 'demo.startup@trustseed.in',  password: 'Demo@1234' },
      admin:    { email: 'demo.admin@trustseed.in',    password: 'Demo@1234' },
    }
    setForm(demos[role])
    toast('Demo credentials filled — click Sign In', { icon: 'ℹ️' })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-950 via-navy-800 to-blue-700 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="w-11 h-11 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <span className="text-white font-extrabold text-2xl">TrustSeed</span>
          </Link>
          <p className="text-blue-200 mt-2 text-sm">Sign in to your account</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-xl mb-5">
              <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="label">Email address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="email" required autoFocus
                  value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                  placeholder="you@example.com"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type={showPw ? 'text' : 'password'} required
                  value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  placeholder="Enter your password"
                  className="input-field pl-10 pr-10"
                />
                <button type="button" onClick={() => setShowPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading}
              className="btn-primary w-full justify-center py-3 disabled:opacity-50 disabled:cursor-not-allowed">
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* Demo buttons */}
          <div className="mt-6">
            <p className="text-xs text-center text-slate-400 mb-3">Quick demo access</p>
            <div className="grid grid-cols-3 gap-2">
              {['investor', 'startup', 'admin'].map(r => (
                <button key={r} onClick={() => handleDemo(r)}
                  className="text-xs font-medium py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 capitalize transition-colors">
                  {r}
                </button>
              ))}
            </div>
          </div>

          <p className="text-center text-sm text-slate-500 mt-6">
            Don't have an account?{' '}
            <Link to="/register" className="text-blue-700 font-semibold hover:underline">Register</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
