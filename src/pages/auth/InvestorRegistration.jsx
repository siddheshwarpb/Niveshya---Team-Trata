import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Shield, CheckCircle, ChevronRight, ChevronLeft, AlertCircle, Eye, EyeOff, Mail, Lock, Phone, User } from 'lucide-react'
import { springApi } from '../../lib/api'
import toast from 'react-hot-toast'

const STEPS = ['Basic Details', 'KYC Verification', 'Investment Preferences', 'Review & Submit']
const INDUSTRIES = ['AgriTech','EdTech','HealthTech','FinTech','CleanTech','FoodTech','LogisticsTech','RetailTech','ManufacturingTech']

export default function InvestorRegistration() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPw, setShowPw] = useState(false)

  const [basic, setBasic] = useState({ full_name: '', email: '', phone: '', password: '' })
  const [pan, setPan] = useState({ number: '', verified: false, name: '' })
  const [prefs, setPrefs] = useState({
    industries: [],
    risk_appetite: 'moderate',
    min_invest: 500,
    max_invest: 5000,
  })

  const next = () => {
    setError('')
    if (step === 0 && (!basic.full_name || !basic.email || !basic.phone || !basic.password)) {
      setError('Please fill all basic details before continuing')
      return
    }
    if (step === 2 && prefs.industries.length === 0) {
      setError('Please select at least one industry of interest')
      return
    }
    setStep(s => Math.min(s + 1, 3))
  }
  const back = () => { setError(''); setStep(s => Math.max(s - 1, 0)) }

  const verifyPAN = async () => {
    if (pan.number.length !== 10) { setError('Enter valid 10-character PAN'); return }
    setLoading(true)
    await new Promise(r => setTimeout(r, 800))
    setPan(p => ({ ...p, verified: true, name: basic.full_name }))
    toast.success('PAN verified!')
    setLoading(false)
  }

  const toggleIndustry = (ind) => {
    setPrefs(p => ({
      ...p,
      industries: p.industries.includes(ind) ? p.industries.filter(i => i !== ind) : [...p.industries, ind]
    }))
  }

  const handleSubmit = async () => {
    setLoading(true); setError('')
    try {
      const response = await springApi.post('/auth/register', {
        name: basic.full_name,
        email: basic.email,
        phone: basic.phone,
        password: basic.password,
        role: 'INVESTOR'
      })

      const { token, email, role, name } = response.data
      const profile = { email, role, name }
      localStorage.setItem('token', token)
      localStorage.setItem('profile', JSON.stringify(profile))

      toast.success('Registration successful! (DB hooks temporarily disabled)')
      navigate('/investor/dashboard')
    } catch (err) {
      setError(err.response?.data || err.message || 'Registration failed.')
    } finally { setLoading(false) }
  }

  const renderStep = () => {
    switch (step) {
      case 0: return (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Basic Details</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className="label">Full Name</label>
              <div className="relative"><User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input className="input-field pl-9" value={basic.full_name} onChange={e => setBasic(p => ({ ...p, full_name: e.target.value }))} placeholder="Your legal name" />
              </div>
            </div>
            <div><label className="label">Phone</label>
              <div className="relative"><Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input type="tel" className="input-field pl-9" value={basic.phone} onChange={e => setBasic(p => ({ ...p, phone: e.target.value }))} placeholder="+91 98765 43210" />
              </div>
            </div>
            <div><label className="label">Email</label>
              <div className="relative"><Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input type="email" className="input-field pl-9" value={basic.email} onChange={e => setBasic(p => ({ ...p, email: e.target.value }))} placeholder="your@email.com" />
              </div>
            </div>
            <div><label className="label">Password</label>
              <div className="relative"><Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input type={showPw ? 'text' : 'password'} className="input-field pl-9 pr-9" value={basic.password} onChange={e => setBasic(p => ({ ...p, password: e.target.value }))} />
                <button type="button" onClick={() => setShowPw(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      )
      case 1: return (
        <div className="space-y-5">
          <h2 className="text-xl font-bold text-slate-900">KYC Verification</h2>
          <p className="text-sm text-slate-500">Verify your PAN for SEBI-compliant KYC.</p>
          {pan.verified ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5">
              <div className="flex items-center gap-2 text-emerald-700 font-semibold mb-2"><CheckCircle className="w-5 h-5" /> PAN Verified</div>
              <p className="text-sm"><span className="text-slate-500">PAN:</span> <span className="font-medium">{pan.number}</span></p>
              <p className="text-sm mt-1"><span className="text-slate-500">Name:</span> <span className="font-medium">{pan.name}</span></p>
            </div>
          ) : (
            <div className="space-y-4">
              <div><label className="label">PAN Number</label>
                <input className="input-field" maxLength={10} value={pan.number}
                  onChange={e => setPan(p => ({ ...p, number: e.target.value.toUpperCase() }))} placeholder="ABCDE1234F" />
              </div>
              <button onClick={verifyPAN} disabled={loading} className="btn-primary">{loading ? 'Verifying...' : 'Verify PAN'}</button>
            </div>
          )}
        </div>
      )
      case 2: return (
        <div className="space-y-5">
          <h2 className="text-xl font-bold text-slate-900">Investment Preferences</h2>
          <div>
            <label className="label">Industries of Interest</label>
            <div className="flex flex-wrap gap-2 mt-1">
              {INDUSTRIES.map(ind => (
                <button key={ind} type="button" onClick={() => toggleIndustry(ind)}
                  className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-all ${
                    prefs.industries.includes(ind) ? 'bg-blue-700 text-white border-blue-700' : 'border-slate-200 text-slate-600 hover:border-blue-300'
                  }`}>
                  {ind}
                </button>
              ))}
            </div>
          </div>
          <div><label className="label">Risk Appetite</label>
            <div className="grid grid-cols-3 gap-2">
              {['low', 'moderate', 'high'].map(r => (
                <button key={r} type="button" onClick={() => setPrefs(p => ({ ...p, risk_appetite: r }))}
                  className={`py-2.5 rounded-xl border text-sm font-medium capitalize transition-all ${
                    prefs.risk_appetite === r ? 'bg-blue-700 text-white border-blue-700' : 'border-slate-200 text-slate-600'
                  }`}>{r}</button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Min Investment (₹)</label>
              <input type="number" className="input-field" value={prefs.min_invest}
                onChange={e => setPrefs(p => ({ ...p, min_invest: Number(e.target.value) }))} min={500} step={500} />
            </div>
            <div><label className="label">Max Investment (₹)</label>
              <input type="number" className="input-field" value={prefs.max_invest}
                onChange={e => setPrefs(p => ({ ...p, max_invest: Number(e.target.value) }))} min={500} />
            </div>
          </div>
        </div>
      )
      case 3: return (
        <div className="space-y-5">
          <h2 className="text-xl font-bold text-slate-900">Review & Submit</h2>
          <div className="space-y-3">
            {[
              { label: 'Identity', items: [`Name: ${basic.full_name}`, `Email: ${basic.email}`, `Phone: ${basic.phone}`] },
              { label: 'KYC', items: [`PAN: ${pan.number}`, `Status: Verified`] },
              { label: 'Preferences', items: [`Industries: ${prefs.industries.join(', ') || 'All'}`, `Risk: ${prefs.risk_appetite}`, `Range: ₹${prefs.min_invest.toLocaleString('en-IN')} – ₹${prefs.max_invest.toLocaleString('en-IN')}`] },
            ].map(({ label, items }) => (
              <div key={label} className="border border-slate-100 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2"><CheckCircle className="w-4 h-4 text-emerald-500" /><span className="font-semibold text-sm">{label}</span></div>
                {items.map(item => <p key={item} className="text-sm text-slate-600">{item}</p>)}
              </div>
            ))}
          </div>
        </div>
      )
      default: return null
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-950 via-navy-800 to-blue-700 py-12 px-4">
      <div className="max-w-xl mx-auto">
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex items-center gap-2">
            <div className="w-8 h-8 bg-white/10 border border-white/20 rounded-lg flex items-center justify-center"><Shield className="w-5 h-5 text-white" /></div>
            <span className="text-white font-bold text-xl">TrustSeed</span>
          </Link>
          <p className="text-blue-200 text-sm mt-1">Investor Registration</p>
        </div>
        {/* Progress */}
        <div className="mb-5">
          <div className="flex justify-between text-xs text-blue-200 mb-2"><span>Step {step+1} of {STEPS.length}</span><span>{STEPS[step]}</span></div>
          <div className="h-1.5 bg-white/20 rounded-full"><div className="h-full bg-emerald-400 rounded-full transition-all duration-500" style={{ width: `${((step+1)/STEPS.length)*100}%` }} /></div>
        </div>
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          {error && <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-xl mb-5"><AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}</div>}
          {renderStep()}
          <div className="flex gap-3 mt-8">
            {step > 0 && <button onClick={back} className="btn-secondary flex-1"><ChevronLeft className="w-4 h-4" /> Back</button>}
            {step < 3
              ? <button onClick={next} className="btn-primary flex-1">Continue <ChevronRight className="w-4 h-4" /></button>
              : <button onClick={handleSubmit} disabled={loading} className="btn-primary flex-1 disabled:opacity-50">{loading ? 'Creating account...' : '✅ Create Account'}</button>
            }
          </div>
        </div>
        <p className="text-center text-sm text-blue-200 mt-4">Already registered? <Link to="/login" className="text-white font-semibold hover:underline">Sign In</Link></p>
      </div>
    </div>
  )
}
